import 'server-only'

import crypto from 'crypto'

import { prisma } from '@/lib/prisma'
import { sendNotificationToAdmins, sendNotificationToUser } from '@/lib/notifications'
import { extractDigits } from '@/lib/phone'
import { syncProductsInTypesenseByIds } from '@/lib/typesense/products'
import { generateReference } from '@/lib/utils'
import type { MobileMoneyPaymentRequest, MobileMoneyPaymentResponse, MobileMoneyProvider } from '@/types'

const NOTCHPAY_API_URL = 'https://api.notchpay.co'
export const NOTCHPAY_MIN_AMOUNT_XAF = 5

type NotchPayPaymentStatus = 'PENDING' | 'PAID' | 'FAILED'

type NotchPayInitializeResponse = {
  code?: number
  status?: string
  message?: string
  authorization_url?: string
  transaction?: {
    id?: string
    reference?: string
    status?: string
  }
}

type NotchPayRetrieveResponse = {
  code?: number
  status?: string
  message?: string
  transaction?: {
    id?: string
    reference?: string
    status?: string
    amount?: number
    customer_meta?: Record<string, unknown>
  }
}

function getAppUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '')
}

function getProviderChannel(_provider: MobileMoneyProvider) {
  return 'cm.mobile'
}

function getPaymentMethod(provider: MobileMoneyProvider) {
  return provider === 'ORANGE_CM' ? 'ORANGE_MONEY' : 'MTN_MONEY'
}

function formatNotchPayPhone(phone: string) {
  const digits = extractDigits(phone)
  return digits ? `+${digits}` : ''
}

function notchPayHeaders() {
  const publicKey = process.env.NOTCHPAY_PUBLIC_KEY
  const privateKey = process.env.NOTCHPAY_PRIVATE_KEY

  if (!publicKey || !privateKey) {
    throw new Error('Notch Pay n’est pas configuré.')
  }

  return {
    Authorization: publicKey,
    'X-Grant': privateKey,
    'Content-Type': 'application/json',
  }
}

export function isNotchPayConfigured() {
  return Boolean(process.env.NOTCHPAY_PUBLIC_KEY && process.env.NOTCHPAY_PRIVATE_KEY)
}

function mapNotchPayStatus(status: string | null | undefined): NotchPayPaymentStatus {
  switch ((status || '').toLowerCase()) {
    case 'complete':
    case 'completed':
    case 'successful':
    case 'success':
      return 'PAID'
    case 'failed':
    case 'canceled':
    case 'cancelled':
    case 'expired':
      return 'FAILED'
    default:
      return 'PENDING'
  }
}

async function initializeCollectPayment(input: {
  orderId: string
  orderNumber: string
  amount: number
  provider: MobileMoneyProvider
  phone: string
  customerName: string
  customerEmail: string
}) {
  const reference = generateReference(input.provider === 'ORANGE_CM' ? 'NPOM' : 'NPMTN')
  const callback = `${getAppUrl()}/api/payment/notchpay/callback?orderId=${input.orderId}&reference=${reference}`
  const normalizedPhone = formatNotchPayPhone(input.phone)

  const response = await fetch(`${NOTCHPAY_API_URL}/payments`, {
    method: 'POST',
    headers: notchPayHeaders(),
    body: JSON.stringify({
      amount: Math.round(input.amount),
      currency: 'XAF',
      email: input.customerEmail,
      phone: normalizedPhone,
      description: `Paiement commande ${input.orderNumber}`,
      reference,
      callback,
      locked_currency: 'XAF',
      locked_country: 'CM',
      locked_channel: getProviderChannel(input.provider),
      customer_meta: {
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        provider: input.provider,
      },
    }),
    cache: 'no-store',
  })

  const data = (await response.json().catch(() => ({}))) as NotchPayInitializeResponse

  if (!response.ok || !data.authorization_url) {
    return {
      success: false,
      reference,
      message: data.message || 'Impossible d’initialiser le paiement Notch Pay.',
    } satisfies MobileMoneyPaymentResponse
  }

  return {
    success: true,
    reference,
    providerRef: data.transaction?.id || data.transaction?.reference,
    redirectUrl: data.authorization_url,
    message: data.message || 'Redirection vers Notch Pay',
  } satisfies MobileMoneyPaymentResponse
}

async function fetchPaymentStatus(referenceOrProviderRef: string) {
  const response = await fetch(`${NOTCHPAY_API_URL}/payments/${referenceOrProviderRef}`, {
    method: 'GET',
    headers: {
      Authorization: process.env.NOTCHPAY_PUBLIC_KEY!,
      'X-Grant': process.env.NOTCHPAY_PRIVATE_KEY!,
    },
    cache: 'no-store',
  })

  const data = (await response.json().catch(() => ({}))) as NotchPayRetrieveResponse

  if (!response.ok) {
    throw new Error(data.message || 'Impossible de vérifier le paiement Notch Pay.')
  }

  return data
}

