import { notifyN8n } from '@/lib/n8n'

export type OrderWorkflowAddress = {
  id?: string | null
  label?: string | null
  fullName?: string | null
  phone?: string | null
  street?: string | null
  district?: string | null
  city?: string | null
  country?: string | null
  isDefault?: boolean | null
}

export type OrderWorkflowItem = {
  productId: string
  variantId?: string | null
  productSlug?: string | null
  name: string
  quantity: number
  unitPrice: number
  lineTotal: number
  image?: string | null
  brand?: string | null
  category?: string | null
  variantName?: string | null
  variantValue?: string | null
}

export type OrderWorkflowInput = {
  order: {
    id: string
    orderNumber: string
    userId: string
    addressId?: string | null
    status: string
    paymentStatus: string
    paymentMethod: string
    subtotal: number
    shippingCost: number
    total: number
    notes?: string | null
    paymentRef?: string | null
    mobileMoneyRef?: string | null
    mobileMoneyPhone?: string | null
    createdAt: Date | string
    updatedAt?: Date | string | null
  }
  customer: {
    id: string
    email?: string | null
    name?: string | null
    phone?: string | null
  }
  address?: OrderWorkflowAddress | null
  items: OrderWorkflowItem[]
  source?: string
}

export type OrderStatusValidationInput = {
  order: {
    id: string
    orderNumber: string
    status: string
    paymentStatus: string
    updatedAt?: Date | string | null
  }
  previousStatus: string
  previousPaymentStatus: string
  changedBy: 'admin' | 'customer'
  changedById: string
  source?: string
}

function toIsoString(value: Date | string | null | undefined) {
  if (!value) return null
  return value instanceof Date ? value.toISOString() : value
}

function resolveAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? null
}

export function buildOrderRecordedWorkflowPayload(input: OrderWorkflowInput) {
  const quantityTotal = input.items.reduce((sum, item) => sum + item.quantity, 0)
  const uniqueProductCount = new Set(input.items.map((item) => item.productId)).size
  const isMobilePayment = ['ORANGE_MONEY', 'MTN_MONEY'].includes(input.order.paymentMethod)
  const appUrl = resolveAppUrl()
  const customerOrderPath = `/shop/orders/${input.order.id}`
  const adminOrderPath = `/admin/orders/${input.order.id}`

  return {
    // Legacy flat fields kept for backward compatibility with existing automations.
    id: input.order.id,
    orderId: input.order.id,
    orderNumber: input.order.orderNumber,
    total: input.order.total,
    paymentMethod: input.order.paymentMethod,
    customerEmail: input.customer.email ?? null,
    customerName: input.customer.name ?? 'Client',
    userId: input.customer.id,
    items: input.items.map((item) => ({
      name: item.name,
      qty: item.quantity,
      price: item.unitPrice,
    })),

    workflow: 'order-recorded',
    workflowVersion: 1,
    source: input.source ?? 'api-orders',
    order: {
      id: input.order.id,
      orderNumber: input.order.orderNumber,
      status: input.order.status,
      paymentStatus: input.order.paymentStatus,
      paymentMethod: input.order.paymentMethod,
      subtotal: input.order.subtotal,
      shippingCost: input.order.shippingCost,
      total: input.order.total,
      notes: input.order.notes ?? null,
      paymentRef: input.order.paymentRef ?? null,
      mobileMoneyRef: input.order.mobileMoneyRef ?? null,
      mobileMoneyPhone: input.order.mobileMoneyPhone ?? null,
      addressId: input.order.addressId ?? null,
      isMobilePayment,
      createdAt: toIsoString(input.order.createdAt),
      updatedAt: toIsoString(input.order.updatedAt),
      currency: 'XAF',
    },
    customer: {
      id: input.customer.id,
      email: input.customer.email ?? null,
      name: input.customer.name ?? null,
      phone: input.customer.phone ?? null,
    },
    shippingAddress: input.address
      ? {
          id: input.address.id ?? null,
          label: input.address.label ?? null,
          fullName: input.address.fullName ?? null,
          phone: input.address.phone ?? null,
          street: input.address.street ?? null,
          district: input.address.district ?? null,
          city: input.address.city ?? null,
          country: input.address.country ?? null,
          isDefault: input.address.isDefault ?? null,
        }
      : null,
    itemsDetailed: input.items,
    summary: {
      itemCount: input.items.length,
      quantityTotal,
      uniqueProductCount,
    },
    meta: {
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development',
      app: 'le-cadran',
    },
    links: {
      customerOrderUrl: appUrl ? `${appUrl}${customerOrderPath}` : null,
      adminOrderUrl: appUrl ? `${appUrl}${adminOrderPath}` : null,
    },
  }
}

export type OrderWorkflowPayload = ReturnType<typeof buildOrderRecordedWorkflowPayload>

export async function notifyOrderRecordedWorkflow(input: OrderWorkflowInput) {
  await notifyN8n('nouvelle-commande', buildOrderRecordedWorkflowPayload(input))
}

export function buildOrderStatusValidationPayload(input: OrderStatusValidationInput) {
  return {
    workflow: 'validation-commande',
    workflowVersion: 1,
    eventType: 'ORDER_STATUS_UPDATED',
    orderId: input.order.id,
    orderNumber: input.order.orderNumber,
    status: input.order.status,
    previousStatus: input.previousStatus,
    paymentStatus: input.order.paymentStatus,
    previousPaymentStatus: input.previousPaymentStatus,
    changedBy: input.changedBy,
    changedById: input.changedById,
    changedAt: toIsoString(input.order.updatedAt) ?? new Date().toISOString(),
    source: input.source ?? `${input.changedBy}-order-status`,
  }
}

export type OrderStatusValidationPayload = ReturnType<typeof buildOrderStatusValidationPayload>

export async function notifyOrderStatusValidationWorkflow(input: OrderStatusValidationInput) {
  await notifyN8n('validation-commande', buildOrderStatusValidationPayload(input))
}
