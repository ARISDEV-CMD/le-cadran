import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const createConversationSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  visitorName: z.string().trim().min(1).max(80).optional(),
  visitorEmail: z.string().trim().email().optional(),
  visitorPhone: z.string().trim().min(6).max(30).optional(),
})

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = createConversationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const session = await auth()
  const userId = session?.user?.id
  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }
  const visitorToken = nanoid(32)
  const now = new Date()

  try {
    const conversation = await prisma.supportConversation.create({
      data: {
        userId,
        visitorToken,
        visitorName: parsed.data.visitorName?.trim() || null,
        visitorEmail: parsed.data.visitorEmail?.trim() || null,
        visitorPhone: parsed.data.visitorPhone?.trim() || null,
        lastMessageAt: now,
        messages: {
          create: {
            sender: 'VISITOR',
            body: parsed.data.message.trim(),
            createdAt: now,
          },
        },
      },
      select: {
        id: true,
        visitorToken: true,
        status: true,
        createdAt: true,
        lastMessageAt: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, sender: true, body: true, createdAt: true },
        },
      },
    })

    try {
      const { sendNotificationToAdmins } = await import('@/lib/notifications')
      await sendNotificationToAdmins(
        'Nouveau message support',
        `Une nouvelle conversation support vient d’être ouverte.`,
        { conversationId: conversation.id },
        {
          type: 'SUPPORT',
          url: `/admin/support/${conversation.id}`,
        }
      )
    } catch (error) {
      console.error('Admin support creation notification error:', error)
    }

    return NextResponse.json({ conversation }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Erreur création conversation' }, { status: 500 })
  }
}
