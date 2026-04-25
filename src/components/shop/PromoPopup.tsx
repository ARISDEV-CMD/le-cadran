'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, CheckCircle2 } from 'lucide-react'
import Image from 'next/image'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'

export default function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  useEffect(() => {
    const lastSeen = localStorage.getItem('lc_promo_popup_seen')

    if (lastSeen && Date.now() - Number.parseInt(lastSeen, 10) < 86400000) {
      return
    }

    const tryOpen = () => {
      if (document.body.getAttribute('data-popup-active') === 'true') {
        // Another popup is active, retry shortly instead of stacking overlays.
        setTimeout(tryOpen, 2000)
        return
      }

      document.body.setAttribute('data-popup-active', 'true')
      setIsOpen(true)
    }

    const timer = setTimeout(tryOpen, 12000)

    const handleMouseLeave = (event: MouseEvent) => {
      if (event.clientY <= 0) {
        tryOpen()
        document.removeEventListener('mouseleave', handleMouseLeave)
      }
    }

    document.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  const handleClose = () => {
    setIsOpen(false)
    document.body.removeAttribute('data-popup-active')
    localStorage.setItem('lc_promo_popup_seen', Date.now().toString())
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()

    const normalizedPhone = phone.replace(/\s+/g, '').trim()
    if (!normalizedPhone || normalizedPhone.length < 8) return

    localStorage.setItem('pending_whatsapp_lead', normalizedPhone)
    setStatus('success')

    setTimeout(() => {
      handleClose()
    }, 2500)

    fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: normalizedPhone,
        source: 'PROMO_POPUP',
      }),
    })
      .then((response) => {
        if (response.ok) {
          localStorage.removeItem('pending_whatsapp_lead')
        }
      })
      .catch((error) => console.error('[LEAD_SYNC_ERROR]', error))
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#0d1b3e]/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative flex w-full max-w-[340px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl md:max-w-[380px]"
          >
            <button
              onClick={handleClose}
              className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-2 text-slate-800 shadow-sm backdrop-blur transition-colors hover:bg-white"
              aria-label="Fermer la promotion"
            >
              <X size={20} />
            </button>

            <div className="relative aspect-square w-full bg-[#f8fafc]">
              <Image
                src="/images/image_lead.png"
                alt="Conseiller Le Cadran pret a vous accompagner"
                fill
                className="object-contain"
                priority
              />
            </div>

            <div className="bg-white p-5 text-center">
              {status === 'success' ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-4"
                >
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="mb-1.5 font-syne text-lg font-bold text-[#0d1b3e]">
                    C'est note !
                  </h3>
                  <p className="text-xs text-slate-600">
                    Votre numero est bien enregistre. Un conseiller Le Cadran pourra
                    vous ecrire tres vite sur WhatsApp.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h3 className="mb-1.5 font-syne text-lg font-bold text-[#0d1b3e]">
                    Recevez nos bons plans sur WhatsApp
                  </h3>
                  <p className="mb-4 text-xs text-slate-600">
                    Laissez votre numero pour recevoir nos nouveautes, les offres du
                    moment et un accompagnement plus direct.
                  </p>

                  <div className="flex flex-col gap-2.5">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value)
                        if (status !== 'idle') setStatus('idle')
                      }}
                      placeholder="Votre WhatsApp (ex: 6XXXXXXXX)"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#0d1b3e]"
                      disabled={status === 'loading'}
                    />
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      className="w-full rounded-xl bg-[#0d1b3e] px-6 py-3 text-sm font-medium text-white shadow-lg shadow-[#0d1b3e]/20 transition-colors hover:bg-[#1a2b5e] disabled:opacity-70"
                    >
                      {status === 'loading' ? (
                        <span className="flex items-center justify-center">
                          <Loading01MotionIcon active className="h-5 w-5 text-white" size={20} />
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <Send size={16} />
                          Recevoir sur WhatsApp
                        </span>
                      )}
                    </button>
                    {status === 'error' ? (
                      <p className="mt-1 text-[10px] text-red-500">
                        Une erreur est survenue. Veuillez reessayer.
                      </p>
                    ) : null}
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
