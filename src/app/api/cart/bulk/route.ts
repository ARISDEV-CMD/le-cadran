import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const { items } = await req.json()
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Aucun article à ajouter' }, { status: 400 })
    }

    const errors: string[] = []

    for (const data of items) {
       const { productId, variantId, quantity = 1 } = data
       
       if (!productId) continue
       if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) continue
       
       const qty = Math.floor(Number(quantity))
       const normalizedVariantId = typeof variantId === 'string' && variantId.length > 0 ? variantId : null
       
       const product = await prisma.product.findUnique({
         where: { id: productId },
         select: { isActive: true, stock: true, variants: { select: { id: true, stock: true } } }
       })
       
       if (!product || !product.isActive) {
          errors.push(`Produit ${productId} introuvable`)
          continue
       }
       
       const variant = normalizedVariantId ? product.variants.find(v => v.id === normalizedVariantId) : null
       if (normalizedVariantId && !variant) {
          errors.push(`Variante ${normalizedVariantId} introuvable`)
          continue
       }
       
       const stock = variant ? variant.stock : product.stock
       
       const existing = await prisma.cartItem.findFirst({
          where: { userId, productId, variantId: normalizedVariantId },
          orderBy: { createdAt: 'asc' },
          select: { id: true, quantity: true }
       })
       
       const newQty = (existing?.quantity ?? 0) + qty
       if (newQty > stock) {
          errors.push(`Stock insuffisant`)
          continue
       }
       
       if (existing) {
          await prisma.cartItem.update({
             where: { id: existing.id },
             data: { quantity: newQty }
          })
       } else {
          await prisma.cartItem.create({
             data: { userId, productId, variantId: normalizedVariantId, quantity: qty }
          })
       }
    }

    if (errors.length > 0 && errors.length === items.length) {
       return NextResponse.json({ error: 'Impossible d\'ajouter: ' + errors[0] }, { status: 400 })
    }

    return NextResponse.json({ success: true, errors: errors.length > 0 ? errors : undefined }, { status: 200 })
  } catch (error: any) {
    console.error('Unhandled Server Error inside /api/cart/bulk POST:', error)
    return NextResponse.json({ error: error?.message || 'Erreur système interne.' }, { status: 500 })
  }
}
