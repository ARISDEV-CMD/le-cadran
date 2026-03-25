import { NextRequest, NextResponse } from 'next/server'

import { syncNotchPayPayment } from '@/lib/notchpay'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const orderId = searchParams.get('orderId')
  const reference = searchParams.get('reference')

  if (!orderId || !reference) {
    return NextResponse.redirect(new URL('/shop/cart?payment=failed', req.url))
  }

  try {
    const result = await syncNotchPayPayment(reference)

    if (result.paid) {
      const redirectUrl = new URL(`/shop/orders/${orderId}`, req.url)
      redirectUrl.searchParams.set('ref', reference)
      redirectUrl.searchParams.set('payment', 'success')
      return NextResponse.redirect(redirectUrl)
    } else if (result.status === 'FAILED') {
      const redirectUrl = new URL('/shop/cart', req.url)
      redirectUrl.searchParams.set('payment', 'failed')
      redirectUrl.searchParams.set('ref', reference)
      return NextResponse.redirect(redirectUrl)
    }

    const redirectUrl = new URL(`/shop/orders/${orderId}`, req.url)
    redirectUrl.searchParams.set('ref', reference)
    return NextResponse.redirect(redirectUrl)
  } catch {
    const redirectUrl = new URL('/shop/cart', req.url)
    redirectUrl.searchParams.set('payment', 'failed')
    redirectUrl.searchParams.set('ref', reference)
    return NextResponse.redirect(redirectUrl)
  }
}
