import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function normalizeEmailAddress(email: string): string {
  return email.trim().toLowerCase()
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING:    'Paiement en attente',
  CONFIRMED:  'En préparation',
  PROCESSING: 'En préparation',
  SHIPPED:    'Expédiée',
  DELIVERED:  'Livrée',
  CANCELLED:  'Annulée',
  REFUNDED:   'Remboursée',
}

export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING:    'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  CONFIRMED:  'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  PROCESSING: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  SHIPPED:    'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  DELIVERED:  'bg-green-500/10 text-green-400 border border-green-500/20',
  CANCELLED:  'bg-red-500/10 text-red-400 border border-red-500/20',
  REFUNDED:   'bg-slate-500/10 text-slate-300 border border-slate-500/20',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  STRIPE:           'Carte bancaire',
  ORANGE_MONEY:     'Orange Money',
  MTN_MONEY:        'MTN Mobile Money',
  CASH_ON_DELIVERY: 'Paiement à la livraison',
}

export function formatPrice(amount: number, currency = 'XAF'): string {
  if (currency === 'XAF') {
    return new Intl.NumberFormat('fr-CM', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount)
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text
  return text.slice(0, length) + '...'
}

export function generateOrderNumber(): string {
  const date = new Date()
  const year = date.getFullYear().toString().slice(-2)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `LC-${year}${month}${day}-${random}`
}

export function getDiscountPercent(price: number, comparePrice: number): number {
  const salePrice = Number(price)
  const originalPrice = Number(comparePrice)

  if (!Number.isFinite(salePrice) || !Number.isFinite(originalPrice)) return 0
  if (originalPrice <= 0 || originalPrice <= salePrice) return 0

  return Math.floor(((originalPrice - salePrice) / originalPrice) * 100)
}

export const discountPercent = getDiscountPercent

export function isShowcaseProductImage(url: string): boolean {
  return /\/_ \(\d+\)\.(png|jpe?g|webp|gif|avif)$/i.test(url)
}

export function getPreferredProductImageUrl(
  images: Array<{ url: string; isPrimary?: boolean; position?: number }>
): string | null {
  if (!images.length) return null

  const scoredImages = [...images].sort((left, right) => {
    const leftShowcase = isShowcaseProductImage(left.url) ? 1 : 0
    const rightShowcase = isShowcaseProductImage(right.url) ? 1 : 0
    if (leftShowcase !== rightShowcase) return rightShowcase - leftShowcase

    const leftPrimary = left.isPrimary ? 1 : 0
    const rightPrimary = right.isPrimary ? 1 : 0
    if (leftPrimary !== rightPrimary) return rightPrimary - leftPrimary

    return (left.position ?? Number.MAX_SAFE_INTEGER) - (right.position ?? Number.MAX_SAFE_INTEGER)
  })

  return scoredImages[0]?.url ?? null
}

export function generateReference(prefix: string): string {
  const date = new Date()
  const ts = date
    .toISOString()
    .replace(/[-:.TZ]/g, '')
    .slice(0, 14) // YYYYMMDDHHMMSS
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `${prefix}-${ts}-${rand}`
}

export function getProductMainImage(
  product: { 
    images?: Array<{ url: string; isPrimary?: boolean; position?: number }>,
    image?: string | null 
  }
): string {
  const images = product.images ?? []
  const preferred = getPreferredProductImageUrl(images)
  if (preferred) return preferred
  
  // Fallback au champ image si la relation images est absente ou vide
  if (product.image) return product.image
  
  return '/images/placeholder.svg'
}
