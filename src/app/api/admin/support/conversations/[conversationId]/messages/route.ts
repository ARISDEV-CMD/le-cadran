import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

const replySchema = z.object({
  body: z.string().trim().min(1).max(2000),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ conversationId: string }> }) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = replySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const existing = await prisma.supportConversation.findUnique({
    where: { id: resolvedParams.conversationId },
    select: { id: true },
  })
  if (!existing) return NextResponse.json({ error: 'Conversation introuvable' }, { status: 404 })

  const now = new Date()
  try {
    const message = await prisma.supportMessage.create({
      data: {
        conversationId: existing.id,
        sender: 'ADMIN',
        body: parsed.data.body.trim(),
        createdAt: now,
      },
      select: { id: true, sender: true, body: true, createdAt: true },
    })

    await prisma.supportConversation.update({
      where: { id: existing.id },
      data: { lastMessageAt: now },
    })

    // Envoyer notification au visiteur/client
    try {
      const { sendNotificationToVisitor, sendNotificationToUser } = await import('@/lib/notifications')
      
      const conv = await prisma.supportConversation.findUnique({
        where: { id: existing.id },
        select: { visitorToken: true, userId: true }
      })

      if (conv?.userId) {
        await sendNotificationToUser(
          conv.userId,
          'Réponse du support',
          parsed.data.body,
          { conversationId: existing.id },
          {
            type: 'SUPPORT',
            url: '/shop/profile',
          }
        )
      } else if (conv?.visitorToken) {
        await sendNotificationToVisitor(
          conv.visitorToken,
          'Réponse du support',
          parsed.data.body,
          { conversationId: existing.id },
          {
            type: 'SUPPORT',
            url: '/shop/profile',
          }
        )
      }
    } catch (error) {
      console.error('Visitor support notification error:', error)
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Erreur réponse' }, { status: 500 })
  }
}
