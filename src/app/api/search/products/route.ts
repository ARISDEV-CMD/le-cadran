import { NextRequest, NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { buildProductSearchOr, searchProductsByPostgres } from '@/lib/product-search'
import { prisma } from '@/lib/prisma'
import { searchProductsByTypesense } from '@/lib/typesense/products'
import { getPreferredProductImageUrl } from '@/lib/utils'

type SearchItem = {
  id: string
  name: string
  slug: string
  description: string
  brand: string | null
  category: string
  price: number
  comparePrice: number | null
  image: string | null
  inStock: boolean
  featured: boolean
}

function logSearchEngine(
  source: 'typesense' | 'postgres' | 'prisma',
  query: string,
  details: { total: number; limit: number; reason?: string }
) {
  if (process.env.NODE_ENV === 'production') return

  console.info('[search-api]', {
    source,
    query,
    total: details.total,
    limit: details.limit,
    reason: details.reason ?? null,
  })
}

function mapProductToSearchItem(product: {
  id: string
  name: string
  slug: string
  description: string
  price: number
  comparePrice: number | null
  stock: number
  isFeatured: boolean
  images: Array<{ url: string; isPrimary?: boolean; position?: number }>
  category: { name: string }
  brand: { name: string } | null
}): SearchItem {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand?.name || null,
    category: product.category.name,
    price: product.price,
    comparePrice: product.comparePrice,
    image: getPreferredProductImageUrl(product.images) || null,
    inStock: product.stock > 0,
    featured: product.isFeatured,
  }
}

function jsonWithCache(body: Record<string, unknown>, cacheSeconds: number) {
  return NextResponse.json(body, {
    headers: {
      'Cache-Control': `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}`,
    },
  })
}

async function searchProductsFallback(query: string, limit: number) {
  if (!query) {
    const featured = await prisma.product.findMany({
      where: { isActive: true },
      include: {
        images: { orderBy: { position: 'asc' }, take: 4 },
        category: true,
        brand: true,
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    })

    return {
      total: featured.length,
      items: featured.map(mapProductToSearchItem),
      source: 'prisma' as const,
    }
  }

  const where = {
    isActive: true,
    OR: buildProductSearchOr(query),
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { position: 'asc' }, take: 4 },
        category: true,
        brand: true,
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    }),
    prisma.product.count({ where }),
  ])

  return {
    total,
    items: products.map(mapProductToSearchItem),
    source: 'prisma' as const,
  }
}

const getFeaturedFallback = unstable_cache(
  async (limit: number) => searchProductsFallback('', limit),
  ['search-products-featured-fallback'],
  { revalidate: 300, tags: ['products'] }
)

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const query = (searchParams.get('q') || '').trim()
  const limit = Math.min(Number(searchParams.get('limit') || '8') || 8, 12)

  try {
    if (query.length > 0 && query.length < 2) {
      return jsonWithCache(
        {
          query,
          total: 0,
          items: [],
          source: 'postgres',
        },
        30
      )
    }

    if (!query) {
      const fallback = await getFeaturedFallback(limit)
      logSearchEngine('postgres', query, {
        total: fallback.total,
        limit,
        reason: 'empty_query_featured_fallback',
      })
      return jsonWithCache(
        {
          query,
          total: fallback.total,
          items: fallback.items,
          source: 'postgres',
        },
        120
      )
    }

    const typesenseResult = await searchProductsByTypesense(query, limit)
    if (typesenseResult && typesenseResult.total > 0) {
      logSearchEngine('typesense', query, {
        total: typesenseResult.total,
        limit,
      })
      return jsonWithCache(
        {
          query,
          total: typesenseResult.total,
          items: typesenseResult.items,
          source: typesenseResult.source,
        },
        45
      )
    }

    const result = await searchProductsByPostgres(query, limit)

    if (result.ids.length > 0) {
      const products = await prisma.product.findMany({
        where: {
          id: { in: result.ids },
          isActive: true,
        },
        include: {
          images: { orderBy: { position: 'asc' }, take: 4 },
          category: true,
          brand: true,
        },
      })

      const order = new Map(result.ids.map((id, index) => [id, index]))
      const items = products
        .sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0))
        .map(mapProductToSearchItem)

      logSearchEngine('postgres', query, {
        total: result.total,
        limit,
        reason: typesenseResult ? 'typesense_empty_then_postgres' : 'typesense_unavailable_then_postgres',
      })

      return jsonWithCache(
        {
          query,
          total: result.total,
          items,
          source: 'postgres',
        },
        45
      )
    }

    const fallback = await searchProductsFallback(query, limit)
    logSearchEngine(fallback.source, query, {
      total: fallback.total,
      limit,
      reason: 'postgres_fallback_after_no_match',
    })
    return jsonWithCache(
      {
        query,
        total: fallback.total,
        items: fallback.items,
        source: fallback.source,
      },
      30
    )
  } catch {
    const fallback = await searchProductsFallback(query, limit)
    logSearchEngine(fallback.source, query, {
      total: fallback.total,
      limit,
      reason: 'exception_fallback',
    })
    return jsonWithCache(
      {
        query,
        total: fallback.total,
        items: fallback.items,
        source: fallback.source,
      },
      30
    )
  }
}
