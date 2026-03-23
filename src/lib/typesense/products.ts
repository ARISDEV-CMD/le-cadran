import 'server-only'

import { prisma } from '@/lib/prisma'
import { getPreferredProductImageUrl } from '@/lib/utils'
import {
  getTypesenseCollectionName,
  isTypesenseConfigured,
  typesenseFetch,
  typesenseJson,
} from '@/lib/typesense/server'

type CategoryTreeRow = {
  id: string
  parentId: string | null
  slug: string
  name: string
}

type ProductIndexSource = Awaited<ReturnType<typeof fetchProductForIndex>>

export type ProductSearchDocument = {
  id: string
  name: string
  slug: string
  description: string
  brand_name?: string
  brand_slug?: string
  category_name: string
  category_slug: string
  category_path_slugs: string[]
  tags?: string[]
  material?: string
  gender: string
  price: number
  compare_price?: number
  stock: number
  in_stock: boolean
  is_featured: boolean
  is_active: boolean
  image?: string
  created_at_ts: number
}

const PRODUCT_COLLECTION_SCHEMA = {
  name: getTypesenseCollectionName('products'),
  fields: [
    { name: 'id', type: 'string' },
    { name: 'name', type: 'string' },
    { name: 'slug', type: 'string' },
    { name: 'description', type: 'string' },
    { name: 'brand_name', type: 'string', optional: true, facet: true },
    { name: 'brand_slug', type: 'string', optional: true, facet: true },
    { name: 'category_name', type: 'string', facet: true },
    { name: 'category_slug', type: 'string', facet: true },
    { name: 'category_path_slugs', type: 'string[]', facet: true },
    { name: 'tags', type: 'string[]', optional: true, facet: true },
    { name: 'material', type: 'string', optional: true, facet: true },
    { name: 'gender', type: 'string', facet: true },
    { name: 'price', type: 'float', facet: true },
    { name: 'compare_price', type: 'float', optional: true },
    { name: 'stock', type: 'int32' },
    { name: 'in_stock', type: 'bool', facet: true },
    { name: 'is_featured', type: 'bool', facet: true },
    { name: 'is_active', type: 'bool', facet: true },
    { name: 'image', type: 'string', optional: true },
    { name: 'created_at_ts', type: 'int64' },
  ],
  default_sorting_field: 'created_at_ts',
}

function getCategoryPathSlugs(categoryId: string, categoriesById: Map<string, CategoryTreeRow>) {
  const seen = new Set<string>()
  const path: string[] = []
  let currentId: string | null = categoryId

  while (currentId) {
    if (seen.has(currentId)) break
    seen.add(currentId)
    const category = categoriesById.get(currentId)
    if (!category) break
    path.unshift(category.slug)
    currentId = category.parentId
  }

  return path
}

function normalizeDocument(product: NonNullable<ProductIndexSource>, categoriesById: Map<string, CategoryTreeRow>): ProductSearchDocument {
  const pathSlugs = getCategoryPathSlugs(product.categoryId, categoriesById)
  const primaryImage = getPreferredProductImageUrl(product.images)
  const tags = product.tags.map((tag) => tag.tag).filter(Boolean)

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand_name: product.brand?.name || undefined,
    brand_slug: product.brand?.slug || undefined,
    category_name: product.category.name,
    category_slug: product.category.slug,
    category_path_slugs: pathSlugs.length > 0 ? pathSlugs : [product.category.slug],
    tags: tags.length > 0 ? tags : undefined,
    material: product.material || undefined,
    gender: product.gender,
    price: product.price,
    compare_price: product.comparePrice || undefined,
    stock: product.stock,
    in_stock: product.stock > 0,
    is_featured: product.isFeatured,
    is_active: product.isActive,
    image: primaryImage || undefined,
    created_at_ts: Math.floor(product.createdAt.getTime() / 1000),
  }
}

async function fetchCategoriesMap() {
  const categories = await prisma.category.findMany({
    select: { id: true, parentId: true, slug: true, name: true },
  })

  return new Map(categories.map((category) => [category.id, category]))
}

async function fetchProductForIndex(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { position: 'asc' } },
      tags: true,
    },
  })
}

