'use client'

import { useEffect, useRef, useState } from 'react'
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
  shouldReopenCookieConsent,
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
      <span className="h-6 w-11 rounded-full border border-[#e2e8f0] bg-[#f1f5f9] transition-colors peer-checked:border-[#24bcb8]/40 peer-checked:bg-[#24bcb8]/30" />
      <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full border border-[#e2e8f0] bg-white shadow-sm transition-transform peer-checked:translate-x-5 peer-checked:border-[#24bcb8]/40" />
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

      // Log à MongoDB (audit behavioral asynchrone)
      void fetch('/api/privacy/log-consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anonymousId, ...record }),
      }).catch(err => console.error('[MONGO_LOG_CONSENT_ERROR]', err))
    } catch { }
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
      setUi(shouldReopenCookieConsent(saved) ? 'banner' : 'hidden')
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
    if (ui !== 'hidden') {
      document.body.setAttribute('data-popup-active', 'true')
    } else {
      document.body.removeAttribute('data-popup-active')
    }

    // Sécurité: Si le composant est démonté, relâcher le verrou
    return () => {
      document.body.removeAttribute('data-popup-active')
    }
  }, [ui])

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

  if (!mounted) return null

  return (
    <>
      <ConsentScripts consent={consent} />

      <AnimatePresence>
        {showOverlay && (
          <motion.div
            key="cookie-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 z-[10000] bg-black/40 backdrop-blur-sm"
            onClick={overlayClick}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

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
            <div className="mx-auto max-w-3xl rounded-lg border border-[#e2e8f0] bg-white shadow-lg">
              <div className="p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#e2e8f0] bg-[#f4f7fb]">
                    <Cookie size={18} className="text-[#24bcb8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-bold text-[#0d1b3e]">Ce site utilise des cookies</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#637089]">
                      Nous utilisons des cookies pour assurer le bon fonctionnement du site, mesurer l&apos;audience et
                      personnaliser votre experience. Vous pouvez accepter, refuser ou personnaliser vos choix.
                      <span className="ml-1">
                        <Link
                          href="/politique-confidentialite"
                          className="font-bold text-[#0d1b3e] underline underline-offset-4 transition-colors hover:text-[#24bcb8]"
                        >
                          Politique de confidentialite
                        </Link>
                        .
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                  <button
                    type="button"
                    onClick={refuseAll}
                    className="rounded-md border border-[#e2e8f0] px-5 py-2.5 text-sm font-bold text-[#637089] transition-all hover:border-[#0d1b3e] hover:text-[#0d1b3e]"
                  >
                    Tout refuser
                  </button>
                  <button
                    type="button"
                    onClick={openPanel}
                    className="rounded-md border border-[#e2e8f0] px-5 py-2.5 text-sm font-bold text-[#0d1b3e] transition-all hover:border-[#24bcb8] hover:text-[#24bcb8]"
                  >
                    Personnaliser
                  </button>
                  <button
                    type="button"
                    onClick={acceptAll}
                    className="rounded-md bg-[#0d1b3e] px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#1a2d5e]"
                  >
                    Tout accepter
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
            aria-label="Preferences cookies"
          >
            <div className="mx-auto flex max-h-[80vh] max-w-xl flex-col overflow-hidden rounded-lg border border-[#e2e8f0] bg-white shadow-lg">
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#f1f5f9] px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-xl font-bold text-[#0d1b3e]">Personnaliser les cookies</p>
                  <p className="mt-0.5 text-xs text-[#637089]">Vous pouvez modifier vos choix a tout moment.</p>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setUi('banner')}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#637089] transition-all hover:bg-[#f1f5f9] hover:text-[#0d1b3e]"
                  aria-label="Fermer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
                <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies essentiels</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#637089]">
                        Necessaires au fonctionnement du site, au panier et a la securite. Ils ne peuvent pas etre
                        desactives.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="rounded-md border border-[#24bcb8]/20 bg-[#24bcb8]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#24bcb8]">
                        Obligatoires
                      </span>
                      <CookieToggle checked label="Cookies essentiels" disabled />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#e2e8f0] bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies analytiques</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#637089]">
                        Mesurent l&apos;audience et les performances afin d&apos;ameliorer le site.
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.analytics}
                      label="Cookies analytiques"
                      onChange={(checked) => setDraft((d) => ({ ...d, analytics: checked }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-[#e2e8f0] bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies marketing</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#637089]">
                        Permettent d&apos;afficher des publicites plus pertinentes selon votre navigation.
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.marketing}
                      label="Cookies marketing"
                      onChange={(checked) => setDraft((d) => ({ ...d, marketing: checked }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-[#e2e8f0] bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0d1b3e]">Cookies de personnalisation</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#637089]">
                        Memorisent vos preferences pour une experience plus fluide.
                      </p>
                    </div>
                    <CookieToggle
                      checked={draft.personalization}
                      label="Cookies de personnalisation"
                      onChange={(checked) => setDraft((d) => ({ ...d, personalization: checked }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4">
                  <p className="text-xs leading-relaxed text-[#637089]">
                    En cliquant sur "Enregistrer mes choix", votre preference est memorisee pour une duree maximale de{' '}
                    {COOKIE_CONSENT_MAX_AGE_MONTHS} mois.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-3 border-t border-[#f1f5f9] px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={refuseAll}
                  className="rounded-md border border-[#e2e8f0] px-5 py-2.5 text-sm font-bold text-[#637089] transition-all hover:border-[#0d1b3e] hover:text-[#0d1b3e]"
                >
                  Tout refuser
                </button>
                <button
                  type="button"
                  onClick={saveCustom}
                  className="rounded-md bg-[#0d1b3e] px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#1a2d5e]"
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
