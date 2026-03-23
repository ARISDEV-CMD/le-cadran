import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: 'main' },
      select: {
        shopName: true,
        whatsapp: true,
        freeShippingThreshold: true,
        shippingCost: true,
        currency: true,
      }
    })

    if (!settings) {
      return NextResponse.json({
        shopName: 'Le Cadran',
        whatsapp: null,
        freeShippingThreshold: 100000,
        shippingCost: 3000,
        currency: 'XAF',
      })
    }

    return NextResponse.json(settings)
  } catch (error) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
