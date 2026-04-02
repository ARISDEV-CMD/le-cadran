import { NextRequest, NextResponse } from 'next/server'

import { auth } from '@/lib/auth'
import {
  generateProductDescription,
  isProductDescriptionGenerationConfigured,
} from '@/lib/ai/product-description'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

function asOptionalString(value: unknown, maxLength = 6000) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, maxLength) : null
}

function asOptionalNumber(value: unknown) {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function asStringArray(value: unknown, limit: number, maxLength: number) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => asOptionalString(item, maxLength))
    .filter((item): item is string => Boolean(item))
    .slice(0, limit)
}

function asSpecs(value: unknown) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => ({
      label: asOptionalString((item as { label?: unknown })?.label, 80),
      value: asOptionalString((item as { value?: unknown })?.value, 200),
    }))
    .filter((item): item is { label: string; value: string } => Boolean(item.label && item.value))
    .slice(0, 10)
}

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

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const currentDescription = asOptionalString(body.currentDescription)
  const fallbackNameFromDescription = currentDescription
    ? currentDescription
        .split('\n')
        .map((line) => line.trim())
        .find(Boolean)
    : null

  const payload = {
    name: asOptionalString(body.name, 180) || fallbackNameFromDescription || 'Produit Le Cadran',
    categoryName: asOptionalString(body.categoryName, 120),
    brandName: asOptionalString(body.brandName, 120),
    price: asOptionalNumber(body.price),
    comparePrice: asOptionalNumber(body.comparePrice),
    currentDescription,
    tags: asStringArray(body.tags, 12, 60),
    imageUrls: asStringArray(body.imageUrls, 4, 2000),
    specs: asSpecs(body.specs),
  }

  try {
    const result = await generateProductDescription(payload)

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