export async function ensureProductsCollection() {
  if (!isTypesenseConfigured()) return false

  const collectionName = getTypesenseCollectionName('products')
  const response = await typesenseFetch(`/collections/${collectionName}`)

  if (response.ok) return true
  if (response.status !== 404) {
    const body = await response.text().catch(() => '')
    throw new Error(`Typesense collection check failed: ${body || response.statusText}`)
  }

  await typesenseJson('/collections', {
    method: 'POST',
    body: JSON.stringify(PRODUCT_COLLECTION_SCHEMA),
  })

  return true
}

export async function upsertProductInTypesense(productId: string) {
  if (!isTypesenseConfigured()) return false

  await ensureProductsCollection()

  const product = await fetchProductForIndex(productId)

  if (!product || !product.isActive) {
    await deleteProductFromTypesense(productId)
    return false
  }

  const categoriesById = await fetchCategoriesMap()
  const document = normalizeDocument(product, categoriesById)
  const collectionName = getTypesenseCollectionName('products')

  await typesenseJson(`/collections/${collectionName}/documents?action=upsert`, {
    method: 'POST',
    body: JSON.stringify(document),
  })

  return true
}

export async function deleteProductFromTypesense(productId: string) {
  if (!isTypesenseConfigured()) return false

  await ensureProductsCollection()

  const collectionName = getTypesenseCollectionName('products')
  const response = await typesenseFetch(`/collections/${collectionName}/documents/${productId}`, {
    method: 'DELETE',
  })

  if (response.ok || response.status === 404) return true

  const body = await response.text().catch(() => '')
  throw new Error(`Typesense document delete failed: ${body || response.statusText}`)
}

export async function reindexAllProductsInTypesense() {
  if (!isTypesenseConfigured()) return { indexed: 0, skipped: true as const }

  await ensureProductsCollection()

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: true,
        brand: true,
        images: { orderBy: { position: 'asc' } },
        tags: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({
      select: { id: true, parentId: true, slug: true, name: true },
    }),
  ])

  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const documents = products.map((product) => normalizeDocument(product, categoriesById))
  const collectionName = getTypesenseCollectionName('products')

  if (documents.length === 0) {
    return { indexed: 0, skipped: false as const }
  }

  const payload = documents.map((document) => JSON.stringify(document)).join('\n')
  const response = await typesenseFetch(`/collections/${collectionName}/documents/import?action=upsert`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: payload,
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Typesense import failed: ${body || response.statusText}`)
  }

  return { indexed: documents.length, skipped: false as const }
}

type TypesenseSearchOptions = {
  q: string
  perPage?: number
  category?: string | null
  brand?: string | null
}

export async function searchProductsInTypesense({
  q,
  perPage = 8,
  category,
  brand,
}: TypesenseSearchOptions) {
  if (!isTypesenseConfigured()) {
    throw new Error('Typesense is not configured')
  }

  await ensureProductsCollection()

  const collectionName = getTypesenseCollectionName('products')
  const searchParams = new URLSearchParams()
  const normalizedQuery = q.trim() || '*'
  const filters = ['is_active:=true']

  if (category) {
    filters.push(`category_path_slugs:=${category}`)
  }
  if (brand) {
    filters.push(`brand_slug:=${brand}`)
  }

  searchParams.set('q', normalizedQuery)
  searchParams.set('query_by', 'name,brand_name,category_name,tags,description,material')
  searchParams.set('query_by_weights', '12,9,7,8,3,4')
  searchParams.set('prefix', 'true,true,true,true,false,true')
  searchParams.set('filter_by', filters.join(' && '))
  searchParams.set('per_page', String(perPage))
  searchParams.set('include_fields', 'id,name,slug,brand_name,category_name,price,compare_price,image,in_stock,is_featured')

  if (normalizedQuery === '*') {
    searchParams.set('sort_by', 'is_featured:desc,created_at_ts:desc')
  } else {
    searchParams.set('sort_by', '_text_match:desc,is_featured:desc,created_at_ts:desc')
  }

  return typesenseJson<{
    found: number
    hits?: Array<{ document: ProductSearchDocument }>
  }>(`/collections/${collectionName}/documents/search?${searchParams.toString()}`)
}
