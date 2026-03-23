'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { AnimatePresence, motion } from 'framer-motion'
import { Cookie, X } from 'lucide-react'
import ConsentScripts from '@/components/privacy/ConsentScripts'
import {
  type CookieConsentCategories,
  type CookieConsentRecord,
  COOKIE_CONSENT_MAX_AGE_MONTHS,
  createCookieConsent,
  getOrCreateCookieConsentAnonymousId,
  loadCookieConsent,
  saveCookieConsent,
} from '@/lib/cookie-consent'
import { cn } from '@/lib/utils'

type CookieUiMode = 'hidden' | 'banner' | 'panel'

type CookieToggleProps = {
  checked: boolean
  disabled?: boolean
  label: string
  onChange?: (checked: boolean) => void
}

function CookieToggle({ checked, disabled, label, onChange }: CookieToggleProps) {
  return (
    <label
      className={cn(
        'relative inline-flex items-center',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      )}
    >
      <span className="sr-only">{label}</span>
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className="h-6 w-11 rounded-full border border-[#e2e8f0] bg-[#f1f5f9] transition-colors peer-checked:bg-[#24bcb8]/30 peer-checked:border-[#24bcb8]/40" />
      <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm border border-[#e2e8f0] transition-transform peer-checked:translate-x-5 peer-checked:border-[#24bcb8]/40" />
    </label>
  )
}

export default function CookieConsent() {
  const { status } = useSession()
  const [mounted, setMounted] = useState(false)
  const [ui, setUi] = useState<CookieUiMode>('hidden')
  const [consent, setConsent] = useState<CookieConsentRecord | null>(null)
  const [draft, setDraft] = useState<CookieConsentCategories>({
    analytics: false,
    marketing: false,
    personalization: false,
  })

  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const syncConsentToDb = async (record: CookieConsentRecord) => {
    try {
      const anonymousId = getOrCreateCookieConsentAnonymousId()
      await fetch('/api/privacy/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ anonymousId, ...record }),
      })
    } catch {}
  }

  useEffect(() => {
    setMounted(true)

    const saved = loadCookieConsent()
    if (saved) {
      setConsent(saved)
      setDraft({
        analytics: saved.analytics,
        marketing: saved.marketing,
        personalization: saved.personalization,
      })
      void syncConsentToDb(saved)
      setUi('hidden')
      return
    }

    setUi('banner')
  }, [])

  useEffect(() => {
    if (status !== 'authenticated') return
    if (!consent) return
    void syncConsentToDb(consent)
  }, [status, consent])

  useEffect(() => {
    if (!mounted) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (ui === 'panel') setUi('banner')
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mounted, ui])

  useEffect(() => {
    if (ui !== 'panel') return
    closeBtnRef.current?.focus()
  }, [ui])

  const applyConsent = (next: CookieConsentCategories) => {
    const record = createCookieConsent(next)
    saveCookieConsent(record)
    setConsent(record)
    setDraft(next)
    setUi('hidden')
    void syncConsentToDb(record)
  }

  const acceptAll = () =>
    applyConsent({ analytics: true, marketing: true, personalization: true })

  const refuseAll = () =>
    applyConsent({ analytics: false, marketing: false, personalization: false })

  const saveCustom = () => applyConsent(draft)

  const openPanel = () => {
    if (consent) {
      setDraft({
        analytics: consent.analytics,
        marketing: consent.marketing,
        personalization: consent.personalization,
      })
    }
    setUi('panel')
  }

  const overlayClick = () => {
    if (ui === 'panel') setUi('banner')
  }

  const showOverlay = ui !== 'hidden'

  const reopenLabel = useMemo(() => {
    if (!consent) return 'Préférences cookies'
    const enabled = Number(consent.analytics) + Number(consent.marketing) + Number(consent.personalization)
    if (enabled === 0) return 'Cookies: refusés'
    if (enabled === 3) return 'Cookies: acceptés'
    return 'Cookies: personnalisés'
  }, [consent])

  if (!mounted) return null

  return (
    <>
      <ConsentScripts consent={consent} />

      {/* Overlay */}
      <AnimatePresence>
        {showOverlay && (
          <motion.div
            key="cookie-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[10000]"
            onClick={overlayClick}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Reopen button (small pill) */}
      <AnimatePresence>
        {consent && ui === 'hidden' && (
          <motion.button
            key="cookie-reopen"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            type="button"
            onClick={openPanel}
            className="fixed bottom-4 right-4 z-[9990] px-4 py-2.5 border border-[#e2e8f0] bg-white rounded-lg text-xs font-bold text-[#0d1b3e] hover:border-[#24bcb8] hover:text-[#24bcb8] transition-all shadow-sm"
            aria-label="Ouvrir les préférences cookies"
          >
            <span className="inline-flex items-center gap-2">
              <Cookie size={14} className="text-[#24bcb8]" />
              {reopenLabel}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Banner */}
      <AnimatePresence>
        {ui === 'banner' && (
          <motion.div
            key="cookie-banner"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-x-0 bottom-0 z-[10010] p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Bandeau de consentement cookies"
          >
            <div className="mx-auto max-w-3xl bg-white border border-[#e2e8f0] rounded-lg shadow-lg">
              <div className="p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#f4f7fb] border border-[#e2e8f0] rounded-lg">
                    <Cookie size={18} className="text-[#24bcb8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-lg text-[#0d1b3e]">Ce site utilise des cookies</p>
                    <p className="mt-1 text-sm text-[#637089] leading-relaxed">
                      Nous utilisons des cookies pour assurer le bon fonctionnement du site, mesurer l&apos;audience et
                      personnaliser votre expérience. Vous pouvez accepter, refuser ou personnaliser vos choix.
                      <span className="ml-1">
                        <Link
                          href="/politique-confidentialite"
                          className="font-bold text-[#0d1b3e] hover:text-[#24bcb8] underline underline-offset-4 transition-colors"
                        >
                          Politique de confidentialité
                        </Link>
                        .
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-end">
                  <button
                    type="button"
                    onClick={refuseAll}
                    className="px-5 py-2.5 border border-[#e2e8f0] rounded-md text-sm font-bold text-[#637089] hover:border-[#0d1b3e] hover:text-[#0d1b3e] transition-all"
                  >
                    Tout refuser
                  </button>
                  <button
                    type="button"
                    onClick={openPanel}
                    className="px-5 py-2.5 border border-[#e2e8f0] rounded-md text-sm font-bold text-[#0d1b3e] hover:border-[#24bcb8] hover:text-[#24bcb8] transition-all"
                  >
                    Personnaliser
                  </button>
                  <button
                    type="button"
                    onClick={acceptAll}
                    className="px-5 py-2.5 bg-[#0d1b3e] rounded-md text-sm font-bold text-white hover:bg-[#1a2d5e] transition-all"
                  >
                    Tout accepter
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {ui === 'panel' && (
          <motion.div
            key="cookie-panel"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-x-0 bottom-0 z-[10010] p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Préférences cookies"
          >
            <div className="mx-auto max-w-xl bg-white border border-[#e2e8f0] rounded-lg shadow-lg max-h-[80vh] overflow-hidden flex flex-col">
              {/* Panel Header */}
              <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#f1f5f9] px-5 sm:px-6 py-4">
                <div className="min-w-0">
                  <p className="font-bold text-xl text-[#0d1b3e]">Personnaliser les cookies</p>
                  <p className="mt-0.5 text-xs text-[#637089]">
                    Vous pouvez modifier vos choix à tout moment.
                  </p>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setUi('banner')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#637089] hover:text-[#0d1b3e] hover:bg-[#f1f5f9] transition-all"
                  aria-label="Fermer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Panel Body */}
              <div className="flex-1 min-h-0 p-5 sm:p-6 overflow-y-auto space-y-3">
                {/* Essential */}
                <div className="border border-[#e2e8f0] bg-[#f8fafc] rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies essentiels</p>
                      <p className="mt-1 text-xs text-[#637089] leading-relaxed">
                        Nécessaires au fonctionnement du site (session, panier, sécurité). Ils ne peuvent pas être désactivés.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="px-2.5 py-1 bg-[#24bcb8]/10 text-[#24bcb8] text-[10px] font-bold uppercase tracking-wider rounded-md border border-[#24bcb8]/20">Obligatoires</span>
                      <CookieToggle checked label="Cookies essentiels" disabled />
                    </div>
                  </div>
                </div>

                {/* Analytics */}
                <div className="border border-[#e2e8f0] bg-white rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies analytiques</p>
                      <p className="mt-1 text-xs text-[#637089] leading-relaxed">
                        Mesurent l&apos;audience et les performances afin d&apos;améliorer le site (données agrégées).
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.analytics}
                      label="Cookies analytiques"
                      onChange={(checked) => setDraft((d) => ({ ...d, analytics: checked }))}
                    />
                  </div>
                </div>

                {/* Marketing */}
                <div className="border border-[#e2e8f0] bg-white rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies marketing</p>
                      <p className="mt-1 text-xs text-[#637089] leading-relaxed">
                        Permettent d&apos;afficher des publicités plus pertinentes selon votre navigation.
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.marketing}
                      label="Cookies marketing"
                      onChange={(checked) => setDraft((d) => ({ ...d, marketing: checked }))}
                    />
                  </div>
                </div>

                {/* Personalization */}
                <div className="border border-[#e2e8f0] bg-white rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies de personnalisation</p>
                      <p className="mt-1 text-xs text-[#637089] leading-relaxed">
                        Mémorisent vos préférences (ex. devise, langue) pour une expérience plus fluide.
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.personalization}
                      label="Cookies de personnalisation"
                      onChange={(checked) => setDraft((d) => ({ ...d, personalization: checked }))}
                    />
                  </div>
                </div>

                {/* Info */}
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-4">
                  <p className="text-xs text-[#637089] leading-relaxed">
                    En cliquant sur « Enregistrer mes choix », vous enregistrez votre préférence pour une durée maximale de{' '}
                    {COOKIE_CONSENT_MAX_AGE_MONTHS} mois.
                  </p>
                </div>
              </div>

              {/* Panel Footer */}
              <div className="shrink-0 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-end border-t border-[#f1f5f9] px-5 sm:px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={refuseAll}
                  className="px-5 py-2.5 border border-[#e2e8f0] rounded-md text-sm font-bold text-[#637089] hover:border-[#0d1b3e] hover:text-[#0d1b3e] transition-all"
                >
                  Tout refuser
                </button>
                <button
                  type="button"
                  onClick={saveCustom}
                  className="px-5 py-2.5 bg-[#0d1b3e] rounded-md text-sm font-bold text-white hover:bg-[#1a2d5e] transition-all"
                >
                  Enregistrer mes choix
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
