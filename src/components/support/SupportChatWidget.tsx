'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, X, MessageSquare, ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNotifications } from '@/hooks/useNotifications'
import { emitSupportUpdated, subscribeToSupportUpdates } from '@/lib/live-updates'
import toast from 'react-hot-toast'

type SupportMessage = {
  id: string
  sender: 'VISITOR' | 'ADMIN'
  body: string
  createdAt: string
  sending?: boolean
}

type SupportConversation = {
  id: string
  status: 'OPEN' | 'CLOSED'
  createdAt: string
  lastMessageAt: string
  messages: SupportMessage[]
}

const STORAGE_ID_KEY = 'lc_support_conversation_id'
const STORAGE_TOKEN_KEY = 'lc_support_conversation_token'
const STORAGE_OPEN_AFTER_LOGIN_KEY = 'lc_support_open_after_login'
const LEGACY_PUSH_VISITOR_TOKEN_KEY = 'visitor_token'

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Opens the support chat from anywhere in the app.
 * Used by the Navbar "Assistant" button.
 */
export function openSupportChat() {
  window.dispatchEvent(new CustomEvent('lc:open-support-chat'))
}

export default function SupportChatWidget() {
  const { status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const pollRef = useRef<number | null>(null)

  const hidden = pathname.startsWith('/admin')
  const { unreadByType, markAllAsRead } = useNotifications({
    limit: 6,
    refreshMs: 12000,
    enabled: !hidden,
  })

  const canSend = draft.trim().length > 0 && !sending

  const hasConversation = Boolean(conversationId && token)
  const unreadSupportCount = unreadByType.SUPPORT

  const callbackUrl = useMemo(() => {
    const qs = searchParams.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }, [pathname, searchParams])

  const scrollToBottom = () => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }

  const storeConversation = useCallback((id: string, nextToken: string) => {
    setConversationId(id)
    setToken(nextToken)
    try {
      localStorage.setItem(STORAGE_ID_KEY, id)
      localStorage.setItem(STORAGE_TOKEN_KEY, nextToken)
      localStorage.setItem(LEGACY_PUSH_VISITOR_TOKEN_KEY, nextToken)
      window.dispatchEvent(new Event('lc:push-context-changed'))
    } catch { }
  }, [])

  const clearConversation = useCallback(() => {
    setConversationId(null)
    setToken(null)
    setMessages([])
    try {
      localStorage.removeItem(STORAGE_ID_KEY)
      localStorage.removeItem(STORAGE_TOKEN_KEY)
      localStorage.removeItem(LEGACY_PUSH_VISITOR_TOKEN_KEY)
      window.dispatchEvent(new Event('lc:push-context-changed'))
    } catch { }
  }, [])

  const redirectToLogin = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_OPEN_AFTER_LOGIN_KEY, '1')
    } catch { }
    router.push(`/auth/connexion?reason=support&callbackUrl=${encodeURIComponent(callbackUrl)}`)
  }, [router, callbackUrl])

  const handleOpen = useCallback(() => {
    if (status === 'unauthenticated') {
      redirectToLogin()
      return
    }
    setOpen(true)
  }, [status, redirectToLogin])

  // Listen for the custom event from the Navbar
  useEffect(() => {
    const handler = () => handleOpen()
    window.addEventListener('lc:open-support-chat', handler)
    return () => window.removeEventListener('lc:open-support-chat', handler)
  }, [handleOpen])

  const fetchConversation = useCallback(
    async (id: string, t: string) => {
      const res = await fetch(`/api/support/conversations/${id}?token=${encodeURIComponent(t)}`, {
        cache: 'no-store',
      })
      if (res.status === 404) {
        clearConversation()
        return
      }
      if (res.status === 403) {
        clearConversation()
        return
      }
      if (!res.ok) return
      const data = await res.json().catch(() => null)
      const conv = data?.conversation as SupportConversation | undefined
      if (!conv) return
      setMessages(Array.isArray(conv.messages) ? conv.messages : [])
    },
    [clearConversation]
  )

  useEffect(() => {
    if (hidden) return
    if (status !== 'authenticated') return
    try {
      const id = localStorage.getItem(STORAGE_ID_KEY)
      const t = localStorage.getItem(STORAGE_TOKEN_KEY)
      if (id && t) {
        setConversationId(id)
        setToken(t)
      }
    } catch { }
  }, [hidden, status])

  useEffect(() => {
    if (hidden) return
    if (status !== 'authenticated') return
    try {
      const shouldOpen = localStorage.getItem(STORAGE_OPEN_AFTER_LOGIN_KEY)
      if (shouldOpen) {
        localStorage.removeItem(STORAGE_OPEN_AFTER_LOGIN_KEY)
        setOpen(true)
      }
    } catch { }
  }, [hidden, status])

  useEffect(() => {
    if (!open) return
    if (!conversationId || !token) return

    setLoading(true)
    void fetchConversation(conversationId, token).finally(() => setLoading(false))
  }, [open, conversationId, token, fetchConversation])

  useEffect(() => {
    if (!open) return
    if (!conversationId || !token) return

    pollRef.current = window.setInterval(() => {
      void fetchConversation(conversationId, token)
    }, 3000)

    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [open, conversationId, token, fetchConversation])

  useEffect(() => {
    if (!open || !conversationId || !token) return

    const unsubscribe = subscribeToSupportUpdates((payload) => {
      if (payload.conversationId !== conversationId) return
      void fetchConversation(conversationId, token)
    })

    return unsubscribe
  }, [conversationId, fetchConversation, open, token])

  useEffect(() => {
    if (!open) return
    scrollToBottom()
  }, [open, messages.length])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  useEffect(() => {
    if (!open || status !== 'authenticated' || unreadSupportCount === 0) return
    void markAllAsRead(['SUPPORT'])
  }, [markAllAsRead, open, status, unreadSupportCount])

  const createConversation = async (firstMessage: string) => {
    const res = await fetch('/api/support/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: firstMessage }),
    })
    if (res.status === 401) {
      redirectToLogin()
      throw new Error('Non authentifié')
    }
    if (!res.ok) throw new Error('Impossible de démarrer la conversation')
    const data = await res.json().catch(() => null)
    const conv = data?.conversation as SupportConversation | undefined
    if (!conv?.id || !data?.conversation?.visitorToken) {
      throw new Error('Réponse invalide')
    }
    storeConversation(conv.id, data.conversation.visitorToken)
    setMessages(Array.isArray(conv.messages) ? conv.messages : [])
    emitSupportUpdated({ conversationId: conv.id })
  }

  const sendMessage = async () => {
    if (status === 'unauthenticated') {
      redirectToLogin()
      return
    }
    const content = draft.trim()
    if (!content) return

    setDraft('')
    setSending(true)

    const optimistic: SupportMessage = {
      id: `temp-${Date.now()}`,
      sender: 'VISITOR',
      body: content,
      createdAt: new Date().toISOString(),
      sending: true,
    }

    if (hasConversation && conversationId && token) {
      setMessages((prev) => [...prev, optimistic])
      try {
        const res = await fetch(`/api/support/conversations/${conversationId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, message: content }),
        })
        
        setSending(false) // Libérer l'UI dès que possible

        if (res.status === 401) {
          redirectToLogin()
          throw new Error('Non authentifié')
        }
        if (!res.ok) throw new Error('Erreur envoi')
        
        const data = await res.json().catch(() => null)
        const created = data?.message as SupportMessage | undefined
        if (created?.id) {
          setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? created : m)))
          emitSupportUpdated({ conversationId })
        } else {
          void fetchConversation(conversationId, token)
        }
      } catch (err: any) {
        setSending(false)
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id))
        toast.error(err?.message ?? "Erreur d'envoi")
      }
      return
    }

    try {
      await createConversation(content)
    } finally {
      setSending(false)
    }
  }

  if (hidden) return null

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="support-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9990]"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Chat Panel — Right-side drawer, light theme */}
      <AnimatePresence>
        {open && (
          <motion.section
            key="support-panel"
            initial={{ opacity: 0, x: 400 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 400 }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="fixed right-0 top-0 h-full w-full sm:w-[420px] z-[9992]"
            role="dialog"
            aria-modal="true"
            aria-label="Chat assistance"
          >
            <div className="bg-white border-l border-[#e2e8f0] flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#f1f5f9] bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-[#0d1b3e] rounded-lg flex items-center justify-center">
                    <MessageSquare size={15} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-[#0d1b3e] text-sm leading-none">Assistant</h2>
                    <p className="text-[10px] text-[#24bcb8] font-bold mt-0.5">
                      {hasConversation ? 'Conversation en cours' : 'En ligne'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#637089] hover:text-[#0d1b3e] hover:bg-[#f1f5f9] transition-all"
                  aria-label="Fermer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4 bg-[#f4f7fb]">
                {!hasConversation && (
                  <div className="bg-white border border-[#e2e8f0] rounded-lg p-5">
                    <p className="text-sm text-[#0d1b3e] font-bold mb-1">Bienvenue 👋</p>
                    <p className="text-xs text-[#637089] leading-relaxed">
                      Décrivez votre besoin ci-dessous. Un conseiller Le Cadran vous répondra ici dans les meilleurs délais.
                    </p>
                  </div>
                )}

                {hasConversation && loading && (
                  <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
                    <div className="w-4 h-4 border-2 border-[#24bcb8] border-t-transparent rounded-full animate-spin" />
                    Chargement…
                  </div>
                )}

                {messages.map((m) => {
                  const isAdmin = m.sender === 'ADMIN'
                  return (
                    <div key={m.id} className={cn('flex', isAdmin ? 'justify-start' : 'justify-end')}>
                      <div
                        className={cn(
                          'max-w-[85%] border px-4 py-3 rounded-lg',
                          isAdmin
                            ? 'border-[#e2e8f0] bg-white text-[#0d1b3e]'
                            : 'border-[#24bcb8]/20 bg-[#0d1b3e] text-white'
                        )}
                      >
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.body}</p>
                        <p className={cn('mt-1.5 text-[9px] tracking-[0.15em] uppercase font-bold',
                          isAdmin ? 'text-[#94a3b8]' : 'text-white/50'
                        )}>
                          {isAdmin ? 'Le Cadran' : 'Vous'} • {m.sending ? 'Envoi…' : formatTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Input Area */}
              <div className="border-t border-[#f1f5f9] p-4 bg-white">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!canSend) return
                    void sendMessage()
                  }}
                  className="flex items-end gap-3"
                >
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Votre message…"
                    rows={1}
                    className="flex-1 px-4 py-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg focus:outline-none focus:border-[#24bcb8] text-[#0d1b3e] text-sm resize-none transition-all"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        if (canSend) void sendMessage()
                      }
                    }}
                    aria-label="Votre message"
                  />
                  <button
                    type="submit"
                    disabled={!canSend}
                    className={cn(
                      'h-[46px] w-12 rounded-lg flex items-center justify-center transition-all',
                      canSend
                        ? 'bg-[#0d1b3e] text-white hover:bg-[#1a2d5e]'
                        : 'bg-[#f1f5f9] text-[#94a3b8] cursor-not-allowed'
                    )}
                    aria-label="Envoyer"
                    title="Envoyer"
                  >
                    {sending ? (
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </form>

                {hasConversation && (
                  <button
                    type="button"
                    onClick={clearConversation}
                    className="mt-3 text-[10px] tracking-[0.15em] uppercase font-bold text-[#94a3b8] hover:text-[#0d1b3e] transition-colors"
                  >
                    Nouvelle conversation
                  </button>
                )}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}
