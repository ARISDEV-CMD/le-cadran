import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { sendNotificationToUser } from '@/lib/notifications'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

const payloadSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  body: z.string().trim().min(1).max(200).optional(),
  url: z.string().trim().max(500).optional(),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const parsed = payloadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const title = parsed.data.title || 'Test push • Le Cadran'
  const message = parsed.data.body || 'Si vous voyez cette notification, le flux push fonctionne correctement.'
  const url = parsed.data.url || '/admin/settings'

  const result = await sendNotificationToUser(
    session.user.id,
    title,
    message,
    undefined,
    {
      type: 'SYSTEM',
      url,
    }
  )

  if (result.skipped === 'no_tokens') {
    return NextResponse.json(
      {
        error:
          'Aucun appareil enregistré pour ce compte. Autorisez les notifications sur cet appareil puis rechargez la page.',
        result,
      },
      { status: 409 }
    )
  }

  if (!result.success) {
    return NextResponse.json(
      {
        error: 'La notification n’a pas pu être envoyée.',
        result,
      },
      { status: 500 }
    )
  }

  return NextResponse.json({
    message: 'Notification de test envoyée.',
    result,
  })
}
