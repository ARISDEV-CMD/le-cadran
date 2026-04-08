import { NextResponse, unstable_after } from 'next/server'
import prisma from '@/lib/prisma'
import { z } from 'zod'
import { getCollection } from '@/lib/mongodb'
import { notifyN8n } from '@/lib/n8n'

const LeadSchema = z.object({
  phone: z.string().min(8, 'Numéro invalide').max(20, 'Numéro trop long'),
  name: z.string().optional(),
  source: z.string().default('PROMO_POPUP'),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { phone, name, source } = LeadSchema.parse(body)

    // On utilise upsert pour ne pas planter si le numéro existe déjà
    // S'il existe, on met juste à jour la date (updatedAt) en simulant un update vide
    const lead = await prisma.lead.upsert({
      where: { phone },
      update: { name: name || undefined },
      create: {
        phone,
        name,
        source,
      },
    })

    // Enregistrement MongoDB (on attend la fin pour éviter la coupure SSL sur Vercel)
    try {
      const col = await getCollection('leads_documents')
      await col.insertOne({
        phone,
        name,
        source,
        timestamp: new Date(),
        metadata: {
          userAgent: request.headers.get('user-agent'),
        }
      })
    } catch (err) {
      console.error('[MONGO_LEAD_SAVE_ERROR]', err)
    }

    // Notifier n8n pour les automatisations apres reponse, sans couper l appel trop tot
    unstable_after(async () => {
      await notifyN8n('nouveau-lead', { phone, name: name || '', source })
    })

    return NextResponse.json({ success: true, lead })
  } catch (error) {
    console.error('[LEADS_ERROR]', error)
    if (error instanceof z.ZodError) {
      return new NextResponse('Invalid data', { status: 400 })
    }
    return new NextResponse('Internal Error', { status: 500 })
  }
}
