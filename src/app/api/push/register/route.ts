import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const session = await auth()
    const { token, visitorToken, deviceType, reason } = await req.json()

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    const previous = await prisma.pushToken.findUnique({
      where: { token },
      select: { userId: true, visitorToken: true },
    })

    // Upsert the token
    const pushToken = await prisma.pushToken.upsert({
      where: { token },
      update: {
        userId: session?.user?.id || null,
        visitorToken: visitorToken || null,
        deviceType: deviceType || 'web',
        updatedAt: new Date(),
      },
      create: {
        token,
        userId: session?.user?.id || null,
        visitorToken: visitorToken || null,
        deviceType: deviceType || 'web',
      },
    })

    const currentUserId = session?.user?.id || null
    const tokenAttachedToNewUser = Boolean(
      currentUserId &&
      (!previous?.userId || previous.userId !== currentUserId)
    )

    if (currentUserId && tokenAttachedToNewUser && reason === 'session_sync') {
      const user = await prisma.user.findUnique({
        where: { id: currentUserId },
        select: { name: true, createdAt: true },
      })

      const isFreshAccount = Boolean(
        user?.createdAt && Date.now() - user.createdAt.getTime() < 10 * 60 * 1000
      )

      try {
        const { sendPushNotificationToUser } = await import('@/lib/notifications')
        const result = await sendPushNotificationToUser(
          currentUserId,
          isFreshAccount ? 'Bienvenue chez Le Cadran' : 'Connexion réussie',
          isFreshAccount
            ? 'Votre compte est prêt. Découvrez vos collections et nouveautés.'
            : 'Votre appareil est maintenant prêt à recevoir les notifications de votre compte.',
          undefined,
          {
            type: 'ACCOUNT',
            url: isFreshAccount ? '/shop/products' : '/shop/profile',
          }
        )

        if (result.skipped || !result.success) {
          console.warn('[PUSH_REGISTER_NOTIFY_RESULT]', {
            userId: currentUserId,
            reason,
            skipped: result.skipped ?? null,
            tokens: result.tokens,
            successCount: result.successCount,
            failureCount: result.failureCount,
          })
        }
      } catch (error) {
        console.error('[PUSH_REGISTER_NOTIFY]', error)
      }
    }

    console.info('[PUSH_REGISTER_OK]', {
      userId: currentUserId,
      reason: reason || null,
      deviceType: deviceType || 'web',
      hasVisitorToken: Boolean(visitorToken),
      tokenAttachedToNewUser,
    })

    return NextResponse.json(pushToken)
  } catch (error) {
    console.error('[PUSH_REGISTER]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
