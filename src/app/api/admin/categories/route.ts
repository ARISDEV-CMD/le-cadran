import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'

const categorySchema = z.object({
  name:        z.string().min(1),
  slug:        z.string().min(1).optional(),
  description: z.string().optional(),
  image:       z.string().url().nullable().optional(),
  order:       z.number().int().optional(),
  parentId:    z.string().nullable().optional(),
})

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

export async function GET() {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const categories = await prisma.category.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] })
  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = categorySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const data = parsed.data
  const slug = slugify(data.slug ?? data.name)

  try {
    const created = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description?.trim() || null,
        image: data.image?.trim() || null,
        order: data.order ?? 0,
        parentId: data.parentId || null,
      },
    })
    return NextResponse.json(created, { status: 201 })
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'Slug déjà utilisé' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Erreur création catégorie' }, { status: 500 })
  }
}
