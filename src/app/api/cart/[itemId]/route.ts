import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const cartItemSelect = {
  id: true,
  userId: true,
  productId: true,
  variantId: true,
  quantity: true,
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      stock: true,
      brand: { select: { name: true, slug: true } },
      images: {
        orderBy: [{ isPrimary: 'desc' as const }, { position: 'asc' as const }],
        take: 1,
        select: { url: true, isPrimary: true, position: true },
      },
    },
  },
  variant: {
    select: { id: true, name: true, value: true, price: true, stock: true },
  },
}

// PATCH /api/cart/[itemId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const qtyRaw = body?.quantity
  const qtyNum = Math.floor(Number(qtyRaw))
  if (!Number.isFinite(qtyNum) || qtyNum < 1) {
    return NextResponse.json({ error: 'Quantité invalide' }, { status: 400 })
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: resolvedParams.itemId, userId: session.user.id },
    select: {
      id: true,
      product: { select: { stock: true } },
      variant: { select: { stock: true } },
    },
  })
  if (!item) return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })

  const stock = item.variant?.stock ?? item.product.stock
  if (qtyNum > stock) {
    return NextResponse.json({ error: 'Stock insuffisant' }, { status: 400 })
  }

  const updated = await prisma.cartItem.update({
    where: { id: resolvedParams.itemId },
    data:  { quantity: qtyNum },
    select: cartItemSelect,
  })

  return NextResponse.json(updated)
}

// DELETE /api/cart/[itemId]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  await prisma.cartItem.deleteMany({
    where: { id: resolvedParams.itemId, userId: session.user.id },
  })

  return NextResponse.json({ success: true })
}