async function applyStockForOrderItems(
  tx: Omit<typeof prisma, '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends' | '$use'>,
  items: Array<{ productId: string; variantId: string | null; quantity: number }>,
  mode: 'decrement' | 'increment'
) {
  for (const item of items) {
    if (item.variantId) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { [mode]: item.quantity } },
      })
    } else {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { [mode]: item.quantity } },
      })
    }
  }
}

async function _removeOrderedItemsFromCart(
  tx: Omit<typeof prisma, '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends' | '$use'>,
  userId: string,
  items: Array<{ productId: string; variantId: string | null; quantity: number }>
) {
  for (const item of items) {
    const existingCartItem = await tx.cartItem.findFirst({
      where: {
        userId,
        productId: item.productId,
        variantId: item.variantId,
      },
      select: { id: true, quantity: true },
    })

    if (!existingCartItem) continue

    if (existingCartItem.quantity <= item.quantity) {
      await tx.cartItem.delete({
        where: { id: existingCartItem.id },
      })
    } else {
      await tx.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: existingCartItem.quantity - item.quantity },
      })
    }
  }
}

async function markPaymentAsPaid(transaction: { orderId: string; reference: string; providerRef: string | null }) {
  // 1. Mise à jour atomique conditionnelle pour éviter la condition de course
  // La commande n'est mise à jour QUE si elle est encore en PENDING
  const updateResult = await prisma.order.updateMany({
    where: { id: transaction.orderId, paymentStatus: 'PENDING' },
    data: {
      paymentStatus: 'PAID',
      status: 'PROCESSING',
      paymentRef: transaction.reference,
      mobileMoneyRef: transaction.reference,
    },
  })

  if (updateResult.count === 0) {
    // La commande est déjà payée (ou introuvable), on ignore
    return true
  }

  // 2. Mettre à jour le statut de la transaction
  await prisma.mobileMoneyTransaction.update({
    where: { reference: transaction.reference },
    data: { status: 'PAID' },
  })

  // 3. Récupérer les données pour l'envoi des notifications
  const order = await prisma.order.findUnique({
    where: { id: transaction.orderId },
    select: { id: true, userId: true, orderNumber: true },
  })

  if (!order) return true

  await Promise.allSettled([
    sendNotificationToUser(
      order.userId,
      'Paiement confirmé',
      `Votre paiement pour la commande #${order.orderNumber} a bien été confirmé.`,
      { orderId: order.id, orderNumber: order.orderNumber },
      {
        type: 'ORDER',
        url: `/shop/orders/${order.id}?payment=success`,
      }
    ),
    sendNotificationToAdmins(
      'Paiement reçu',
      `Le paiement de la commande #${order.orderNumber} a été confirmé.`,
      { orderId: order.id, orderNumber: order.orderNumber },
      {
        type: 'ORDER',
        url: `/admin/orders/${order.id}`,
      }
    ),
  ])

  return true
}

export async function rollbackPendingMobileOrder(transaction: { orderId: string; reference: string }, userId?: string) {
  const order = await prisma.order.findUnique({
    where: { id: transaction.orderId },
    select: {
      id: true,
      userId: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      items: {
        select: {
          productId: true,
          variantId: true,
          quantity: true,
        },
      },
    },
  })

  if (!order) {
    await prisma.mobileMoneyTransaction.deleteMany({
      where: { reference: transaction.reference },
    })
    return
  }

  if (order.paymentStatus === 'PAID') return

  const ownerId = userId ?? order.userId
  const shouldRestoreReservedStock = order.status !== 'CANCELLED' && order.status !== 'REFUNDED'

  await prisma.$transaction(async (tx) => {
    if (shouldRestoreReservedStock) {
      await applyStockForOrderItems(tx, order.items, 'increment')

      for (const item of order.items) {
        const existingCartItem = await tx.cartItem.findFirst({
          where: {
            userId: ownerId,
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
              userId: ownerId,
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            },
          })
        }
      }
    }

    await tx.mobileMoneyTransaction.updateMany({
      where: { orderId: order.id, status: 'PENDING' },
      data: { status: 'FAILED' }
    })

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        paymentStatus: 'FAILED',
      }
    })
  })

  try {
    await syncProductsInTypesenseByIds(order.items.map((item) => item.productId))
  } catch (error) {
    console.error('Typesense sync failed after mobile payment rollback', error)
  }
}

async function markPaymentAsFailed(transaction: { orderId: string; reference: string }) {
  await rollbackPendingMobileOrder(transaction)
}

function getWebhookSignature(headers: Headers) {
  return (
    headers.get('x-notch-signature') ||
    headers.get('x-notchpay-signature') ||
    headers.get('X-Notch-Signature') ||
    ''
  )
}

export function verifyNotchPayWebhookSignature(payload: string, headers: Headers) {
  const secret = process.env.NOTCHPAY_WEBHOOK_SECRET
  const signature = getWebhookSignature(headers)

  if (!secret || !signature) return false

  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex')

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'))
  } catch {
    return false
  }
}

function getEventReference(data: any) {
  return (
    data?.reference ||
    data?.transaction?.reference ||
    data?.payment?.reference ||
    null
  )
}

function getEventProviderRef(data: any) {
  return (
    data?.id ||
    data?.transaction?.id ||
    data?.payment?.id ||
    null
  )
}

