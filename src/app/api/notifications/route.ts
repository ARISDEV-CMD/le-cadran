import { NotificationType } from '@prisma/client'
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

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 12), 1), 40)
  const types = parseTypes(searchParams.get('types'))

  const where = {
    userId: session.user.id,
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
        userId: session.user.id,
        readAt: null,
      },
    }),
    prisma.notification.groupBy({
      by: ['type'],
      where: {
        userId: session.user.id,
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

  return NextResponse.json({
    notifications,
    unreadCount,
    unreadByType,
  })
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const parsed = markAllSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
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
}
