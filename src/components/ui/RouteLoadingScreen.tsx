'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * RouteLoadingScreen - Écran de chargement global du site.
 * Design : Minimaliste, "Luxury Light", avec typographie Serif et barre de progression élégante.
 */
export default function RouteLoadingScreen({
  className,
}: {
  className?: string
}) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let raf = 0
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      // Progression asymptotique douce vers 95% pour simuler le chargement
      const eased = 95 * (1 - Math.exp(-elapsed / 1500))
      setProgress((p) => Math.max(p, eased))
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div 
      className={cn(
        'fixed inset-0 z-[100] bg-[#f4f7fb] flex flex-col items-center justify-center animate-fade-in',
        className
      )} 
      role="status" 
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-7">
        {/* Branding - Utilisation d'une typographie serif élégante */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] tracking-[0.4em] uppercase text-[#24bcb8] font-bold">
            Boutique
          </span>
          <h2 className="text-3xl sm:text-4xl font-playfair tracking-[0.2em] uppercase text-[#0d1b3e]">
            Le Cadran
          </h2>
        </div>

        {/* Barre de progression minimaliste */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-40 h-[1.5px] bg-[#e2e8f0] overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-[#24bcb8] via-[#17326d] to-[#0d1b3e] transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          <span className="text-[9px] tracking-[0.3em] uppercase text-[#94a3b8] font-bold">
            Expérience en cours
          </span>
        </div>
      </div>

      {/* Halo lumineux très subtil en arrière-plan */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#24bcb8] opacity-[0.04] blur-[100px] pointer-events-none" />
    </div>
  )
}
