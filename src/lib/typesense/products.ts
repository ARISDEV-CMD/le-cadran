import type { ImportResponse, SearchResponse } from 'typesense/lib/Typesense/Documents'

import { prisma } from '@/lib/prisma'
import { getPreferredProductImageUrl } from '@/lib/utils'
import { getTypesenseProductsCollectionName, isTypesenseConfigured } from '@/lib/typesense/config'
import { getTypesenseClient } from '@/lib/typesense/server'

export type TypesenseProductDocument = {
  id: string
  name: string
  slug: string
  description: string
  brand: string
  category: string
  categorySlug: string
  price: number
  comparePrice?: number
  image?: string
  inStock: boolean
  featured: boolean
  featuredScore: number
  createdAt: number
  tags: string[]
  material?: string
  gender: string
}

const PRODUCTS_BATCH_SIZE = 200

async function fetchProductsForTypesense(skip = 0, take = PRODUCTS_BATCH_SIZE) {
  return prisma.product.findMany({
    where: { isActive: true },
    include: {
      images: { orderBy: { position: 'asc' }, take: 4 },
      category: true,
      brand: true,
      tags: true,
    },
    orderBy: { createdAt: 'asc' },
    skip,
    take,
  })
}

type IndexedProduct = Awaited<ReturnType<typeof fetchProductsForTypesense>>[number]

function mapProductToTypesenseDocument(product: IndexedProduct): TypesenseProductDocument {
  const image = getPreferredProductImageUrl(product.images) ?? undefined

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand?.name ?? '',
    category: product.category.name,
    categorySlug: product.category.slug,
    price: product.price,
    ...(product.comparePrice !== null && product.comparePrice !== undefined ? { comparePrice: product.comparePrice } : {}),
    ...(image ? { image } : {}),
    inStock: product.stock > 0,
    featured: product.isFeatured,
    featuredScore: product.isFeatured ? 1 : 0,
    createdAt: Math.floor(product.createdAt.getTime() / 1000),
    tags: product.tags.map((tag) => tag.tag).filter(Boolean),
    ...(product.material ? { material: product.material } : {}),
    gender: product.gender,
  }
}

function getProductsCollection() {
  const client = getTypesenseClient()
  if (!client) {
    throw new Error('Typesense non configure. Ajoutez TYPESENSE_URL ou TYPESENSE_HOST/TYPESENSE_PORT/TYPESENSE_PROTOCOL et TYPESENSE_API_KEY.')
  }

  return client.collections<TypesenseProductDocument>(getTypesenseProductsCollectionName())
}

export async function ensureTypesenseProductsCollection() {
  const collection = getProductsCollection()
  const exists = await collection.exists()

  if (exists) return collection

  await getTypesenseClient()!.collections().create({
    name: getTypesenseProductsCollectionName(),
    default_sorting_field: 'createdAt',
    fields: [
      { name: 'id', type: 'string' },
      { name: 'name', type: 'string', sort: true, infix: true },
      { name: 'slug', type: 'string', infix: true },
      { name: 'description', type: 'string', optional: true },
      { name: 'brand', type: 'string', optional: true, facet: true, infix: true },
      { name: 'category', type: 'string', facet: true, infix: true },
      { name: 'categorySlug', type: 'string', optional: true },
      { name: 'price', type: 'float', sort: true },
      { name: 'comparePrice', type: 'float', optional: true, sort: true },
      { name: 'image', type: 'string', optional: true, index: false },
      { name: 'inStock', type: 'bool', facet: true },
      { name: 'featured', type: 'bool', facet: true },
      { name: 'featuredScore', type: 'int32', sort: true },
      { name: 'createdAt', type: 'int64', sort: true },
      { name: 'tags', type: 'string[]', optional: true, facet: true },
      { name: 'material', type: 'string', optional: true, facet: true },
      { name: 'gender', type: 'string', facet: true },
    ],
  })

  return collection
}

