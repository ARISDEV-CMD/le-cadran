import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

export async function GET() {
  const session = await auth()
  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const conversations = await prisma.supportConversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    take: 200,
    include: {
      user: { select: { id: true, email: true, name: true } },
      messages: {
        take: 1,
        orderBy: { createdAt: 'desc' },
        select: { body: true, sender: true, createdAt: true },
      },
    },
  })

  return NextResponse.json({ conversations })
}

