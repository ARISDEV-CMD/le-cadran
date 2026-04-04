import { NextRequest, NextResponse } from 'next/server'
import { StreamChat } from 'stream-chat'
import { sendNotificationToUser, sendNotificationToAdmins } from '@/lib/notifications'

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY || ''
const apiSecret = process.env.STREAM_API_SECRET || ''

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-signature') || ''
    const rawBody = await req.text()

    let body: any
    try {
      body = JSON.parse(rawBody)
    } catch (error) {
      console.error('[STREAM_WEBHOOK] Invalid JSON payload', error)
      return new NextResponse('Invalid JSON', { status: 400 })
    }

    console.log('[STREAM_WEBHOOK] Received event:', body?.type, 'CID:', body?.cid)

    if (!apiKey || !apiSecret) {
      console.error('[STREAM_WEBHOOK] API Key or Secret missing in environment variables')
      return new NextResponse('Config Missing', { status: 500 })
    }

    const client = StreamChat.getInstance(apiKey, apiSecret)

    // Stream signe le payload brut, pas une version reserialisee du JSON.
    const isValid = client.verifyWebhook(rawBody, signature)
    if (!isValid) {
      console.warn('[STREAM_WEBHOOK] Invalid signature detected. Check STREAM_API_SECRET.', {
        eventType: body?.type ?? null,
        cid: body?.cid ?? null,
      })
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
    const senderId = sender?.id || message?.user?.id || 'unknown'
    const senderName = message?.user?.name || sender?.name || `Client (${senderId.slice(0, 5)})`
    const isFromAdmin = senderId !== channelUserId
    const messageText = message?.text || 'Nouveau message'

    console.log(
      `[STREAM_WEBHOOK] Processing message from ${isFromAdmin ? 'ADMIN' : 'USER'} (${senderId}) for channel user ${channelUserId}`
    )

    if (isFromAdmin) {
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
          persist: true,
        }
      )

      console.log(`[STREAM_WEBHOOK] Notification created for user ${channelUserId}`)
    } else {
      await sendNotificationToAdmins(
        `Nouveau message de ${senderName}`,
        messageText,
        { channelId: cid },
        {
          type: 'SUPPORT',
          url: '/admin/support',
          persist: true,
        }
      )

      console.log('[STREAM_WEBHOOK] Notification created for all admins')
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[STREAM_WEBHOOK_ERROR]', error?.message || error)
    return new NextResponse('Internal Error', { status: 500 })
  }
}
