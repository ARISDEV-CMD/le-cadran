import { Prisma } from '@prisma/client'
import { unstable_cache } from 'next/cache'
import { buildProductSearchOr } from '@/lib/product-search'
import { prisma } from '@/lib/prisma'
import { getDescendantCategoryIds } from '@/lib/category-tree'
import {
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  isStorefrontPlacementKey,
} from '@/lib/home-sections'

export type ProductListFilters = {
  page?: string | number | null
  pageSize?: string | number | null
  category?: string | null
  brand?: string | null
  search?: string | null
  minPrice?: string | number | null
  maxPrice?: string | number | null
  inStock?: string | boolean | null
  featured?: string | boolean | null
  tag?: string | null
  sale?: string | boolean | null
  sortBy?: string | null
  gender?: string | null
  storefrontBlock?: string | null
}

type NormalizedProductListFilters = {
  page: number
  pageSize: number
  category: string | null
  brand: string | null
  search: string | null
  minPrice: number | undefined
  maxPrice: number | undefined
  inStock: boolean
  featured: boolean
  tag: string | null
  sale: boolean
  sortBy: 'price_asc' | 'price_desc' | 'featured' | 'newest'
  gender: string | null
  storefrontBlock: import('@/lib/home-sections').StorefrontPlacementKey | null
}

function logProductListingSource(
  source: 'typesense' | 'postgres',
  filters: ProductListFilters,
  details: { total: number; page: number; pageSize: number; reason?: string }
) {
  if (process.env.NODE_ENV === 'production') return

  console.info('[product-listing]', {
    source,
    query: filters.search?.trim() || '',
    category: filters.category?.trim() || null,
    brand: filters.brand?.trim() || null,
    sortBy: filters.sortBy ?? 'newest',
    storefrontBlock: filters.storefrontBlock?.trim() || null,
    page: details.page,
    pageSize: details.pageSize,
    total: details.total,
    reason: details.reason ?? null,
  })
}

function toPositiveInt(value: string | number | null | undefined, fallback: number) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

