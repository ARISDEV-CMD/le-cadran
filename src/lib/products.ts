import { Prisma } from '@prisma/client'
import { unstable_cache } from 'next/cache'
import { buildProductSearchOr } from '@/lib/product-search'
import { prisma } from '@/lib/prisma'
import { getDescendantCategoryIds } from '@/lib/category-tree'
import {
  HOME_FEATURED_TAG,
  HOME_PROMO_TAG,
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  HOME_TOP_SELLING_TAG,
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

function applyStorefrontTagFilter(
  where: Prisma.ProductWhereInput,
  sectionTag: string,
  hasUserTagFilter: boolean
) {
  if (hasUserTagFilter) {
    appendWhereAnd(where, { tags: { some: { tag: sectionTag } } })
    return
  }

  where.tags = { some: { tag: sectionTag } }
}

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
    applyStorefrontTagFilter(where, HOME_FEATURED_TAG, Boolean(tag))
  }

  if (storefrontBlock === 'promo') {
    where.comparePrice = { not: null }
    applyStorefrontTagFilter(where, HOME_PROMO_TAG, Boolean(tag))
  }

  if (storefrontBlock === 'selection') {
    applyStorefrontTagFilter(where, HOME_SELECTION_TAG, Boolean(tag))
  }

  if (storefrontBlock === 'spotlight') {
    applyStorefrontTagFilter(where, HOME_SPOTLIGHT_TAG, Boolean(tag))
  }

  if (storefrontBlock === 'topSelling') {
    applyStorefrontTagFilter(where, HOME_TOP_SELLING_TAG, Boolean(tag))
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
  ['product-listing-v2'],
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
