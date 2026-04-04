import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { syncProductsInTypesenseByIds } from '@/lib/typesense/products'
import { generateOrderNumber } from '@/lib/utils'
import { parseStoredPhone, validatePhoneForCountry } from '@/lib/phone'

const cartItemSelect = {
  id: true,
  userId: true,
  productId: true,
  variantId: true,
  quantity: true,
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      stock: true,
      brand: { select: { name: true, slug: true } },
      images: {
        orderBy: [{ isPrimary: 'desc' as const }, { position: 'asc' as const }],
        take: 1,
        select: { url: true, isPrimary: true, position: true },
      },
    },
  },
  variant: {
    select: { id: true, name: true, value: true, price: true, stock: true },
  },
}

// GET /api/orders  (mes commandes)
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const page     = Number(searchParams.get('page')     ?? 1)
  const pageSize = Number(searchParams.get('pageSize') ?? 10)
  const isAdmin  = ['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)

  const where = isAdmin
    ? {}  // admin voit toutes les commandes
    : { userId: session.user.id }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip:    (page - 1) * pageSize,
      take:    pageSize,
      include: {
        items: {
          include: {
            product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
            variant: true,
          },
        },
        address: true,
      },
    }),
  ])

  return NextResponse.json({
    data: orders, total, page, pageSize,
    totalPages: Math.ceil(total / pageSize),
  })
}

// POST /api/orders  (créer une commande depuis le panier)
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const {
      addressId, paymentMethod, notes,
      newAddress,
    } = await req.json()

    let normalizedNewAddress = null
    if (newAddress) {
      const phone = typeof newAddress.phone === 'string' ? newAddress.phone.trim() : ''

      if (!phone) {
        return NextResponse.json({ error: 'Le numéro de téléphone de livraison est requis.' }, { status: 400 })
      }

      const parsed = parseStoredPhone(phone)
      const validation = validatePhoneForCountry(parsed.country, parsed.nationalDigits)

      if (!validation.isValid) {
        return NextResponse.json({ error: validation.message }, { status: 400 })
      }

      normalizedNewAddress = {
        ...newAddress,
        phone: validation.value,
      }
    }

    // Récupérer le panier
    const cartItems = await prisma.cartItem.findMany({
      where:   { userId },
      include: {
        product: {
          include: {
            variants: true,
            images:   { orderBy: { position: 'asc' }, take: 1 },
          },
        },
        variant: true,
      },
    })

    if (!cartItems.length) {
      return NextResponse.json({ error: 'Panier vide' }, { status: 400 })
    }

    // Vérifier stocks
    for (const item of cartItems) {
      const stock = item.variant?.stock ?? item.product.stock
      if (item.quantity > stock) {
        return NextResponse.json({
          error: `Stock insuffisant pour ${item.product.name}`,
        }, { status: 400 })
      }
    }

    // Créer adresse si nécessaire
    let finalAddressId = addressId
    if (!addressId && normalizedNewAddress) {
      const addr = await prisma.address.create({
        data: { userId: session.user.id, ...normalizedNewAddress },
      })
      finalAddressId = addr.id
    }

    // Calculer totaux
    const subtotal = cartItems.reduce((sum, item) => {
      const price = item.variant?.price ?? item.product.price
      return sum + price * item.quantity
    }, 0)
    
    const shippingCost = 0
    const total = subtotal
    const selectedPaymentMethod = paymentMethod || 'CASH_ON_DELIVERY'
    const isMobilePayment = ['ORANGE_MONEY', 'MTN_MONEY'].includes(selectedPaymentMethod)

    // Créer la commande en transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber:   generateOrderNumber(),
          userId,
          status:        isMobilePayment ? 'PENDING' : 'PROCESSING',
          subtotal,
          shippingCost,
          total,
          notes:         notes || null,
          addressId:     finalAddressId || null,
          paymentMethod: selectedPaymentMethod,
          paymentStatus: 'PENDING',
          items: {
            create: cartItems.map((item: any) => ({
              productId: item.productId,
              variantId: item.variantId || null,
              name:      item.product.name,
              price:     item.variant?.price ?? item.product.price,
              quantity:  item.quantity,
              image:     item.product.images?.[0]?.url || null,
            })),
          },
        },
        include: {
          items: true,
          address: true,
        },
      })

      // Décrémenter les stocks et vider le panier
      for (const item of cartItems) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data:  { stock: { decrement: item.quantity } },
          })
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data:  { stock: { decrement: item.quantity } },
          })
        }
      }

      await tx.cartItem.deleteMany({ where: { userId } })

      return newOrder
    })

    try {
      await syncProductsInTypesenseByIds(cartItems.map((item) => item.productId))
    } catch (error) {
      console.error('Typesense sync failed after order creation', error)
    }

    // Envoyer notification aux admins
    try {
      const { sendNotificationToAdmins, sendNotificationToUser } = await import('@/lib/notifications')
      const { sendOrderConfirmationEmail, sendOrderAlertToAdminsEmail } = await import('@/lib/transactional-email')

      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true }
      })

      if (!isMobilePayment) {
        await sendNotificationToAdmins(
          'Nouvelle Commande !',
          `Commande #${order.orderNumber} d'un montant de ${order.total.toLocaleString()} FCFA.`,
          { orderId: order.id, orderNumber: order.orderNumber },
          { type: 'ORDER', url: `/admin/orders/${order.id}` }
        )

        await sendNotificationToUser(
          userId,
          'Commande enregistrée',
          `Votre commande #${order.orderNumber} a bien été créée.`,
          { orderId: order.id, orderNumber: order.orderNumber },
          { type: 'ORDER', url: `/shop/orders/${order.id}` }
        )

        if (dbUser && dbUser.email) {
          await sendOrderConfirmationEmail(dbUser.email, dbUser.name || 'Client', order)
        }
        await sendOrderAlertToAdminsEmail(order, dbUser)
      }
    } catch (error) {
      console.error('Order notification/email error:', error)
    }

    return NextResponse.json(order, { status: 201 })
  } catch (error: any) {
    console.error('Unhandled JSON/Server error inside /api/orders POST:', error)
    return NextResponse.json({ error: error?.message || 'Erreur système interne. Le serveur a rencontré un problème inattendu.' }, { status: 500 })
  }
}
