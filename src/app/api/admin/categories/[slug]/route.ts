import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'

const categoryUpdateSchema = z.object({
  name:        z.string().min(1).optional(),
  slug:        z.string().min(1).optional(),
  description: z.string().optional(),
  image:       z.string().url().nullable().optional(),
  order:       z.number().int().optional(),
  parentId:    z.string().nullable().optional(),
})

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const category = await prisma.category.findUnique({
    where: { slug: resolvedParams.slug },
    include: { parent: true, _count: { select: { products: true, children: true } } },
  })

  if (!category) return NextResponse.json({ error: 'Catégorie introuvable' }, { status: 404 })
  return NextResponse.json(category)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = categoryUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const existing = await prisma.category.findUnique({ where: { slug: resolvedParams.slug } })
  if (!existing) return NextResponse.json({ error: 'Catégorie introuvable' }, { status: 404 })

  const data = parsed.data
  const nextSlug = data.slug ? slugify(data.slug) : data.name ? slugify(data.name) : undefined

  try {
    const updated = await prisma.category.update({
      where: { id: existing.id },
      data: {
        name: data.name?.trim() ?? undefined,
        slug: nextSlug ?? undefined,
        description: data.description === undefined ? undefined : data.description.trim() || null,
        image: data.image === undefined ? undefined : data.image?.trim() || null,
        order: data.order ?? undefined,
        parentId: data.parentId === undefined ? undefined : data.parentId || null,
      },
    })
    return NextResponse.json(updated)
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'Slug déjà utilisé' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Erreur mise à jour catégorie' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const category = await prisma.category.findUnique({
    where: { slug: resolvedParams.slug },
    include: { _count: { select: { products: true, children: true } } },
  })
  if (!category) return NextResponse.json({ error: 'Catégorie introuvable' }, { status: 404 })

  if (category._count.products > 0 || category._count.children > 0) {
    return NextResponse.json(
      { error: 'Impossible de supprimer: catégorie utilisée (produits ou sous-catégories).' },
      { status: 400 }
    )
  }

  await prisma.category.delete({ where: { id: category.id } })
  return NextResponse.json({ success: true })
}
