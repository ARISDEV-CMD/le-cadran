import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { COOKIE_CONSENT_VERSION } from '@/lib/cookie-consent'

export const dynamic = 'force-dynamic'

function getErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null
  const code = (error as { code?: unknown }).code
  return typeof code === 'string' ? code : null
}

const consentSchema = z.object({
  anonymousId: z.string().min(10).max(128),
  analytics: z.boolean(),
  marketing: z.boolean(),
  personalization: z.boolean(),
  date: z.string().datetime().optional(),
  version: z.string().min(1).max(20).optional(),
})

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = consentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const { anonymousId, analytics, marketing, personalization } = parsed.data
  const consentedAt = parsed.data.date ? new Date(parsed.data.date) : new Date()
  const version = parsed.data.version ?? COOKIE_CONSENT_VERSION

  const session = await auth()
  const userId = session?.user?.id ?? null

  try {
    await prisma.cookieConsent.upsert({
      where: { anonymousId },
      create: {
        anonymousId,
        userId: userId ?? undefined,
        analytics,
        marketing,
        personalization,
        version,
        consentedAt,
      },
      update: {
        ...(userId ? { userId } : {}),
        analytics,
        marketing,
        personalization,
        version,
        consentedAt,
      },
    })
  } catch (error) {
    const code = getErrorCode(error)
    if (code === 'P1001') {
      return NextResponse.json({ ok: false, error: 'DB_UNREACHABLE' }, { status: 503 })
    }
    if (code === 'P2021') {
      return NextResponse.json({ ok: false, error: 'TABLE_MISSING' }, { status: 409 })
    }
    return NextResponse.json({ ok: false, error: 'DB_ERROR' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}

export async function GET(req: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id ?? null

  if (userId) {
    try {
      const latest = await prisma.cookieConsent.findFirst({
        where: { userId },
        orderBy: { consentedAt: 'desc' },
        select: {
          anonymousId: true,
          analytics: true,
          marketing: true,
          personalization: true,
          version: true,
          consentedAt: true,
        },
      })
      return NextResponse.json({ consent: latest })
    } catch (error) {
      const code = getErrorCode(error)
      if (code === 'P1001') {
        return NextResponse.json({ consent: null, error: 'DB_UNREACHABLE' }, { status: 503 })
      }
      return NextResponse.json({ consent: null, error: 'DB_ERROR' }, { status: 500 })
    }
  }

  const { searchParams } = new URL(req.url)
  const anonymousId = searchParams.get('anonymousId')
  if (!anonymousId) return NextResponse.json({ consent: null })

  try {
    const consent = await prisma.cookieConsent.findUnique({
      where: { anonymousId },
      select: {
        anonymousId: true,
        analytics: true,
        marketing: true,
        personalization: true,
        version: true,
        consentedAt: true,
      },
    })

    return NextResponse.json({ consent })
  } catch (error) {
    const code = getErrorCode(error)
    if (code === 'P1001') {
      return NextResponse.json({ consent: null, error: 'DB_UNREACHABLE' }, { status: 503 })
    }
    return NextResponse.json({ consent: null, error: 'DB_ERROR' }, { status: 500 })
  }
}
