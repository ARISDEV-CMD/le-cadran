'use client'

import { useEffect, useState } from 'react'

import WatchLoader from '@/components/lottie/WatchLoader'
import { cn } from '@/lib/utils'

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
      const eased = 95 * (1 - Math.exp(-elapsed / 1500))
      setProgress((current) => Math.max(current, eased))
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f4f7fb] animate-fade-in',
        className
      )}
      role="status"
      aria-live="polite"
    >
      {/* <div className="flex flex-col items-center gap-7">
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-gold-cadran">
            Boutique
          </span>
          <h2 className="font-playfair text-3xl uppercase tracking-[0.2em] text-[#0d1b3e] sm:text-4xl">
            Le Cadran
          </h2>
        </div>

        <div className="flex flex-col items-center gap-4">
          

          <div className="relative h-[1.5px] w-40 overflow-hidden bg-[#e2e8f0]">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-gold-cadran via-[#c9a84c] to-[#0d1b3e] transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="text-center">
            <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#94a3b8]">
              Experience en cours
            </span>
            <p className="mt-2 text-[12px] text-[#637089]">
              Les selections prennent forme...
            </p>
          </div>
        </div>
      </div> */}
        <WatchLoader className="h-20 w-20" glow />
      <div
        className="pointer-events-none fixed left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 bg-[#d4af37] opacity-[0.05] blur-[100px]"
        aria-hidden="true"
      />
    </div>
  )
}