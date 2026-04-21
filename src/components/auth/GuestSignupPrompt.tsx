'use client'

import LoginMotionIcon from '@/components/lottie/LoginMotionIcon'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

const STORAGE_KEY = 'lc_guest_signup_prompt_seen_v1'

export default function GuestSignupPrompt() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)
  const [callbackUrl, setCallbackUrl] = useState('/')
  const [loginHovered, setLoginHovered] = useState(false)

  const isAuthPage =
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const query = window.location.search || ''
    setCallbackUrl(`${pathname}${query}`)
  }, [mounted, pathname])

  useEffect(() => {
    if (!mounted) return
    if (status === 'loading') return
    if (session?.user?.id) {
      setOpen(false)
      return
    }
    if (isAuthPage) {
      setOpen(false)
      return
    }

    const tryOpen = () => {
      const hasSeenPrompt = window.localStorage.getItem(STORAGE_KEY) === 'true'
      if (hasSeenPrompt) return

      if (document.body.getAttribute('data-popup-active') === 'true') {
        // Un autre popup est actif, on réessaie dans 2 secondes
        setTimeout(tryOpen, 2000)
        return
      }

      // Prendre le verrou
      document.body.setAttribute('data-popup-active', 'true')
      setOpen(true)
    }

    const timer = setTimeout(tryOpen, 25000) // 25 secondes

    return () => clearTimeout(timer)
  }, [isAuthPage, mounted, session?.user?.id, status])

  const handleDismiss = () => {
    window.localStorage.setItem(STORAGE_KEY, 'true')
    document.body.removeAttribute('data-popup-active')
    setOpen(false)
  }


  if (!mounted || !open || status === 'loading' || session?.user?.id || isAuthPage) {
    return null
  }

  return (
    <div className="fixed inset-0 z-[10020] flex items-end justify-center bg-[#081024]/45 p-4 backdrop-blur-[2px] sm:items-center">
      <div
        className={cn(
          'relative w-full max-w-md overflow-hidden rounded-[20px] border border-[#dfe6f2] bg-white p-5 shadow-[0_22px_55px_rgba(8,16,36,0.24)] sm:p-6'
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Invitation a se connecter"
      >
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#62708a] transition-colors hover:bg-[#f3f6fb] hover:text-[#0d1b3e]"
          aria-label="Fermer"
        >
          <X size={18} />
        </button>

        <div className="pr-8">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#24bcb8]">
            Bienvenue
          </p>
          <h3 className="mt-2 text-[1.5rem] font-extrabold leading-tight text-[#10214a]">
            Connectez-vous pour suivre vos favoris, commandes et offres.
          </h3>
          <p className="mt-3 text-sm leading-6 text-[#5a6782]">
            Créez votre compte ou connectez-vous pour retrouver une expérience plus simple sur Le Cadran.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <Link
            href={`/auth/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            onClick={handleDismiss}
            onMouseEnter={() => setLoginHovered(true)}
            onMouseLeave={() => setLoginHovered(false)}
            onFocus={() => setLoginHovered(true)}
            onBlur={() => setLoginHovered(false)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#10214a] px-5 text-sm font-bold text-white transition-colors hover:bg-[#163162]"
          >
            <LoginMotionIcon active={loginHovered} className="h-[18px] w-[18px]" size={18} />
            Se connecter
          </Link>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleDismiss}
              className="text-sm font-semibold text-[#62708a] transition-colors hover:text-[#10214a]"
            >
              Plus tard
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="text-sm font-semibold text-[#62708a] transition-colors hover:text-[#10214a]"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
