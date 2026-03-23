import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ conversationId: string }> }) {
  const resolvedParams = await params
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const conversation = await prisma.supportConversation.findUnique({
    where: { id: resolvedParams.conversationId },
    include: {
      user: { select: { id: true, email: true, name: true, phone: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  })

  if (!conversation) return NextResponse.json({ error: 'Conversation introuvable' }, { status: 404 })
  return NextResponse.json({ conversation })
}

