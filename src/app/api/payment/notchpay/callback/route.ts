import { NextRequest, NextResponse } from 'next/server'

import { syncNotchPayPayment } from '@/lib/notchpay'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const orderId = searchParams.get('orderId')
  const reference = searchParams.get('reference')

  if (!orderId || !reference) {
    return NextResponse.redirect(new URL('/shop/checkout?payment=failed', req.url))
  }

  try {
    const result = await syncNotchPayPayment(reference)
    const redirectUrl = new URL(`/shop/orders/${orderId}`, req.url)

    redirectUrl.searchParams.set('ref', reference)

    if (result.paid) {
      redirectUrl.searchParams.set('payment', 'success')
    } else if (result.status === 'FAILED') {
      redirectUrl.searchParams.set('payment', 'failed')
    }

    return NextResponse.redirect(redirectUrl)
  } catch {
    const redirectUrl = new URL(`/shop/orders/${orderId}`, req.url)
    redirectUrl.searchParams.set('ref', reference)
    return NextResponse.redirect(redirectUrl)
  }
}
