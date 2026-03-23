import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

const settingsSchema = z.object({
  shopName: z.string().min(1),
  whatsapp: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  address: z.string().nullable().optional(),
  freeShippingThreshold: z.number().nonnegative().optional(),
  shippingCost: z.number().nonnegative().optional(),
  currency: z.string().min(1).optional(),
})

export async function GET() {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const settings = await prisma.siteSettings.findUnique({ where: { id: 'main' } })
  return NextResponse.json(settings)
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = settingsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const data = parsed.data

  const updated = await prisma.siteSettings.upsert({
    where: { id: 'main' },
    update: {
      shopName: data.shopName.trim(),
      whatsapp: data.whatsapp?.trim() || null,
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      freeShippingThreshold: data.freeShippingThreshold ?? undefined,
      shippingCost: data.shippingCost ?? undefined,
      currency: data.currency?.trim() || undefined,
    },
    create: {
      id: 'main',
      shopName: data.shopName.trim(),
      whatsapp: data.whatsapp?.trim() || null,
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      freeShippingThreshold: data.freeShippingThreshold ?? 100000,
      shippingCost: data.shippingCost ?? 3000,
      currency: data.currency?.trim() || 'XAF',
    },
  })

  return NextResponse.json(updated)
}