export async function rebuildTypesenseProductsIndex() {
  if (!isTypesenseConfigured()) {
    throw new Error('Typesense n est pas configure.')
  }

  const collection = getProductsCollection()

  if (await collection.exists()) {
    await collection.delete()
  }

  await ensureTypesenseProductsCollection()

  let indexed = 0
  let failed = 0
  let skip = 0

  while (true) {
    const products = await fetchProductsForTypesense(skip, PRODUCTS_BATCH_SIZE)
    if (products.length === 0) break

    const importResults: ImportResponse<TypesenseProductDocument>[] = await getProductsCollection()
      .documents()
      .import(products.map(mapProductToTypesenseDocument), { action: 'upsert' })

    indexed += importResults.filter((result) => result.success).length
    failed += importResults.filter((result) => !result.success).length
    skip += products.length
  }

  return {
    engine: 'typesense' as const,
    indexed,
    failed,
    collection: getTypesenseProductsCollectionName(),
  }
}

export async function syncProductInTypesenseById(productId: string) {
  if (!isTypesenseConfigured()) return { synced: false, reason: 'not_configured' as const }

  const collection = await ensureTypesenseProductsCollection()
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    include: {
      images: { orderBy: { position: 'asc' }, take: 4 },
      category: true,
      brand: true,
      tags: true,
    },
  })

  if (!product) {
    try {
      await collection.documents(productId).delete()
    } catch {
      return { synced: false, reason: 'missing' as const }
    }

    return { synced: true, reason: 'deleted' as const }
  }

  await collection.documents().upsert(mapProductToTypesenseDocument(product))
  return { synced: true, reason: 'upserted' as const }
}

export async function syncProductsInTypesenseByIds(productIds: string[]) {
  if (!isTypesenseConfigured()) return { synced: false, count: 0 }

  const uniqueIds = Array.from(new Set(productIds.map((id) => id.trim()).filter(Boolean)))
  if (uniqueIds.length === 0) return { synced: true, count: 0 }

  await Promise.all(uniqueIds.map((productId) => syncProductInTypesenseById(productId)))
  return { synced: true, count: uniqueIds.length }
}

export async function removeProductFromTypesense(productId: string) {
  if (!isTypesenseConfigured()) return { synced: false, reason: 'not_configured' as const }

  try {
    await ensureTypesenseProductsCollection()
    await getProductsCollection().documents(productId).delete()
  } catch {
    return { synced: false, reason: 'missing' as const }
  }

  return { synced: true, reason: 'deleted' as const }
}

export async function searchProductsByTypesense(query: string, limit = 8) {
  if (!isTypesenseConfigured()) {
    return null
  }

  const cleaned = query.replace(/\s+/g, ' ').trim()
  if (!cleaned) return null

  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(Math.floor(limit), 50)) : 8

  await ensureTypesenseProductsCollection()

  const result = (await getProductsCollection().documents().search({
    q: cleaned,
    query_by: ['name', 'brand', 'category', 'tags', 'material', 'description', 'slug'],
    query_by_weights: '6,5,4,3,2,1,5',
    prefix: [true, true, true, false, false, false, true],
    prioritize_exact_match: true,
    prioritize_token_position: true,
    typo_tokens_threshold: 1,
    per_page: safeLimit,
    include_fields: [
      'id',
      'name',
      'slug',
      'description',
      'brand',
      'category',
      'price',
      'comparePrice',
      'image',
      'inStock',
      'featured',
    ],
    sort_by: ['_text_match:desc', 'featuredScore:desc', 'createdAt:desc'],
  })) as SearchResponse<TypesenseProductDocument>

  return {
    total: result.found ?? 0,
    items: (result.hits ?? []).map((hit) => ({
      id: hit.document.id,
      name: hit.document.name,
      slug: hit.document.slug,
      description: hit.document.description,
      brand: hit.document.brand || null,
      category: hit.document.category,
      price: hit.document.price,
      comparePrice: hit.document.comparePrice ?? null,
      image: hit.document.image ?? null,
      inStock: hit.document.inStock,
      featured: hit.document.featured,
    })),
    source: 'typesense' as const,
  }
}
