'use client'

import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

const SHOW_AFTER_SCROLL = 520

export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > SHOW_AFTER_SCROLL)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Retour en haut"
      className={cn(
        'fixed bottom-36 right-20 z-[85] inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#dfe6f2] bg-white text-[#0d1b3e] shadow-[0_10px_24px_rgba(13,27,62,0.14)] transition-all duration-300 hover:border-[#24bcb8] hover:text-[#0f8f85] sm:bottom-24 sm:right-24',
        visible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      )}
    >
      <ArrowUp size={20} />
    </button>
  )
}
