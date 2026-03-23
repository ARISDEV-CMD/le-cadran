// ── Produits ──────────────────────────────────────────────────────────────────

export interface Product {
  id: string
  name: string
  slug: string
  description: string
  price: number
  comparePrice?: number | null
  sku?: string | null
  stock: number
  gender?: string
  isActive: boolean
  isFeatured: boolean
  categoryId: string
  brandId?: string | null
  createdAt: Date
  updatedAt: Date
  category: Category
  brand?: Brand | null
  images: ProductImage[]
  variants: ProductVariant[]
  specs: ProductSpec[]
  tags: ProductTag[]
}

export interface ProductImage {
  id: string
  productId: string
  url: string
  alt?: string | null
  position: number
  isPrimary: boolean
}

export interface ProductVariant {
  id: string
  productId: string
  name: string
  value: string
  price?: number | null
  stock: number
}

export interface ProductSpec {
  id: string
  productId: string
  label: string
  value: string
}

export interface ProductTag {
  id: string
  productId: string
  tag: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string | null
  image?: string | null
  parentId?: string | null
  children?: Category[]
}

export interface Brand {
  id: string
  name: string
  slug: string
  logo?: string | null
}

// ── Panier ───────────────────────────────────────────────────────────────────

export interface CartItem {
  id: string
  userId: string
  productId: string
  variantId?: string | null
  quantity: number
  product: Product
  variant?: ProductVariant | null
}

export interface CartSummary {
  items: CartItem[]
  subtotal: number
  itemCount: number
}

// ── Commandes ────────────────────────────────────────────────────────────────

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED'
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
export type PaymentMethod = 'STRIPE' | 'ORANGE_MONEY' | 'MTN_MONEY' | 'CASH_ON_DELIVERY'
export type MobileMoneyProvider = 'ORANGE_CM' | 'MTN_CM'

export interface Order {
  id: string
  orderNumber: string
  userId: string
  status: OrderStatus
  subtotal: number
  shippingCost: number
  total: number
  notes?: string | null
  addressId?: string | null
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paymentRef?: string | null
  mobileMoneyPhone?: string | null
  createdAt: Date
  updatedAt: Date
  items: OrderItem[]
  address?: Address | null
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  variantId?: string | null
  name: string
  price: number
  quantity: number
  image?: string | null
  product: Product
  variant?: ProductVariant | null
}

// ── Adresses ─────────────────────────────────────────────────────────────────

export interface Address {
  id: string
  userId: string
  label: string
  fullName: string
  phone: string
  street: string
  city: string
  district?: string | null
  country: string
  isDefault: boolean
}

// ── Utilisateur ───────────────────────────────────────────────────────────────

export type UserRole = 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN'

export interface User {
  id: string
  name?: string | null
  email: string
  phone?: string | null
  role: UserRole
  image?: string | null
  createdAt: Date
}

// ── Paiement Mobile Money ─────────────────────────────────────────────────────

export interface MobileMoneyPaymentRequest {
  provider: MobileMoneyProvider
  phone: string
  amount: number
  orderId: string
  customerName: string
}

export interface MobileMoneyPaymentResponse {
  success: boolean
  reference: string
  providerRef?: string
  message: string
  redirectUrl?: string
}

// ── API Responses ─────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// ── Filtres catalogue ─────────────────────────────────────────────────────────

export interface ProductFilters {
  category?: string
  brand?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  isFeatured?: boolean
  search?: string
  sortBy?: 'price_asc' | 'price_desc' | 'newest' | 'featured'
  page?: number
  pageSize?: number
}

// ── Stats Admin ───────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalRevenue: number
  totalOrders: number
  totalCustomers: number
  totalProducts: number
  revenueGrowth: number
  ordersGrowth: number
  recentOrders: Order[]
  topProducts: Array<Product & { salesCount: number }>
}
