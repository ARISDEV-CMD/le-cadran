'use client'

import AssistantConversationPanel from '@/components/assistant/AssistantConversationPanel'
import { useStoreAssistantConversation } from '@/hooks/useStoreAssistantConversation'

export default function StoreAssistantClient() {
  const conversation = useStoreAssistantConversation()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-16 pt-24 md:px-8">
      <div className="grid gap-6 lg:grid-cols-[320px,minmax(0,1fr)]">
        <aside className="rounded-[28px] border border-[#d9e2f1] bg-[linear-gradient(180deg,#11204a_0%,#0d1b3e_100%)] p-6 text-white shadow-[0_28px_70px_rgba(13,27,62,0.18)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-[#56efe7]">
            Assistant IA
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight">
            Le conseiller intelligent du Cadran
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/76">
            Utilisez-le pour trouver un produit, obtenir un conseil rapide, suivre une commande
            ou preparer votre panier avant paiement.
          </p>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/84">
            <p className="font-semibold text-white">Ce que je peux faire</p>
            <ul className="mt-3 space-y-2 text-sm text-white/72">
              <li>Rechercher des produits adaptes a votre besoin</li>
              <li>Comparer et conseiller selon le budget</li>
              <li>Preparer votre panier avant validation</li>
              <li>Verifier le statut de votre commande</li>
            </ul>
          </div>

          <p className="mt-6 text-xs leading-5 text-white/60">{conversation.helperText}</p>
        </aside>

        <section className="rounded-[28px] border border-[#d9e2f1] bg-white shadow-[0_24px_60px_rgba(13,27,62,0.08)]">
          <div className="flex h-[65vh] min-h-[520px] flex-col">
            <AssistantConversationPanel
              conversation={conversation}
              onSupportOpen={() => window.dispatchEvent(new CustomEvent('open-support-chat'))}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