function toNumberOrUndefined(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return undefined
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function toBoolean(value: string | boolean | null | undefined) {
  if (typeof value === 'boolean') return value
  return value === 'true'
}

function normalizeProductFilters(filters: ProductListFilters): NormalizedProductListFilters {
  const page = toPositiveInt(filters.page, 1)
  const pageSize = toPositiveInt(filters.pageSize, 12)
  const category = filters.category?.trim() || null
  const brand = filters.brand?.trim() || null
  const search = filters.search?.trim() || null
  const minPrice = toNumberOrUndefined(filters.minPrice)
  const maxPrice = toNumberOrUndefined(filters.maxPrice)
  const inStock = toBoolean(filters.inStock)
  const featured = toBoolean(filters.featured)
  const tag = filters.tag?.trim() || null
  const sale = toBoolean(filters.sale)
  const sortByRaw = filters.sortBy ?? 'newest'
  const sortBy: NormalizedProductListFilters['sortBy'] =
    sortByRaw === 'price_asc' || sortByRaw === 'price_desc' || sortByRaw === 'featured'
      ? sortByRaw
      : 'newest'
  const gender = filters.gender?.trim() || null
  const storefrontBlockInput = filters.storefrontBlock?.trim() || null
  const storefrontBlock: NormalizedProductListFilters['storefrontBlock'] =
    storefrontBlockInput && isStorefrontPlacementKey(storefrontBlockInput)
      ? storefrontBlockInput
      : null

  return {
    page,
    pageSize,
    category,
    brand,
    search,
    minPrice,
    maxPrice,
    inStock,
    featured,
    tag,
    sale,
    sortBy,
    gender,
    storefrontBlock,
  }
}

function appendWhereAnd(where: Prisma.ProductWhereInput, condition: Prisma.ProductWhereInput) {
  const currentAnd = Array.isArray(where.AND)
    ? where.AND
    : where.AND
      ? [where.AND]
      : []

  where.AND = [...currentAnd, condition]
}

const TOP_SELLER_ORDER_STATUSES = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const

async function runProductListingQuery(filters: NormalizedProductListFilters) {
  const {
    page,
    pageSize,
    category,
    brand,
    search,
    minPrice,
    maxPrice,
    inStock,
    featured,
    tag,
    sale,
    sortBy,
    gender,
    storefrontBlock,
  } = filters

  const where: Prisma.ProductWhereInput = { isActive: true }

  if (category) {
    const categories = await prisma.category.findMany({
      select: { id: true, parentId: true, slug: true },
    })
    const ids = getDescendantCategoryIds(categories, category)
    where.categoryId = { in: ids ?? [] }
  }

  if (brand) where.brand = { slug: brand }
  if (featured) where.isFeatured = true
  if (inStock) where.stock = { gt: 0 }
  if (sale) where.comparePrice = { not: null }
  if (gender && gender !== 'all') where.gender = gender.toUpperCase() as Prisma.ProductWhereInput['gender']

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {}
    if (minPrice !== undefined) where.price.gte = minPrice
    if (maxPrice !== undefined) where.price.lte = maxPrice
  }

  if (search) {
    where.OR = buildProductSearchOr(search)
  }

  if (tag) {
    where.tags = { some: { tag: { contains: tag, mode: 'insensitive' } } }
  }

  if (storefrontBlock === 'featured') {
    where.isFeatured = true
  }

  if (storefrontBlock === 'promo') {
    where.comparePrice = { not: null }
  }

  if (storefrontBlock === 'selection') {
    where.tags = {
      some: {
        ...(tag ? { tag: { contains: tag, mode: 'insensitive' } } : { tag: HOME_SELECTION_TAG }),
      },
    }
    if (tag) {
      appendWhereAnd(where, { tags: { some: { tag: HOME_SELECTION_TAG } } })
    }
  }

  if (storefrontBlock === 'spotlight') {
    where.tags = {
      some: {
        ...(tag ? { tag: { contains: tag, mode: 'insensitive' } } : { tag: HOME_SPOTLIGHT_TAG }),
      },
    }
    if (tag) {
      appendWhereAnd(where, { tags: { some: { tag: HOME_SPOTLIGHT_TAG } } })
    }
  }

  if (storefrontBlock === 'topSelling') {
    const topSellingRows = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          status: { in: [...TOP_SELLER_ORDER_STATUSES] },
        },
        product: where,
      },
      _sum: { quantity: true },
      orderBy: {
        _sum: { quantity: 'desc' },
      },
    })

    const orderedProductIds = topSellingRows.map((row) => row.productId)
    const total = orderedProductIds.length
    const pageIds = orderedProductIds.slice((page - 1) * pageSize, page * pageSize)

    const products = pageIds.length === 0
      ? []
      : await prisma.product.findMany({
          where: { id: { in: pageIds } },
          include: {
            images: { orderBy: { position: 'asc' } },
            category: true,
            brand: true,
            variants: true,
            tags: true,
            specs: true,
          },
        })

    const productMap = new Map(products.map((product) => [product.id, product]))
    const sortedProducts = pageIds.flatMap((id) => {
      const product = productMap.get(id)
      return product ? [product] : []
    })

    logProductListingSource('postgres', filters, {
      total,
      page,
      pageSize,
      reason: 'catalogue_postgres_top_selling',
    })

    return {
      data: sortedProducts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      source: 'postgres' as const,
    }
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sortBy === 'price_asc'
      ? { price: 'asc' }
      : sortBy === 'price_desc'
        ? { price: 'desc' }
        : sortBy === 'featured'
          ? { isFeatured: 'desc' }
          : { createdAt: 'desc' }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        images: { orderBy: { position: 'asc' } },
        category: true,
        brand: true,
        variants: true,
        tags: true,
        specs: true,
      },
    }),
  ])

  logProductListingSource('postgres', filters, {
    total,
    page,
    pageSize,
    reason: 'catalogue_postgres_direct',
  })

  return {
    data: products,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    source: 'postgres' as const,
  }
}

const getProductListingCached = unstable_cache(
  async (filters: NormalizedProductListFilters) => {
    return runProductListingQuery(filters)
  },
  ['product-listing-v1'],
  { revalidate: 120, tags: ['products', 'categories', 'brands'] }
)

export async function getProductListing(filters: ProductListFilters) {
  const normalizedFilters = normalizeProductFilters(filters)

  // Free-text searches can create too many cache keys.
  if (normalizedFilters.search) {
    return runProductListingQuery(normalizedFilters)
  }

  return getProductListingCached(normalizedFilters)
}
