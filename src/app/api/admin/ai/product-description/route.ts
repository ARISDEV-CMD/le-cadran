import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { auth } from '@/lib/auth'
import {
  generateProductDescription,
  isProductDescriptionGenerationConfigured,
} from '@/lib/ai/product-description'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

const payloadSchema = z.object({
  name: z.string().trim().min(2).max(180),
  categoryName: z.string().trim().max(120).optional().nullable(),
  brandName: z.string().trim().max(120).optional().nullable(),
  price: z.number().finite().nonnegative().optional().nullable(),
  comparePrice: z.number().finite().nonnegative().optional().nullable(),
  currentDescription: z.string().trim().max(6000).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(60)).max(12).optional().default([]),
  imageUrls: z.array(z.string().url().max(2000)).max(4).optional().default([]),
  specs: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(200),
      })
    )
    .max(10)
    .optional()
    .default([]),
})

export async function POST(req: NextRequest) {
  const session = await auth()

  if (!session?.user || !isAdmin((session.user as { role?: string }).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  if (!isProductDescriptionGenerationConfigured()) {
    return NextResponse.json(
      {
        error: "La génération IA n'est pas configurée. Ajoutez GEMINI_API_KEY ou GOOGLE_API_KEY.",
      },
      { status: 412 }
    )
  }

  const body = await req.json().catch(() => null)
  const parsed = payloadSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Informations insuffisantes pour générer une description.',
        details: parsed.error.flatten(),
      },
      { status: 400 }
    )
  }

  try {
    const result = await generateProductDescription(parsed.data)

    return NextResponse.json({
      ...result,
      message: 'Description générée avec succès.',
    })
  } catch (error) {
    console.error('[ADMIN_AI_PRODUCT_DESCRIPTION]', error)

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'La génération de description a échoué.',
      },
      { status: 500 }
    )
  }
}
