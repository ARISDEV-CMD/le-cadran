import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
      name, description, price,
      comparePrice: comparePrice || null,
      sku:          sku || null,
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
        create: (images || []).map((img: any) => ({ url: img.url, alt: img.alt, isPrimary: img.isPrimary, position: img.position }))
      },
      variants: {
        deleteMany: {},
        create: (variants || []).map((v: any) => ({ name: v.name, value: v.value, price: v.price ? Number(v.price) : null, stock: Number(v.stock) }))
      },
      specs: {
        deleteMany: {},
        create: (specs || []).map((s: any) => ({ label: s.label, value: s.value }))
      },
      tags: {
        deleteMany: {},
        create: (tags || []).map((t: string | any) => ({ tag: typeof t === 'string' ? t : t.tag }))
      },
    },
    include: {
      images: true, variants: true, specs: true, tags: true,
      category: true, brand: true,
    },
  })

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

  return NextResponse.json({ success: true })
}
