'use client'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import { emitSupportUpdated } from '@/lib/live-updates'

type SupportMessage = {
  id: string
  sender: 'VISITOR' | 'ADMIN'
  body: string
  createdAt: string
  sending?: boolean
}

export default function AdminSupportReplyForm({
  conversationId,
  onSent,
  onSyncStart,
  onSyncEnd,
}: {
  conversationId: string
  onSent?: (message: SupportMessage) => void
  onSyncStart?: () => void
  onSyncEnd?: () => void
}) {
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)

  const canSend = draft.trim().length > 0 && !loading

  const send = async () => {
    const body = draft.trim()
    if (!body) return
    setLoading(true)
    onSyncStart?.()
    
    // UI Optimiste
    const optimistic: SupportMessage = {
      id: `temp-${Date.now()}`,
      sender: 'ADMIN',
      body,
      createdAt: new Date().toISOString(),
      sending: true,
    }
    
    onSent?.(optimistic)
    setDraft('')

    try {
      const res = await fetch(`/api/admin/support/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Erreur')
      
      // Remplacer le message temp par le réel
      if (data?.message) {
        onSent?.({ ...data.message, id: optimistic.id }) // On garde l'ID temp pour le remplacement dans le parent
      }
      
      emitSupportUpdated({ conversationId })
    } catch (err: any) {
      toast.error(err?.message ?? 'Impossible d’envoyer')
      // L'UI parente devrait idéalement retirer le message temp, mais ici on va laisser onSent gérer ou rafraîchir
      emitSupportUpdated({ conversationId }) 
    } finally {
      setLoading(false)
      onSyncEnd?.()
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!canSend) return
        void send()
      }}
      className="border border-dark-200 bg-dark-600 p-4"
    >
      <p className="text-xs tracking-[0.25em] uppercase text-gold-500 font-body mb-2">Réponse</p>
      <div className="flex items-end gap-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Écrire une réponse…"
          rows={3}
          className="flex-1 input-dark resize-none"
          aria-label="Réponse"
        />
        <button
          type="submit"
          disabled={!canSend}
          className={cn(
            'h-[46px] px-4 border flex items-center justify-center gap-2 text-xs tracking-widest uppercase font-body transition-colors',
            canSend
              ? 'border-gold-500/40 bg-gold-500/15 text-gold-300 hover:border-gold-500/70'
              : 'border-dark-200 text-silver-600 cursor-not-allowed'
          )}
        >
          {loading ? (
            <Loading01MotionIcon active className="h-4 w-4 text-gold-400" size={16} />
          ) : (
            <Send size={14} />
          )}
          Envoyer
        </button>
      </div>
    </form>
  )
}
