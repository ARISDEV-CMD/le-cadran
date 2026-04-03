import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ notificationId: string }> }
) {
  try {
    const resolvedParams = await params
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
    }

    const notification = await prisma.notification.findFirst({
      where: {
        id: resolvedParams.notificationId,
        userId: session.user.id,
      },
      select: { id: true, readAt: true },
    })

    if (!notification) {
      return NextResponse.json({ error: 'Notification introuvable' }, { status: 404 })
    }

    if (notification.readAt) {
      return NextResponse.json({ ok: true })
    }

    await prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: new Date() },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[NOTIFICATION_MARK_READ_FAILED]', error)
    return NextResponse.json({ error: 'Impossible de marquer la notification comme lue' }, { status: 500 })
  }
}
