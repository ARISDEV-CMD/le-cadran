import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: {
          images:   { orderBy: { position: 'asc' } },
          category: true,
          brand:    true,
        },
      },
    },
  })

  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { productId } = await req.json().catch(() => ({}))
  if (typeof productId !== 'string' || !productId) {
    return NextResponse.json({ error: 'productId requis' }, { status: 400 })
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: session.user.id, productId } },
  })

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } })
    return NextResponse.json({ added: false })
  }

  await prisma.wishlistItem.create({
    data: { userId: session.user.id, productId },
  })

  return NextResponse.json({ added: true }, { status: 201 })
}

