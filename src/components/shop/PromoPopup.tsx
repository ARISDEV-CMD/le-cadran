'use client'

import { useState, useEffect } from 'react'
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
    
    if (lastSeen && Date.now() - parseInt(lastSeen) < 86400000) {
      return
    }

    const tryOpen = () => {
      if (document.body.getAttribute('data-popup-active') === 'true') {
        // Un autre popup est actif, on réessaie dans 2 secondes (file d'attente)
        setTimeout(tryOpen, 2000)
        return
      }
      // Prendre le verrou
      document.body.setAttribute('data-popup-active', 'true')
      setIsOpen(true)
    }

    const timer = setTimeout(tryOpen, 12000)

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone || phone.length < 8) return

    // 1. Enregistrement immédiat en local pour l'optimistic UI
    localStorage.setItem('pending_whatsapp_lead', phone)
    
    // 2. Affichage immédiat du succès pour ne pas bloquer l'utilisateur
    setStatus('success')
    
    // 3. Fermeture automatique rapide
    setTimeout(() => {
      handleClose()
    }, 2500)

    // 4. Synchronisation en arrière-plan avec la BDD
    fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
      .then((res) => {
        if (res.ok) {
          // Retire le flag "pending" si réussi
          localStorage.removeItem('pending_whatsapp_lead')
        }
      })
      .catch((err) => console.error('[LEAD_SYNC_ERROR]', err))
  }

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="relative w-full max-w-[340px] md:max-w-[380px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 z-10 p-2 bg-white/80 hover:bg-white backdrop-blur rounded-full text-slate-800 transition-colors shadow-sm"
              aria-label="Fermer la promotion"
            >
              <X size={20} />
            </button>

            <div className="relative w-full aspect-square bg-[#f8fafc]">
              <Image
                src="/images/affiche.png"
                alt="Promotion Exclusive Le Cadran -30%"
                fill
                className="object-contain"
                priority
              />
            </div>

            <div className="p-5 bg-white text-center">
              {status === 'success' ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-4"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3 text-emerald-600">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-[#0d1b3e] mb-1.5 font-syne">
                    C'est noté !
                  </h3>
                  <p className="text-slate-600 text-xs">
                    Nous avons bien enregistré votre numéro. Un conseiller vous contactera très vite sur WhatsApp avec votre offre.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h3 className="text-lg font-bold text-[#0d1b3e] mb-1.5 font-syne">
                    Offre Exceptionnelle !
                  </h3>
                  <p className="text-slate-600 text-xs mb-4">
                    Laissez votre numéro WhatsApp pour conserver votre offre de -30% et en discuter avec nous.
                  </p>
                  
                  <div className="flex flex-col gap-2.5">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Votre WhatsApp (Ex: 6XXXXXXXX)"
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d1b3e] transition-all"
                      disabled={status === 'loading'}
                    />
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      className="w-full flex items-center justify-center gap-2 bg-[#0d1b3e] hover:bg-[#1a2b5e] disabled:opacity-70 text-white py-3 px-6 rounded-xl text-sm font-medium transition-colors shadow-lg shadow-[#0d1b3e]/20"
                    >
                      {status === 'loading' ? (
                        <Loading01MotionIcon active className="h-5 w-5 text-white" size={20} />
                      ) : (
                        <>
                          <Send size={16} />
                          Je veux mon offre
                        </>
                      )}
                    </button>
                    {status === 'error' && (
                      <p className="text-red-500 text-[10px] mt-1">Une erreur est survenue. Veuillez réessayer.</p>
                    )}
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
