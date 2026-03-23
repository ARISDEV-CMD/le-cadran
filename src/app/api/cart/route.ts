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

// GET /api/cart
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ items: [], subtotal: 0, itemCount: 0, isAuthenticated: false })
  }

  const items = await prisma.cartItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'asc' },
    select: cartItemSelect,
  })

  const subtotal = items.reduce((sum, item) => {
    const price = item.variant?.price ?? item.product.price
    return sum + price * item.quantity
  }, 0)

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return NextResponse.json({ items, subtotal, itemCount, isAuthenticated: true })
}

// POST /api/cart
export async function POST(req: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { productId, variantId, quantity = 1 } = await req.json()

  if (!productId) {
    return NextResponse.json({ error: 'productId requis' }, { status: 400 })
  }
  if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
    return NextResponse.json({ error: 'Quantité invalide' }, { status: 400 })
  }
  const qty = Math.floor(Number(quantity))

  // Vérifier stock
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      isActive: true,
      stock: true,
      variants: { select: { id: true, stock: true } },
    },
  })
  if (!product || !product.isActive) {
    return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
  }

  const normalizedVariantId = typeof variantId === 'string' && variantId.length > 0 ? variantId : null
  const variant = normalizedVariantId
    ? product.variants.find(v => v.id === normalizedVariantId) ?? null
    : null
  if (normalizedVariantId && !variant) {
    return NextResponse.json({ error: 'Variante introuvable' }, { status: 404 })
  }

  const stock = variant ? variant.stock : product.stock

  // NOTE: Prisma ne permet pas `findUnique`/`upsert` sur un @@unique qui contient un champ nullable
  // avec `null` (variantId). On gère donc le cas "sans variante" avec `findFirst` + create/update.
  const existing = await prisma.cartItem.findFirst({
    where: {
      userId,
      productId,
      variantId: normalizedVariantId,
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true, quantity: true },
  })

  const newQty = (existing?.quantity ?? 0) + qty
  if (newQty > stock) {
    return NextResponse.json({ error: 'Stock insuffisant' }, { status: 400 })
  }

  const item = existing
    ? await prisma.cartItem.update({
        where: { id: existing.id },
        data:  { quantity: newQty },
        select: cartItemSelect,
      })
    : await prisma.cartItem.create({
        data: {
          userId,
          productId,
          variantId: normalizedVariantId,
          quantity:  qty,
        },
        select: cartItemSelect,
      })

  return NextResponse.json(item, { status: existing ? 200 : 201 })
}

// DELETE /api/cart  (vider tout le panier)
export async function DELETE() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  await prisma.cartItem.deleteMany({ where: { userId: session.user.id } })
  return NextResponse.json({ success: true })
}
