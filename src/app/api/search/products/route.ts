import { NextRequest, NextResponse } from 'next/server'
import { buildProductSearchOr } from '@/lib/product-search'
import { prisma } from '@/lib/prisma'
import { searchProductsInTypesense } from '@/lib/typesense/products'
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

function mapTypesenseItem(document: {
  id: string
  name: string
  slug: string
  description?: string
  brand_name?: string
  category_name: string
  price: number
  compare_price?: number
  image?: string
  in_stock: boolean
  is_featured: boolean
}): SearchItem {
  return {
    id: document.id,
    name: document.name,
    slug: document.slug,
    description: document.description || '',
    brand: document.brand_name || null,
    category: document.category_name,
    price: document.price,
    comparePrice: document.compare_price || null,
    image: document.image || null,
    inStock: document.in_stock,
    featured: document.is_featured,
  }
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

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const query = (searchParams.get('q') || '').trim()
  const limit = Math.min(Number(searchParams.get('limit') || '8') || 8, 12)

  try {
    const result = await searchProductsInTypesense({ q: query, perPage: limit })
    const typesenseItems = (result.hits || []).map((hit) => mapTypesenseItem(hit.document))

    if (!query || typesenseItems.length >= limit) {
      return NextResponse.json({
        query,
        total: result.found || 0,
        items: typesenseItems,
        source: 'typesense',
      })
    }

    const fallback = await searchProductsFallback(query, limit)
    const merged = new Map<string, SearchItem>()

    for (const item of typesenseItems) merged.set(item.id, item)
    for (const item of fallback.items) {
      if (!merged.has(item.id)) merged.set(item.id, item)
    }

    return NextResponse.json({
      query,
      total: Math.max(result.found || 0, fallback.total, merged.size),
      items: Array.from(merged.values()).slice(0, limit),
      source: typesenseItems.length > 0 ? 'hybrid' : fallback.source,
    })
  } catch {
    const fallback = await searchProductsFallback(query, limit)
    return NextResponse.json({
      query,
      total: fallback.total,
      items: fallback.items,
      source: fallback.source,
    })
  }
}
