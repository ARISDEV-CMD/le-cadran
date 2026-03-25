import { prisma } from '@/lib/prisma'
import { formatPrice, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/utils'

export const ANALYTICS_PERIODS = {
  '7d': { label: '7 jours', days: 7, bucketCount: 7 },
  '30d': { label: '30 jours', days: 30, bucketCount: 6 },
  '90d': { label: '90 jours', days: 90, bucketCount: 6 },
  '365d': { label: '12 mois', days: 365, bucketCount: 12 },
} as const

export type AnalyticsPeriodKey = keyof typeof ANALYTICS_PERIODS

export type AnalyticsSegment = {
  label: string
  value: number
  color: string
  helper?: string
}

export type AnalyticsBarDatum = {
  label: string
  value: number
  helper?: string
  meta?: string
  href?: string
  color?: string
}

export type AnalyticsTimeDatum = {
  label: string
  value: number
  helper: string
}

const ORDER_SEQUENCE = ['DELIVERED', 'SHIPPED', 'PROCESSING', 'CONFIRMED', 'PENDING', 'CANCELLED', 'REFUNDED'] as const
const PAYMENT_SEQUENCE = ['STRIPE', 'ORANGE_MONEY', 'MTN_MONEY', 'CASH_ON_DELIVERY'] as const
const NOTIFICATION_SEQUENCE = ['ORDER', 'SUPPORT', 'ACCOUNT', 'SYSTEM'] as const
const VIP_SEQUENCE = ['PLATINUM', 'GOLD', 'SILVER', 'NONE'] as const

const ORDER_COLORS: Record<string, string> = {
  DELIVERED: '#22c55e',
  PROCESSING: '#8b5cf6',
  CONFIRMED: '#8b5cf6',
  SHIPPED: '#6366f1',
  PENDING: '#f59e0b',
  CANCELLED: '#ef4444',
  REFUNDED: '#94a3b8',
}

const PAYMENT_COLORS: Record<string, string> = {
  STRIPE: '#C9A84C',
  ORANGE_MONEY: '#f97316',
  MTN_MONEY: '#22c55e',
  CASH_ON_DELIVERY: '#8b5cf6',
}

const ACTIVITY_COLORS = {
  active: '#C9A84C',
  warm: '#A8B5C1',
  dormant: '#6b7280',
}

const CONSENT_COLORS = {
  full: '#22c55e',
  partial: '#C9A84C',
  essential: '#6b7280',
}

const NOTIFICATION_COLORS: Record<string, string> = {
  ORDER: '#C9A84C',
  SUPPORT: '#3b82f6',
  ACCOUNT: '#22c55e',
  SYSTEM: '#a855f7',
}

const NOTIFICATION_LABELS: Record<string, string> = {
  ORDER: 'Commandes',
  SUPPORT: 'Support',
  ACCOUNT: 'Comptes',
  SYSTEM: 'Système',
}

const VIP_LABELS: Record<string, string> = {
  PLATINUM: 'Platinum',
  GOLD: 'Gold',
  SILVER: 'Silver',
  NONE: 'Standard',
}

const VIP_COLORS: Record<string, string> = {
  PLATINUM: '#e5e7eb',
  GOLD: '#C9A84C',
  SILVER: '#A8B5C1',
  NONE: '#6b7280',
}

const numberFormatter = new Intl.NumberFormat('fr-FR')

export function resolveAnalyticsPeriod(input?: string): AnalyticsPeriodKey {
  if (input && input in ANALYTICS_PERIODS) {
    return input as AnalyticsPeriodKey
  }

  return '30d'
}

export function formatAnalyticsNumber(value: number) {
  return numberFormatter.format(value)
}

export function formatAnalyticsPercent(value: number) {
  const decimals = Math.abs(value) >= 10 ? 0 : 1
  return `${value.toFixed(decimals)}%`
}

export function formatAnalyticsSignedPercent(value: number) {
  return `${value >= 0 ? '+' : ''}${formatAnalyticsPercent(value)}`
}

export function analyticsPercentage(part: number, total: number) {
  if (!total) return 0
  return (part / total) * 100
}

export function analyticsPluralize(count: number, singular: string, plural = `${singular}s`) {
  return count > 1 ? plural : singular
}

function startOfDay(value: Date) {
  const next = new Date(value)
  next.setHours(0, 0, 0, 0)
  return next
}

function addDays(value: Date, days: number) {
  const next = new Date(value)
  next.setDate(next.getDate() + days)
  return next
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function getGrowth(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 0 : 100
  }

  return ((current - previous) / previous) * 100
}

function formatShortDate(value: Date, period: AnalyticsPeriodKey) {
  const options =
    period === '365d'
      ? ({ month: 'short' } satisfies Intl.DateTimeFormatOptions)
      : ({ day: '2-digit', month: 'short' } satisfies Intl.DateTimeFormatOptions)

  return new Intl.DateTimeFormat('fr-FR', options).format(value)
}

function formatRangeLabel(from: Date, to: Date) {
  return `${from.toLocaleDateString('fr-FR')} → ${to.toLocaleDateString('fr-FR')}`
}

function buildTimeSeries<T>({
  items,
  start,
  end,
  buckets,
  period,
  getDate,
  getValue,
  helperLabel,
}: {
  items: T[]
  start: Date
  end: Date
  buckets: number
  period: AnalyticsPeriodKey
  getDate: (item: T) => Date
  getValue: (item: T) => number
  helperLabel: (count: number) => string
}) {
  const startMs = start.getTime()
  const endMs = end.getTime()
  const totalDuration = Math.max(endMs - startMs, 1)

  return Array.from({ length: buckets }, (_, index) => {
    const bucketStart = new Date(startMs + (totalDuration * index) / buckets)
    const bucketEnd =
      index === buckets - 1
        ? end
        : new Date(startMs + (totalDuration * (index + 1)) / buckets)

    let count = 0
    let value = 0

    items.forEach((item) => {
      const date = getDate(item)

      if (date >= bucketStart && date < bucketEnd) {
        count += 1
        value += getValue(item)
      }
    })

    return {
      label: formatShortDate(bucketStart, period),
      value,
      helper: helperLabel(count),
    }
  })
}

export async function getAdminAnalyticsData(period: AnalyticsPeriodKey = '30d') {
  const config = ANALYTICS_PERIODS[period]
  const now = new Date()
  const currentStart = startOfDay(addDays(now, -(config.days - 1)))
  const previousStart = startOfDay(addDays(currentStart, -config.days))
  const endExclusive = addDays(startOfDay(now), 1)
  const warmThreshold = startOfDay(addDays(now, -90))

  const [
    orders,
    orderCountsByUser,
    orderItems,
    customers,
    cookieConsents,
    notifications,
    supportConversations,
    supportMessageCounts,
    activeProducts,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: previousStart, lt: endExclusive } },
      select: {
        userId: true,
        total: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        createdAt: true,
      },
    }),
    prisma.order.groupBy({
      by: ['userId'],
      where: { paymentStatus: 'PAID' },
      _count: { id: true },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          createdAt: { gte: currentStart, lt: endExclusive },
          paymentStatus: 'PAID',
        },
      },
      select: {
        productId: true,
        name: true,
        quantity: true,
        price: true,
        product: {
          select: {
            slug: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      select: {
        createdAt: true,
        lastLoginAt: true,
        lastActiveAt: true,
        vipLevel: true,
      },
    }),
    prisma.cookieConsent.findMany({
      select: {
        analytics: true,
        marketing: true,
        personalization: true,
        userId: true,
        consentedAt: true,
      },
    }),
    prisma.notification.findMany({
      where: { createdAt: { gte: currentStart, lt: endExclusive } },
      select: {
        type: true,
        readAt: true,
      },
    }),
    prisma.supportConversation.findMany({
      select: {
        userId: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.supportMessage.groupBy({
      by: ['sender'],
      where: { createdAt: { gte: currentStart, lt: endExclusive } },
      _count: { _all: true },
    }),
    prisma.product.count({ where: { isActive: true } }),
  ])

  const currentOrders = orders.filter((order) => order.createdAt >= currentStart)
  const previousOrders = orders.filter((order) => order.createdAt < currentStart)
  const currentPaidOrders = currentOrders.filter((order) => order.paymentStatus === 'PAID')
  const previousPaidOrders = previousOrders.filter((order) => order.paymentStatus === 'PAID')

  const revenueCurrent = sum(currentPaidOrders.map((order) => order.total))
  const revenuePrevious = sum(previousPaidOrders.map((order) => order.total))
  const revenueGrowth = getGrowth(revenueCurrent, revenuePrevious)
  const averageOrderValue = currentPaidOrders.length ? revenueCurrent / currentPaidOrders.length : 0
  const paymentCompletionRate = analyticsPercentage(currentPaidOrders.length, currentOrders.length)

  const currentPaidCustomers = new Set(currentPaidOrders.map((order) => order.userId))
  const repeatCustomers = orderCountsByUser.filter(
    (entry) => entry._count.id > 1 && currentPaidCustomers.has(entry.userId)
  ).length

  const totalCustomers = customers.length
  const newCustomersCurrent = customers.filter((customer) => customer.createdAt >= currentStart).length
  const newCustomersPrevious = customers.filter(
    (customer) => customer.createdAt >= previousStart && customer.createdAt < currentStart
  ).length
  const signupGrowth = getGrowth(newCustomersCurrent, newCustomersPrevious)

  const customerActivity = customers.reduce(
    (accumulator, customer) => {
      const lastSeen = customer.lastActiveAt ?? customer.lastLoginAt ?? customer.createdAt

      if (lastSeen >= currentStart) {
        accumulator.active += 1
      } else if (lastSeen >= warmThreshold) {
        accumulator.warm += 1
      } else {
        accumulator.dormant += 1
      }

      return accumulator
    },
    { active: 0, warm: 0, dormant: 0 }
  )

  const vipCounts = customers.reduce<Record<string, number>>((accumulator, customer) => {
    accumulator[customer.vipLevel] = (accumulator[customer.vipLevel] ?? 0) + 1
    return accumulator
  }, {})

  const consentsCurrent = cookieConsents.filter((consent) => consent.consentedAt >= currentStart)
  const fullConsentCount = cookieConsents.filter(
    (consent) => consent.analytics && consent.marketing && consent.personalization
  ).length
  const partialConsentCount = cookieConsents.filter((consent) => {
    const acceptedCount = [consent.analytics, consent.marketing, consent.personalization].filter(Boolean).length
    return acceptedCount > 0 && acceptedCount < 3
  }).length
  const essentialOnlyConsentCount = cookieConsents.length - fullConsentCount - partialConsentCount
  const identifiedConsentCount = cookieConsents.filter((consent) => Boolean(consent.userId)).length

  const consentAcceptance = {
    analytics: analyticsPercentage(cookieConsents.filter((consent) => consent.analytics).length, cookieConsents.length),
    marketing: analyticsPercentage(cookieConsents.filter((consent) => consent.marketing).length, cookieConsents.length),
    personalization: analyticsPercentage(
      cookieConsents.filter((consent) => consent.personalization).length,
      cookieConsents.length
    ),
  }

  const notificationTypeCounts = notifications.reduce<Record<string, number>>((accumulator, notification) => {
    accumulator[notification.type] = (accumulator[notification.type] ?? 0) + 1
    return accumulator
  }, {})
  const unreadNotificationsCount = notifications.filter((notification) => !notification.readAt).length

  const openSupportCount = supportConversations.filter((conversation) => conversation.status === 'OPEN').length
  const supportConversationsCurrent = supportConversations.filter(
    (conversation) => conversation.createdAt >= currentStart
  ).length
  const supportVisitorCount = supportConversations.filter((conversation) => !conversation.userId).length
  const supportMessageTotals = supportMessageCounts.reduce(
    (accumulator, entry) => {
      if (entry.sender === 'ADMIN') {
        accumulator.admin += entry._count._all
      } else {
        accumulator.visitor += entry._count._all
      }

      return accumulator
    },
    { admin: 0, visitor: 0 }
  )

  const revenueSeries = buildTimeSeries({
    items: currentPaidOrders,
    start: currentStart,
    end: endExclusive,
    buckets: config.bucketCount,
    period,
    getDate: (order) => order.createdAt,
    getValue: (order) => order.total,
    helperLabel: (count) => `${count} ${analyticsPluralize(count, 'commande')}`,
  })

  const userSeries = buildTimeSeries({
    items: customers.filter((customer) => customer.createdAt >= currentStart && customer.createdAt < endExclusive),
    start: currentStart,
    end: endExclusive,
    buckets: config.bucketCount,
    period,
    getDate: (customer) => customer.createdAt,
    getValue: () => 1,
    helperLabel: (count) => `${count} ${analyticsPluralize(count, 'compte')}`,
  })

  const topProductsMap = new Map<
    string,
    { label: string; value: number; units: number; href?: string }
  >()
  const topCategoriesMap = new Map<
    string,
    { label: string; value: number; units: number; href?: string }
  >()

  orderItems.forEach((item) => {
    const revenue = item.price * item.quantity

    const existingProduct = topProductsMap.get(item.productId)
    topProductsMap.set(item.productId, {
      label: item.name,
      value: (existingProduct?.value ?? 0) + revenue,
      units: (existingProduct?.units ?? 0) + item.quantity,
      href: item.product?.slug ? `/admin/products/${item.product.slug}` : undefined,
    })

    const categoryId = item.product.category?.id ?? 'uncategorized'
    const existingCategory = topCategoriesMap.get(categoryId)
    topCategoriesMap.set(categoryId, {
      label: item.product.category?.name ?? 'Sans catégorie',
      value: (existingCategory?.value ?? 0) + revenue,
      units: (existingCategory?.units ?? 0) + item.quantity,
      href: item.product.category?.slug ? `/admin/categories/${item.product.category.slug}` : '/admin/categories',
    })
  })

  const topProducts: AnalyticsBarDatum[] = [...topProductsMap.values()]
    .sort((left, right) => right.value - left.value)
    .slice(0, 6)
    .map((item) => ({
      label: item.label,
      value: item.value,
      meta: formatPrice(item.value),
      helper: `${item.units} ${analyticsPluralize(item.units, 'pièce')}`,
      href: item.href,
      color: '#C9A84C',
    }))

  const topCategories: AnalyticsBarDatum[] = [...topCategoriesMap.values()]
    .sort((left, right) => right.value - left.value)
    .slice(0, 6)
    .map((item) => ({
      label: item.label,
      value: item.value,
      meta: formatPrice(item.value),
      helper: `${item.units} ${analyticsPluralize(item.units, 'article')}`,
      href: item.href,
      color: '#A8B5C1',
    }))

  return {
    period,
    periodLabel: config.label,
    periodDays: config.days,
    activeProducts,
    averageOrderValue,
    consentsCurrentCount: consentsCurrent.length,
    consentAcceptance,
    consentSegments: [
      { label: 'Consentement complet', value: fullConsentCount, color: CONSENT_COLORS.full },
      { label: 'Consentement partiel', value: partialConsentCount, color: CONSENT_COLORS.partial },
      { label: 'Essentiels seulement', value: essentialOnlyConsentCount, color: CONSENT_COLORS.essential },
    ] satisfies AnalyticsSegment[],
    cookieConsentsCount: cookieConsents.length,
    customerActivitySegments: [
      { label: 'Actifs période', value: customerActivity.active, color: ACTIVITY_COLORS.active },
      { label: 'À relancer', value: customerActivity.warm, color: ACTIVITY_COLORS.warm },
      { label: 'Dormants', value: customerActivity.dormant, color: ACTIVITY_COLORS.dormant },
    ] satisfies AnalyticsSegment[],
    formatLabel: formatRangeLabel(currentStart, now),
    identifiedConsentShare: analyticsPercentage(identifiedConsentCount, cookieConsents.length),
    newCustomersCurrent,
    notificationSegments: NOTIFICATION_SEQUENCE.map((type) => ({
      label: NOTIFICATION_LABELS[type],
      value: notificationTypeCounts[type] ?? 0,
      color: NOTIFICATION_COLORS[type],
    })) satisfies AnalyticsSegment[],
    notificationsCurrentCount: notifications.length,
    openSupportCount,
    orderStatusSegments: ORDER_SEQUENCE.map((status) => ({
      label: ORDER_STATUS_LABELS[status],
      value: currentOrders.filter((order) => order.status === status).length,
      color: ORDER_COLORS[status],
    })) satisfies AnalyticsSegment[],
    paidOrdersCount: currentPaidOrders.length,
    paymentCompletionRate,
    paymentSegments: PAYMENT_SEQUENCE.map((method) => ({
      label: PAYMENT_METHOD_LABELS[method],
      value: currentOrders.filter((order) => order.paymentMethod === method).length,
      color: PAYMENT_COLORS[method],
    })) satisfies AnalyticsSegment[],
    repeatCustomers,
    revenueCurrent,
    revenueGrowth,
    signupGrowth,
    supportConversationsCurrent,
    supportMessageRows: [
      {
        label: 'Messages clients / visiteurs',
        value: supportMessageTotals.visitor,
        meta: formatAnalyticsNumber(supportMessageTotals.visitor),
        helper: `${formatAnalyticsPercent(
          analyticsPercentage(
            supportMessageTotals.visitor,
            supportMessageTotals.visitor + supportMessageTotals.admin
          )
        )} du trafic support`,
        color: '#C9A84C',
      },
      {
        label: 'Réponses admin',
        value: supportMessageTotals.admin,
        meta: formatAnalyticsNumber(supportMessageTotals.admin),
        helper: `${formatAnalyticsPercent(
          analyticsPercentage(
            supportMessageTotals.admin,
            supportMessageTotals.visitor + supportMessageTotals.admin
          )
        )} des échanges`,
        color: '#3b82f6',
      },
    ] satisfies AnalyticsBarDatum[],
    supportVisitorShare: analyticsPercentage(supportVisitorCount, supportConversations.length),
    topCategories,
    topProducts,
    totalCustomers,
    totalOrdersCurrent: currentOrders.length,
    unreadNotificationsCount,
    vipRows: VIP_SEQUENCE.map((level) => ({
      label: VIP_LABELS[level],
      value: vipCounts[level] ?? 0,
      color: VIP_COLORS[level],
    })) satisfies AnalyticsSegment[],
    weeklyRevenue: revenueSeries satisfies AnalyticsTimeDatum[],
    weeklyUsers: userSeries satisfies AnalyticsTimeDatum[],
  }
}