async function findTransactionForSync(reference: string) {
  const transaction = await prisma.mobileMoneyTransaction.findUnique({
    where: { reference },
    select: { orderId: true, reference: true, providerRef: true, status: true, order: { select: { total: true } } },
  })

  return transaction
}

export async function initiateNotchPayPayment(
  req: MobileMoneyPaymentRequest & { customerEmail: string; orderNumber: string }
): Promise<MobileMoneyPaymentResponse> {
  if (!isNotchPayConfigured()) {
    return {
      success: false,
      reference: '',
      message: 'Notch Pay n’est pas encore configuré.',
    }
  }

  if (Math.round(req.amount) < NOTCHPAY_MIN_AMOUNT_XAF) {
    return {
      success: false,
      reference: '',
      message: `Le montant minimum pour un paiement mobile est de ${NOTCHPAY_MIN_AMOUNT_XAF} FCFA.`,
    }
  }

  const result = await initializeCollectPayment({
    orderId: req.orderId,
    orderNumber: req.orderNumber,
    amount: req.amount,
    provider: req.provider,
    phone: req.phone,
    customerName: req.customerName,
    customerEmail: req.customerEmail,
  })

  if (!result.success) return result

  await prisma.mobileMoneyTransaction.create({
    data: {
      orderId: req.orderId,
      provider: req.provider,
      phone: extractDigits(req.phone),
      amount: req.amount,
      reference: result.reference,
      status: 'PENDING',
      providerRef: result.providerRef,
    },
  })

  await prisma.order.update({
    where: { id: req.orderId },
    data: {
      paymentMethod: getPaymentMethod(req.provider),
      paymentRef: result.reference,
      mobileMoneyRef: result.reference,
      mobileMoneyPhone: extractDigits(req.phone),
      paymentStatus: 'PENDING',
    },
  })

  return result
}

export async function syncNotchPayPayment(reference: string) {
  const transaction = await findTransactionForSync(reference)
  if (!transaction) return { found: false, paid: false, status: 'FAILED' as NotchPayPaymentStatus }

  const payment = await fetchPaymentStatus(transaction.providerRef || transaction.reference)
  const status = mapNotchPayStatus(payment.transaction?.status)

  if (status === 'PAID') {
    // Notch Pay peut renvoyer le montant net (après frais d'environ 6%) 
    // ou le montant brut. Pour éviter un faux-positif de fraude (et donc un rollback), 
    // on assouplit la marge (ex: on accepte si le montant est = ou > au total moins 10% de frais)
    const returnedAmount = Math.round(payment.transaction?.amount ?? 0)
    const expectedAmount = Math.round(transaction.order.total)
    
    // Si le montant retourné couvre au moins 90% de la commande (soit les 100% moins les frais Notch)
    const isAmountPlausible = returnedAmount >= expectedAmount * 0.9

    if (isAmountPlausible) {
      await markPaymentAsPaid(transaction)
      return { found: true, paid: true, status }
    } else {
      console.error(`[NOTCHPAY] Fraude potentielle détectée : montant attendu ${expectedAmount}, reçu net ${returnedAmount}`)
      await markPaymentAsFailed(transaction)
      return { found: true, paid: false, status: 'FAILED' as NotchPayPaymentStatus }
    }
  }

  if (status === 'FAILED' && transaction.status !== 'FAILED') {
    await markPaymentAsFailed(transaction)
  }

  return { found: true, paid: false, status }
}

export async function handleNotchPayWebhook(payload: string) {
  const event = JSON.parse(payload)
  const eventType = String(event?.type || '')
  const data = event?.data || {}
  const reference = getEventReference(data)
  const providerRef = getEventProviderRef(data)

  let transaction = reference
    ? await prisma.mobileMoneyTransaction.findUnique({
        where: { reference },
        select: { orderId: true, reference: true, providerRef: true, status: true, order: { select: { total: true } } },
      })
    : null

  if (!transaction && providerRef) {
    transaction = await prisma.mobileMoneyTransaction.findFirst({
      where: { providerRef },
      select: { orderId: true, reference: true, providerRef: true, status: true, order: { select: { total: true } } },
    })
  }

  if (!transaction) {
    return { processed: false }
  }

  if (eventType === 'payment.complete') {
    const eventAmount = Math.round(data?.amount || data?.transaction?.amount || data?.payment?.amount || 0)
    const orderTotal = Math.round(transaction.order.total)
    
    // Même tolérance que pour syncNotchPayPayment (absorption des frais possibles)
    if (eventAmount >= orderTotal * 0.9) {
      await markPaymentAsPaid(transaction)
    } else {
      console.error(`[NOTCHPAY_WEBHOOK] Fraude détectée. Attendu ${orderTotal}, reçu ${eventAmount}`)
      await markPaymentAsFailed(transaction)
    }
    return { processed: true }
  }

  if (['payment.failed', 'payment.canceled', 'payment.expired'].includes(eventType)) {
    if (transaction.status !== 'FAILED') {
      await markPaymentAsFailed(transaction)
    }
    return { processed: true }
  }

  return { processed: false }
}
