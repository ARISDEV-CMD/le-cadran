'use client'

import { useSession } from 'next-auth/react'
import { useMemo, useState } from 'react'
import {
  MessageCircle,
  PackageSearch,
  ShoppingBag,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { AssistantClientMessage } from '@/lib/assistant/types'

export type StoreAssistantQuickAction = {
  label: string
  prompt: string
  icon: LucideIcon
}

export const STORE_ASSISTANT_QUICK_ACTIONS: StoreAssistantQuickAction[] = [
  {
    label: 'Passer une commande',
    prompt:
      "Aide-moi a passer une commande. Pose-moi les bonnes questions puis propose-moi des produits adaptes.",
    icon: ShoppingBag,
  },
  {
    label: 'Demander conseil',
    prompt:
      "J'ai besoin d'un conseil pour choisir un produit Le Cadran. Guide-moi selon mon style et mon budget.",
    icon: Sparkles,
  },
  {
    label: 'Suivre ma commande',
    prompt: 'Peux-tu verifier le statut de ma commande ?',
    icon: PackageSearch,
  },
  {
    label: 'Parler a un conseiller',
    prompt: 'Je veux parler a un conseiller humain.',
    icon: MessageCircle,
  },
]

function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function useStoreAssistantConversation() {
  const { data: session } = useSession()
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<AssistantClientMessage[]>([
    {
      id: createId(),
      role: 'assistant',
      content:
        "Bonjour, je suis l'assistant Le Cadran. Je peux vous aider a choisir un produit, preparer votre panier, suivre votre commande ou vous orienter vers un conseiller.",
    },
  ])

  const canSend = input.trim().length > 0 && !isLoading

  const helperText = useMemo(() => {
    return session?.user?.id
      ? 'Connecte : je peux aussi verifier vos commandes et preparer votre panier.'
      : 'Connectez-vous si vous voulez que je suive vos commandes ou prepare directement votre panier.'
  }, [session?.user?.id])

  const sendPrompt = async (prompt: string) => {
    const trimmed = prompt.trim()
    if (!trimmed || isLoading) return

    const nextMessages: AssistantClientMessage[] = [
      ...messages,
      { id: createId(), role: 'user', content: trimmed },
    ]

    setMessages(nextMessages)
    setInput('')
    setIsLoading(true)

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "L'assistant est temporairement indisponible.")
      }

      setMessages((current) => [
        ...current,
        {
          id: createId(),
          role: 'assistant',
          content: data.reply,
          actions: Array.isArray(data.actions) ? data.actions : [],
        },
      ])
    } catch (error: any) {
      setMessages((current) => [
        ...current,
        {
          id: createId(),
          role: 'assistant',
          content:
            error?.message ||
            "Je n'ai pas pu traiter votre demande pour le moment. Essayez encore dans un instant.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return {
    session,
    input,
    setInput,
    isLoading,
    messages,
    canSend,
    helperText,
    quickActions: STORE_ASSISTANT_QUICK_ACTIONS,
    sendPrompt,
  }
}

export type StoreAssistantConversationState = ReturnType<typeof useStoreAssistantConversation>
