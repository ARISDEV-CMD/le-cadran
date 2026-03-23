import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import AdminSupportConversationClient from '@/components/support/AdminSupportConversationClient'

export const metadata = { title: 'Conversation' }

export default async function AdminSupportConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const resolved = await params
  const conversation = await prisma.supportConversation.findUnique({
    where: { id: resolved.conversationId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  })

  if (!conversation) notFound()

  return <AdminSupportConversationClient initialConversation={conversation} />
}
