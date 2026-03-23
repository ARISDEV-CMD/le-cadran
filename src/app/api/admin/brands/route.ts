import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'

export async function GET() {
  const session = await auth()
  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const brands = await prisma.brand.findMany({ orderBy: { name: 'asc' } })
  return NextResponse.json(brands)
}

const brandSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).optional(),
  logo: z.string().nullable().optional(),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = brandSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const data = parsed.data
  const slug = slugify(data.slug ?? data.name)

  try {
    const created = await prisma.brand.create({
      data: {
        name: data.name.trim(),
        slug,
        logo: data.logo?.trim() || null,
      },
      select: { id: true, name: true, slug: true, logo: true },
    })
    return NextResponse.json(created, { status: 201 })
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'Marque déjà existante' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Erreur création marque' }, { status: 500 })
  }
}
