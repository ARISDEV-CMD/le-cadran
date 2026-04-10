import { NextRequest, NextResponse, unstable_after } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { syncProductsInTypesenseByIds } from '@/lib/typesense/products'
import { ORDER_STATUS_LABELS } from '@/lib/utils'
import { notifyOrderStatusValidationWorkflow } from '@/lib/order-workflow'

// GET /api/orders/[orderId]/status
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const resolvedParams = await params
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const order = await prisma.order.findUnique({
    where: { id: resolvedParams.orderId },
    select: {
      id: true,
      userId: true,
      status: true,
      paymentStatus: true,
      updatedAt: true,
    },
  })

  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 })
  }

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)
  const isOwner = order.userId === session.user.id

  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  return NextResponse.json({
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    updatedAt: order.updatedAt,
  })
}

// PATCH /api/orders/[orderId]/status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { status: newStatus } = await req.json()

  const order = await prisma.order.findUnique({ 
    where: { id: resolvedParams.orderId },
    include: {
      user: true,
      items: {
        select: {
          productId: true,
          variantId: true,
          quantity: true,
        },
      },
    }
  })
  if (!order) return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 })

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)
  const isOwner = order.userId === session.user.id

  // Permission check
  if (!isAdmin) {
    if (!isOwner) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }
    if (newStatus !== 'CANCELLED') {
      return NextResponse.json({ error: 'Action non autorisée pour un client' }, { status: 403 })
    }
    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({ error: 'Une commande déjà payée ne peut plus être annulée.' }, { status: 400 })
    }
    if (order.paymentMethod !== 'CASH_ON_DELIVERY' || order.status !== 'PROCESSING') {
      return NextResponse.json({ error: 'La commande ne peut plus être annulée' }, { status: 400 })
    }
  }

  if (
    isAdmin &&
    newStatus === 'PROCESSING' &&
    order.paymentMethod !== 'CASH_ON_DELIVERY' &&
    order.paymentStatus !== 'PAID'
  ) {
    return NextResponse.json({ error: 'Le paiement doit être confirmé avant la préparation.' }, { status: 400 })
  }

  const updateData: any = { status: newStatus as any }

  // Auto-set PAID for Cash on Delivery when delivered
  if (
    newStatus === 'DELIVERED' && 
    order.paymentMethod === 'CASH_ON_DELIVERY' && 
    order.paymentStatus === 'PENDING'
  ) {
    updateData.paymentStatus = 'PAID'
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (newStatus === 'CANCELLED' && !['CANCELLED', 'REFUNDED', 'DELIVERED'].includes(order.status)) {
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
      }
    }

    return tx.order.update({
      where: { id: resolvedParams.orderId },
      data:  updateData,
    })
  })

  const shouldTriggerValidationWorkflow =
    newStatus !== order.status && ['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(newStatus)

  if (newStatus === 'CANCELLED' && !['CANCELLED', 'REFUNDED', 'DELIVERED'].includes(order.status)) {
    try {
      await syncProductsInTypesenseByIds(order.items.map((item) => item.productId))
    } catch (error) {
      console.error('Typesense sync failed after order cancellation', error)
    }
  }

  if (shouldTriggerValidationWorkflow) {
    unstable_after(async () => {
      await notifyOrderStatusValidationWorkflow({
        order: {
          id: updated.id,
          orderNumber: updated.orderNumber,
          status: updated.status,
          paymentStatus: updated.paymentStatus,
          updatedAt: updated.updatedAt,
        },
        previousStatus: order.status,
        previousPaymentStatus: order.paymentStatus,
        changedBy: isAdmin ? 'admin' : 'customer',
        changedById: session.user.id,
        source: isAdmin ? 'admin-order-status' : 'customer-order-status',
      })
    })
  }

  try {
    const { sendNotificationToAdmins, sendNotificationToUser } = await import('@/lib/notifications')
    const statusLabel = ORDER_STATUS_LABELS[newStatus] ?? newStatus

    await sendNotificationToUser(
      order.userId,
      'Statut de commande mis à jour',
      `Votre commande #${order.orderNumber} est maintenant ${statusLabel.toLowerCase()}.`,
      {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: newStatus,
      },
      {
        type: 'ORDER',
        url: `/shop/orders/${order.id}`,
      }
    )

    if (!isAdmin) {
      await sendNotificationToAdmins(
        'Commande annulée par le client',
        `La commande #${order.orderNumber} a été annulée par ${order.user.email}.`,
        {
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: newStatus,
        },
        {
          type: 'ORDER',
          url: `/admin/orders/${order.id}`,
        }
      )
    }
  } catch (error) {
    console.error('[ORDER_STATUS_NOTIFY]', error)
  }

  return NextResponse.json(updated)
}
