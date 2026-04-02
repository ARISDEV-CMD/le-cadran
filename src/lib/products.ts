import { Prisma } from '@prisma/client'
import { buildProductSearchOr } from '@/lib/product-search'
import { prisma } from '@/lib/prisma'
import { getDescendantCategoryIds } from '@/lib/category-tree'
import { searchProductIdsByTypesense } from '@/lib/typesense/products'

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
}

function logProductListingSource(
  source: 'typesense' | 'postgres',
  filters: ProductListFilters,
  details: { total: number; page: number; pageSize: number; reason?: string }
) {
  console.info('[product-listing]', {
    source,
    query: filters.search?.trim() || '',
    category: filters.category?.trim() || null,
    brand: filters.brand?.trim() || null,
    sortBy: filters.sortBy ?? 'newest',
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

export async function getProductListing(filters: ProductListFilters) {
  const page = toPositiveInt(filters.page, 1)
  const pageSize = toPositiveInt(filters.pageSize, 12)
  const category = filters.category?.trim()
  const brand = filters.brand?.trim()
  const search = filters.search?.trim()
  const minPrice = toNumberOrUndefined(filters.minPrice)
  const maxPrice = toNumberOrUndefined(filters.maxPrice)
  const inStock = toBoolean(filters.inStock)
  const featured = toBoolean(filters.featured)
  const tag = filters.tag?.trim()
  const sale = toBoolean(filters.sale)
  const sortBy = filters.sortBy ?? 'newest'
  const gender = filters.gender?.trim()

  const where: Prisma.ProductWhereInput = { isActive: true }
  let categorySlugs: string[] | undefined

  if (category) {
    const categories = await prisma.category.findMany({
      select: { id: true, parentId: true, slug: true },
    })
    const ids = getDescendantCategoryIds(categories, category)
    categorySlugs = categories.filter((item) => (ids ?? []).includes(item.id)).map((item) => item.slug)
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

  const typesenseResult = await searchProductIdsByTypesense({
    query: search,
    page,
    pageSize,
    categorySlugs,
    brandSlug: brand,
    minPrice,
    maxPrice,
    inStock,
    featured,
    sale,
    tag,
    sortBy,
    gender,
  })

  if (typesenseResult) {
    if (typesenseResult.total === 0 || typesenseResult.ids.length === 0) {
      logProductListingSource('typesense', filters, {
        total: typesenseResult.total,
        page,
        pageSize,
        reason: 'typesense_empty',
      })

      return {
        data: [],
        total: typesenseResult.total,
        page,
        pageSize,
        totalPages: Math.ceil(typesenseResult.total / pageSize),
        source: 'typesense' as const,
      }
    }

    const order = new Map(typesenseResult.ids.map((id, index) => [id, index]))
    const products = await prisma.product.findMany({
      where: {
        id: { in: typesenseResult.ids },
        isActive: true,
      },
      include: {
        images: { orderBy: { position: 'asc' } },
        category: true,
        brand: true,
        variants: true,
        tags: true,
        specs: true,
      },
    })

    logProductListingSource('typesense', filters, {
      total: typesenseResult.total,
      page,
      pageSize,
    })

    return {
      data: products.sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0)),
      total: typesenseResult.total,
      page,
      pageSize,
      totalPages: Math.ceil(typesenseResult.total / pageSize),
      source: 'typesense' as const,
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
    reason: 'typesense_unavailable_or_fallback',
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
