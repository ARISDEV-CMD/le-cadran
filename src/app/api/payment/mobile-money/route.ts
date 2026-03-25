import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { initiateNotchPayPayment, isNotchPayConfigured, syncNotchPayPayment } from '@/lib/notchpay'
import { prisma } from '@/lib/prisma'
import { parseStoredPhone, validatePhoneForCountry } from '@/lib/phone'

async function rollbackUnpaidOrder(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId,
      paymentStatus: 'PENDING',
    },
    select: {
      id: true,
      items: {
        select: {
          productId: true,
          variantId: true,
          quantity: true,
        },
      },
    },
  })

  if (!order) return

  await prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        })
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        })
      }

      const existingCartItem = await tx.cartItem.findFirst({
        where: {
          userId,
          productId: item.productId,
          variantId: item.variantId,
        },
        select: { id: true, quantity: true },
      })

      if (existingCartItem) {
        await tx.cartItem.update({
          where: { id: existingCartItem.id },
          data: { quantity: existingCartItem.quantity + item.quantity },
        })
      } else {
        await tx.cartItem.create({
          data: {
            userId,
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          },
        })
      }
    }

    await tx.order.delete({
      where: { id: order.id },
    })
  })
}

// POST /api/payment/mobile-money  - Initier un paiement
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { orderId, provider, phone } = await req.json()

  if (!orderId || !provider || !phone) {
    return NextResponse.json({ error: 'orderId, provider et phone requis' }, { status: 400 })
  }

  const parsed = parseStoredPhone(phone)
  const validation = validatePhoneForCountry(parsed.country, parsed.nationalDigits)

  if (!validation.isValid) {
    return NextResponse.json({ error: validation.message }, { status: 400 })
  }

  if (!isNotchPayConfigured()) {
    return NextResponse.json({ error: 'Notch Pay n’est pas configuré.' }, { status: 503 })
  }

  // Vérifier que la commande appartient à l'utilisateur
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: session.user.id, paymentStatus: { in: ['PENDING', 'FAILED'] } },
  })
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable ou déjà payée' }, { status: 404 })
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })

  try {
    const result = await initiateNotchPayPayment({
      provider,
      phone: validation.value,
      amount: order.total,
      orderId: order.id,
      customerName: user?.name ?? 'Client',
      customerEmail: user?.email ?? session.user.email ?? '',
      orderNumber: order.orderNumber,
    })

    if (!result.success) {
      await rollbackUnpaidOrder(order.id, session.user.id)
      return NextResponse.json(result, { status: 502 })
    }

    return NextResponse.json(result)
  } catch (error) {
    await rollbackUnpaidOrder(order.id, session.user.id)

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Impossible d’initialiser le paiement mobile.',
      },
      { status: 502 }
    )
  }
}

// GET /api/payment/mobile-money?reference=XXX - Vérifier le statut
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const reference = searchParams.get('reference')

  if (!reference) {
    return NextResponse.json({ error: 'reference requis' }, { status: 400 })
  }

  const result = await syncNotchPayPayment(reference)
  return NextResponse.json({ paid: result.paid, status: result.status, found: result.found })
}
