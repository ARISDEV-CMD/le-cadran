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

    console.log('[STREAM_WEBHOOK] Received event:', body.type, 'CID:', body.cid)

    if (!apiKey || !apiSecret) {
      console.error('[STREAM_WEBHOOK] API Key or Secret missing in environment variables')
      return new NextResponse('Config Missing', { status: 500 })
    }

    const client = StreamChat.getInstance(apiKey, apiSecret)
    const rawBody = JSON.stringify(body)

    // Vérification de la signature Stream
    const isValid = client.verifyWebhook(rawBody, signature || '')
    if (!isValid) {
      console.warn('[STREAM_WEBHOOK] Invalid signature detected. Check STREAM_API_SECRET.')
      // En test, on peut commenter le return ci-dessous pour forcer le passage
      return new NextResponse('Invalid Signature', { status: 401 })
    }

    const { type, message, cid, user: sender } = body

    if (type !== 'message.new') {
      return NextResponse.json({ received: true, ignoredType: type })
    }

    if (!cid || !cid.startsWith('messaging:support-')) {
      return NextResponse.json({ skipped: 'Not a support channel', cid })
    }

    const channelUserId = cid.replace('messaging:support-', '')
    const isFromAdmin = sender.id !== channelUserId
    const messageText = message?.text || 'Nouveau message'

    console.log(`[STREAM_WEBHOOK] Processing message from ${isFromAdmin ? 'ADMIN' : 'USER'} (${sender.id}) for channel user ${channelUserId}`)

    if (isFromAdmin) {
      // Message de l'admin vers le client
      if (channelUserId.startsWith('visitor-')) {
          console.log('[STREAM_WEBHOOK] Message for visitor - DB notification skipped')
          return NextResponse.json({ status: 'sent_to_visitor_ignored_db' })
      }

      await sendNotificationToUser(
        channelUserId,
        'Nouveau message du support',
        messageText,
        { channelId: cid },
        { 
          type: 'SUPPORT',
          url: '/#support',
          persist: true 
        }
      )
      console.log(`[STREAM_WEBHOOK] Notification created for user ${channelUserId}`)
    } else {
      // Message du client vers les admins
      const senderName = message?.user?.name || `Client (${sender.id.slice(0, 5)})`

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
      console.log('[STREAM_WEBHOOK] Notification created for all admins')
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[STREAM_WEBHOOK_ERROR]', error.message || error)
    return new NextResponse('Internal Error', { status: 500 })
  }
}
