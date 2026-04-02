import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { removeProductFromTypesense, syncProductInTypesenseById } from '@/lib/typesense/products'
import { normalizeProductDescription, normalizeProductVariants } from '@/lib/product-format'

// GET /api/products/[slug]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const resolvedParams = await params
  const product = await prisma.product.findFirst({
    where: { slug: resolvedParams.slug, isActive: true },
    include: {
      images:   { orderBy: { position: 'asc' } },
      category: { include: { parent: true } },
      brand:    true,
      variants: true,
      specs:    true,
      tags:     true,
    },
  })

  if (!product) {
    return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
  }

  return NextResponse.json(product)
}

// PUT /api/products/[slug]  (admin only)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const resolvedParams = await params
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

  const product = await prisma.product.findUnique({ where: { slug: resolvedParams.slug } })
  if (!product) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })

  // Rebuild relations
  // Rebuild relations in a single nested update for better performance
  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      name: typeof name === 'string' && name.trim() ? name.trim() : product.name,
      description: description === undefined ? product.description : normalizeProductDescription(description),
      price: typeof price === 'number' ? price : Number(price ?? product.price),
      comparePrice: comparePrice === '' || comparePrice === null || comparePrice === undefined ? null : Number(comparePrice),
      sku:          typeof sku === 'string' && sku.trim() ? sku.trim() : null,
      stock:        stock ?? product.stock,
      categoryId:   categoryId ?? product.categoryId,
      brandId:      brandId || null,
      isFeatured:   isFeatured ?? product.isFeatured,
      isActive:     isActive   ?? product.isActive,
      videoUrl:     videoUrl || null,
      model3dUrl:   model3dUrl || null,
      minVipLevel:  minVipLevel ?? 'NONE',
      // Update relations by clearing and recreating in a single operation
      images: {
        deleteMany: {},
        create: Array.isArray(images)
          ? images
              .map((img: any, index: number) => ({
                url: typeof img?.url === 'string' ? img.url.trim() : '',
                alt: typeof img?.alt === 'string' && img.alt.trim() ? img.alt.trim() : product.name,
                isPrimary: Boolean(img?.isPrimary),
                position: typeof img?.position === 'number' ? img.position : index,
              }))
              .filter((img) => img.url.length > 0)
          : [],
      },
      variants: {
        deleteMany: {},
        create: normalizeProductVariants(Array.isArray(variants) ? variants : [], 'Variante'),
      },
      specs: {
        deleteMany: {},
        create: Array.isArray(specs)
          ? specs
              .map((spec: any) => ({
                label: typeof spec?.label === 'string' ? spec.label.trim() : '',
                value: typeof spec?.value === 'string' ? spec.value.trim() : '',
              }))
              .filter((spec) => spec.label.length > 0 && spec.value.length > 0)
          : [],
      },
      tags: {
        deleteMany: {},
        create: Array.isArray(tags)
          ? tags
              .map((tag: string | any) => (typeof tag === 'string' ? tag.trim() : typeof tag?.tag === 'string' ? tag.tag.trim() : ''))
              .filter(Boolean)
              .map((tag: string) => ({ tag }))
          : [],
      },
    },
    include: {
      images: true, variants: true, specs: true, tags: true,
      category: true, brand: true,
    },
  })

  try {
    await syncProductInTypesenseById(updated.id)
  } catch (error) {
    console.error('Typesense sync failed after product update', error)
  }

  return NextResponse.json(updated)
}

// DELETE /api/products/[slug]  (admin only)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const product = await prisma.product.findUnique({ where: { slug: resolvedParams.slug } })
  if (!product) return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })

  // Soft delete
  await prisma.product.update({
    where: { id: product.id },
    data:  { isActive: false },
  })

  try {
    await removeProductFromTypesense(product.id)
  } catch (error) {
    console.error('Typesense sync failed after product deletion', error)
  }

  return NextResponse.json({ success: true })
}
