'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { cn } from '@/lib/utils'
import AdminSupportReplyForm from '@/components/support/AdminSupportReplyForm'
import { subscribeToSupportUpdates } from '@/lib/live-updates'

type SupportMessage = {
  id: string
  sender: 'VISITOR' | 'ADMIN'
  body: string
  createdAt: string | Date
  sending?: boolean
}

type SupportConversation = {
  id: string
  status: 'OPEN' | 'CLOSED'
  lastMessageAt: string | Date
  messages: SupportMessage[]
  user?: {
    id: string
    name: string | null
    email: string | null
    phone: string | null
  } | null
  visitorEmail?: string | null
  visitorName?: string | null
  visitorPhone?: string | null
}

type Props = {
  initialConversation: SupportConversation
}

export default function AdminSupportConversationClient({ initialConversation }: Props) {
  const [conversation, setConversation] = useState(initialConversation)
  const [loading, setLoading] = useState(false)
  const pollRef = useRef<number | null>(null)
  const messagesRef = useRef<HTMLDivElement | null>(null)

  const customerLabel = useMemo(
    () =>
      conversation.user?.email ??
      conversation.visitorEmail ??
      conversation.visitorName ??
      'Anonyme',
    [conversation]
  )

  const secondary = useMemo(
    () => conversation.user?.name ?? conversation.visitorPhone ?? conversation.user?.phone ?? '',
    [conversation]
  )

  const scrollToBottom = useCallback(() => {
    const element = messagesRef.current
    if (!element) return
    element.scrollTop = element.scrollHeight
  }, [])

  const refreshConversation = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return

    try {
      const res = await fetch(`/api/admin/support/conversations/${conversation.id}`, {
        cache: 'no-store',
      })

      if (!res.ok) return

      const data = await res.json().catch(() => null)
      const nextConversation = data?.conversation as SupportConversation | undefined
      if (!nextConversation) return

      setConversation((current) => {
        const hasNewMessages = nextConversation.messages.length > current.messages.length
        if (hasNewMessages) {
          window.setTimeout(scrollToBottom, 50)
        }
        return nextConversation
      })
    } catch (error) {
      console.error('[ADMIN_SUPPORT_REFRESH]', error)
    }
  }, [conversation.id, scrollToBottom])

  useEffect(() => {
    setConversation(initialConversation)
  }, [initialConversation])

  useEffect(() => {
    scrollToBottom()
  }, [scrollToBottom, conversation.messages.length])

  useEffect(() => {
    void refreshConversation()

    const unsubscribe = subscribeToSupportUpdates((payload) => {
      if (payload.conversationId !== conversation.id) return
      void refreshConversation()
    })

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshConversation()
      }
    }

    pollRef.current = window.setInterval(() => {
      void refreshConversation()
    }, 3000)

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (pollRef.current) {
        window.clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [conversation.id, refreshConversation])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <Link href="/admin/support" className="text-xs tracking-widest uppercase text-silver-500 hover:text-gold-400 transition-colors font-sans">
            ← Retour support
          </Link>
          <h1 className="mt-2 text-2xl font-display text-white truncate">Conversation</h1>
          <p className="mt-1 text-sm text-silver-400 font-body">
            {customerLabel}{secondary ? ` • ${secondary}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loading ? (
            <>
              <Loading01MotionIcon active className="h-3.5 w-3.5 text-gold-400" size={14} />
            <span className="text-[10px] tracking-widest uppercase text-gold-400 font-sans">Synchro…</span>
            </>
          ) : null}
          <span className={cn('badge', conversation.status === 'OPEN' ? 'badge-green' : 'badge-silver')}>
            {conversation.status === 'OPEN' ? 'Ouverte' : 'Fermée'}
          </span>
          <span className="text-[10px] tracking-widest uppercase text-silver-500 font-sans">
            Maj {new Date(conversation.lastMessageAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      <div className="border border-dark-200 bg-dark-600">
        <div className="border-b border-dark-200 px-4 py-3 flex items-center justify-between">
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 font-body">Messages</p>
          <p className="text-[10px] tracking-widest uppercase text-silver-500 font-sans">
            {conversation.messages.length} message{conversation.messages.length > 1 ? 's' : ''}
          </p>
        </div>

        <div ref={messagesRef} className="p-4 space-y-3 max-h-[60vh] overflow-y-auto bg-dark-700">
          {conversation.messages.length === 0 && (
            <p className="text-sm text-silver-500 font-body">Aucun message.</p>
          )}

          {conversation.messages.map((message) => {
            const isAdmin = message.sender === 'ADMIN'
            return (
              <div key={message.id} className={cn('flex', isAdmin ? 'justify-start' : 'justify-end')}>
                <div
                  className={cn(
                    'max-w-[85%] border px-3 py-2',
                    isAdmin
                      ? 'border-dark-200 bg-dark-600 text-silver-200'
                      : 'border-gold-500/20 bg-gold-500/10 text-white'
                  )}
                >
                  <p className="text-sm font-body whitespace-pre-wrap leading-relaxed">{message.body}</p>
                  <p className={cn('mt-1 text-[10px] tracking-widest uppercase font-sans', isAdmin ? 'text-silver-500' : 'text-gold-300/80')}>
                    {isAdmin ? 'Admin' : 'Client'} •{' '}
                    {message.sending ? (
                      <span className="animate-pulse">Envoi…</span>
                    ) : (
                      new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                    )}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <AdminSupportReplyForm
        conversationId={conversation.id}
        onSent={(message) => {
          setConversation((current) => {
            const exists = current.messages.find((m) => m.id === message.id)
            const newMessages = exists
              ? current.messages.map((m) => (m.id === message.id ? message : m))
              : [...current.messages, message]

            return {
              ...current,
              lastMessageAt: message.createdAt,
              messages: newMessages,
            }
          })
          window.setTimeout(scrollToBottom, 50)
        }}
        onSyncStart={() => setLoading(true)}
        onSyncEnd={() => setLoading(false)}
      />
    </div>
  )
}
