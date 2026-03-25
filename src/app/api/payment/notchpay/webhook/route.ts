import { NextRequest, NextResponse } from 'next/server'

import { handleNotchPayWebhook, verifyNotchPayWebhookSignature } from '@/lib/notchpay'

export async function POST(req: NextRequest) {
  const payload = await req.text()

  if (!verifyNotchPayWebhookSignature(payload, req.headers)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  try {
    await handleNotchPayWebhook(payload)
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[NOTCHPAY_WEBHOOK]', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
