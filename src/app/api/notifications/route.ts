import { NotificationType, Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const markAllSchema = z.object({
  types: z.array(z.nativeEnum(NotificationType)).optional(),
})

const EMPTY_COUNTS: Record<NotificationType, number> = {
  SYSTEM: 0,
  ACCOUNT: 0,
  ORDER: 0,
  SUPPORT: 0,
}

function parseTypes(raw: string | null) {
  if (!raw) return undefined

  const values = raw
    .split(',')
    .map((value) => value.trim())
    .filter((value): value is NotificationType =>
      Object.values(NotificationType).includes(value as NotificationType)
    )

  return values.length > 0 ? values : undefined
}

function normalizeNotificationType(value: string | null | undefined): NotificationType {
  return Object.values(NotificationType).includes(value as NotificationType)
    ? (value as NotificationType)
    : 'SYSTEM'
}

function serializeNotification(item: {
  id: string
  type: string | NotificationType | null
  title: string
  body: string
  url: string | null
  data: Prisma.JsonValue | null
  readAt: Date | string | null
  createdAt: Date | string
}) {
  return {
    id: item.id,
    type: normalizeNotificationType(item.type),
    title: item.title,
    body: item.body,
    url: item.url,
    data: item.data ?? null,
    readAt:
      item.readAt instanceof Date ? item.readAt.toISOString() : typeof item.readAt === 'string' ? item.readAt : null,
    createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : String(item.createdAt),
  }
}

async function fetchNotificationsViaPrisma(userId: string, limit: number, types?: NotificationType[]) {
  const where = {
    userId,
    ...(types ? { type: { in: types } } : {}),
  }

  const [notifications, unreadCount, groupedUnread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        url: true,
        data: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    }),
    prisma.notification.groupBy({
      by: ['type'],
      where: {
        userId,
        readAt: null,
      },
      _count: {
        _all: true,
      },
    }),
  ])

  const unreadByType = { ...EMPTY_COUNTS }
  for (const group of groupedUnread) {
    unreadByType[group.type] = group._count._all
  }

  return {
    notifications: notifications.map(serializeNotification),
    unreadCount,
    unreadByType,
  }
}

async function fetchNotificationsViaSql(userId: string, limit: number, types?: NotificationType[]) {
  const listTypeClause =
    types && types.length > 0
      ? Prisma.sql`AND type::text IN (${Prisma.join(types)})`
      : Prisma.empty

  const [notifications, unreadCountRows, groupedUnreadRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        id: string
        type: string | null
        title: string
        body: string
        url: string | null
        data: Prisma.JsonValue | null
        readAt: Date | null
        createdAt: Date
      }>
    >(Prisma.sql`
      SELECT
        id,
        type::text AS type,
        title,
        body,
        url,
        data,
        "readAt",
        "createdAt"
      FROM "notifications"
      WHERE "userId" = ${userId}
      ${listTypeClause}
      ORDER BY "createdAt" DESC
      LIMIT ${limit}
    `),
    prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
      SELECT COUNT(*)::int AS count
      FROM "notifications"
      WHERE "userId" = ${userId}
        AND "readAt" IS NULL
    `),
    prisma.$queryRaw<Array<{ type: string | null; count: number }>>(Prisma.sql`
      SELECT type::text AS type, COUNT(*)::int AS count
      FROM "notifications"
      WHERE "userId" = ${userId}
        AND "readAt" IS NULL
      GROUP BY type::text
    `),
  ])

  const unreadByType = { ...EMPTY_COUNTS }
  for (const group of groupedUnreadRows) {
    const type = normalizeNotificationType(group.type)
    unreadByType[type] += Number(group.count ?? 0)
  }

  return {
    notifications: notifications.map(serializeNotification),
    unreadCount: Number(unreadCountRows[0]?.count ?? 0),
    unreadByType,
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const rawLimit = Number(searchParams.get('limit') ?? 12)
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 40) : 12
  const types = parseTypes(searchParams.get('types'))

  try {
    const result = await fetchNotificationsViaPrisma(session.user.id, limit, types)
    return NextResponse.json(result)
  } catch (error) {
    console.error('[NOTIFICATIONS_GET_PRISMA_FAILED]', error)
  }

  try {
    const result = await fetchNotificationsViaSql(session.user.id, limit, types)
    return NextResponse.json(result)
  } catch (error) {
    console.error('[NOTIFICATIONS_GET_SQL_FAILED]', error)
    return NextResponse.json({
      notifications: [],
      unreadCount: 0,
      unreadByType: EMPTY_COUNTS,
    })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const parsed = markAllSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Donnees invalides' }, { status: 400 })
    }

    const result = await prisma.notification.updateMany({
      where: {
        userId: session.user.id,
        readAt: null,
        ...(parsed.data.types?.length
          ? {
              type: {
                in: parsed.data.types,
              },
            }
          : {}),
      },
      data: {
        readAt: new Date(),
      },
    })

    return NextResponse.json({
      updatedCount: result.count,
    })
  } catch (error) {
    console.error('[NOTIFICATIONS_PATCH_FAILED]', error)
    return NextResponse.json({ error: 'Impossible de mettre a jour les notifications' }, { status: 500 })
  }
}
