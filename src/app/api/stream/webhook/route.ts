import { NextRequest, NextResponse } from 'next/server'
import { StreamChat } from 'stream-chat'
import { sendNotificationToUser, sendNotificationToAdmins } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY || ''
const apiSecret = process.env.STREAM_API_SECRET || ''

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-signature')
    const body = await req.json()

    if (!apiKey || !apiSecret) {
      console.error('[STREAM_WEBHOOK] API Key or Secret missing')
      return new NextResponse('Config Missing', { status: 500 })
    }

    const client = StreamChat.getInstance(apiKey, apiSecret)

    // Véification de la signature Stream (Optionnel mais recommandé pour la prod)
    // if (!client.verifyWebhook(JSON.stringify(body), signature || '')) {
    //   console.warn('[STREAM_WEBHOOK] Invalid signature')
    //   return new NextResponse('Invalid Signature', { status: 401 })
    // }

    const { type, message, cid, user: sender } = body

    if (type !== 'message.new') {
      return NextResponse.json({ received: true })
    }

    // On ne s'occupe que des messages de support
    if (!cid.startsWith('messaging:support-')) {
      return NextResponse.json({ skipped: 'Not a support channel' })
    }

    const channelUserId = cid.replace('messaging:support-', '')
    const isFromAdmin = sender.id !== channelUserId
    const messageText = message.text || 'Nouveau message'

    if (isFromAdmin) {
      // Message de l'admin vers le client
      // Si le channelUserId commence par "guest-", c'est un visiteur, on ne peut pas encore lui envoyer de notification persistante en DB (sauf via visitorToken s'il est stocké)
      if (channelUserId.startsWith('visitor-')) {
          // TODO: Gérer les notifications push pour les visiteurs si nécessaire
          return NextResponse.json({ status: 'sent_to_visitor_ignored_db' })
      }

      await sendNotificationToUser(
        channelUserId,
        'Nouveau message du support',
        messageText,
        { channelId: cid },
        { 
          type: 'SUPPORT',
          url: '/#support', // Le lien qui ouvre le widget
          persist: true 
        }
      )
    } else {
      // Message du client vers les admins
      // On cherche le nom de l'expéditeur
      const senderName = message.user?.name || `Client (${sender.id.slice(0, 5)})`

      await sendNotificationToAdmins(
        `Nouveau message de ${senderName}`,
        messageText,
        { channelId: cid },
        {
          type: 'SUPPORT',
          url: '/admin/support',
          persist: true
        }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[STREAM_WEBHOOK_ERROR]', error)
    return new NextResponse('Internal Error', { status: 500 })
  }
}
