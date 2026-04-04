import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const sendMessageSchema = z.object({
  token: z.string().min(10).max(128),
  message: z.string().trim().min(1).max(2000),
})

function isTokenValid(expected: string, received: string | null) {
  if (!received) return false
  return expected === received
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ conversationId: string }> }) {
  const resolvedParams = await params
  const { searchParams } = new URL(req.url)
  const token = searchParams.get('token')

  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const conversation = await prisma.supportConversation.findUnique({
    where: { id: resolvedParams.conversationId },
    select: {
      id: true,
      userId: true,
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

  if (!conversation) return NextResponse.json({ error: 'Conversation introuvable' }, { status: 404 })
  if (!isTokenValid(conversation.visitorToken, token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const { visitorToken: _visitorToken, ...safeConversation } = conversation
  return NextResponse.json({ conversation: safeConversation })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ conversationId: string }> }) {
  const resolvedParams = await params
  const body = await req.json().catch(() => null)
  const parsed = sendMessageSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const existing = await prisma.supportConversation.findUnique({
    where: { id: resolvedParams.conversationId },
    select: { id: true, visitorToken: true, userId: true, status: true },
  })
  if (!existing) return NextResponse.json({ error: 'Conversation introuvable' }, { status: 404 })

  if (!isTokenValid(existing.visitorToken, parsed.data.token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const now = new Date()

  try {
    const message = await prisma.supportMessage.create({
      data: {
        conversationId: existing.id,
        sender: 'VISITOR',
        body: parsed.data.message.trim(),
        createdAt: now,
      },
      select: { id: true, sender: true, body: true, createdAt: true },
    })

    await prisma.supportConversation.update({
      where: { id: existing.id },
      data: {
        lastMessageAt: now,
        status: existing.status === 'CLOSED' ? 'OPEN' : undefined,
        userId: !existing.userId ? userId : undefined,
      },
    })

    // Envoyer notification aux admins (non-bloquant)
    try {
      const { sendNotificationToAdmins } = await import('@/lib/notifications')
      void sendNotificationToAdmins(
        'Nouveau message support',
        `Un visiteur a écrit : "${message.body.substring(0, 50)}..."`,
        { conversationId: existing.id },
        {
          type: 'SUPPORT',
          url: `/admin/support/${existing.id}`,
        }
      )
    } catch (error) {
      console.error('Admin support notification error:', error)
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Erreur envoi message' }, { status: 500 })
  }
}
