import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'
import { getDescendantCategoryIds } from '@/lib/category-tree'
import { Prisma } from '@prisma/client'

// GET /api/products
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  const page     = Number(searchParams.get('page')     ?? 1)
  const pageSize = Number(searchParams.get('pageSize') ?? 12)
  const category = searchParams.get('category')
  const brand    = searchParams.get('brand')
  const search   = searchParams.get('search')
  const minPrice = searchParams.get('minPrice')
  const maxPrice = searchParams.get('maxPrice')
  const inStock  = searchParams.get('inStock')
  const featured = searchParams.get('featured')
  const tag      = searchParams.get('tag')
  const sale     = searchParams.get('sale')
  const sortBy   = searchParams.get('sortBy') ?? 'newest'

  const where: Prisma.ProductWhereInput = { isActive: true }

  if (category) {
    const categories = await prisma.category.findMany({ select: { id: true, parentId: true, slug: true } })
    const ids = getDescendantCategoryIds(categories, category)
    where.categoryId = { in: ids ?? [] }
  }
  if (brand)    where.brand    = { slug: brand }
  if (featured === 'true') where.isFeatured = true
  if (inStock  === 'true') where.stock      = { gt: 0 }
  if (sale     === 'true') where.comparePrice = { not: null }
  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) where.price.gte = Number(minPrice)
    if (maxPrice) where.price.lte = Number(maxPrice)
  }
  if (search) {
    where.OR = [
      { name:        { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { brand: { name: { contains: search, mode: 'insensitive' } } },
    ]
  }
  if (tag) {
    where.tags = { some: { tag: { contains: tag, mode: 'insensitive' } } }
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sortBy === 'price_asc'  ? { price: 'asc' }      :
    sortBy === 'price_desc' ? { price: 'desc' }     :
    sortBy === 'featured'   ? { isFeatured: 'desc' } :
    { createdAt: 'desc' }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip:    (page - 1) * pageSize,
      take:    pageSize,
      include: {
        images:   { orderBy: { position: 'asc' } },
        category: true,
        brand:    true,
        variants: true,
        tags:     true,
        specs:    true,
      },
    }),
  ])

  return NextResponse.json({
    data:       products,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  })
}

// POST /api/products  (admin only)
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json()
  const {
    name, description, price, comparePrice, sku, stock,
    categoryId, brandId, isFeatured, isActive,
    images, variants, specs, tags,
    videoUrl, model3dUrl, minVipLevel
  } = body

  if (!name || !description || !price || !categoryId) {
    return NextResponse.json({ error: 'Champs requis manquants' }, { status: 400 })
  }

  let slug = slugify(name)
  const existing = await prisma.product.findUnique({ where: { slug } })
  if (existing) slug = `${slug}-${Date.now()}`

  const product = await prisma.product.create({
    data: {
      name, slug, description, price,
      comparePrice: comparePrice || null,
      sku:          sku || null,
      stock:        stock ?? 0,
      categoryId,
      brandId:      brandId || null,
      isFeatured:   isFeatured ?? false,
      isActive:     isActive ?? true,
      videoUrl:     videoUrl || null,
      model3dUrl:   model3dUrl || null,
      minVipLevel:  minVipLevel ?? 'NONE',
      images:    { create: images    ?? [] },
      variants:  { create: variants  ?? [] },
      specs:     { create: specs     ?? [] },
      tags:      { create: (tags ?? []).map((t: string) => ({ tag: t })) },
    },
    include: {
      images: true, variants: true, specs: true, tags: true,
      category: true, brand: true,
    },
  })

  return NextResponse.json(product, { status: 201 })
}
