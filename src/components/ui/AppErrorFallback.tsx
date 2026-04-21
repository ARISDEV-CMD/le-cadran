'use client'

import Link from 'next/link'
import { useCallback, useEffect } from 'react'

import error404Animation from '@/animations/lottieflow-404-12-7-000000-easey.json'
import LottieAnimation from '@/components/lottie/LottieAnimation'

type AppErrorFallbackProps = {
  error?: Error & { digest?: string }
  reset?: () => void
}

export function AppErrorFallback({ error, reset }: AppErrorFallbackProps) {
  useEffect(() => {
    if (error) {
      console.error(error)
    }
  }, [error])

  const handleRefresh = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.location.reload()
      return
    }

    reset?.()
  }, [reset])

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(36,188,184,0.08),transparent_32%),linear-gradient(180deg,#f8fbff_0%,#eef3fb_100%)] px-4 py-10">
      <div className="w-full max-w-[560px] rounded-[24px] border border-[#d7deec] bg-white px-6 py-8 text-center shadow-[0_28px_80px_rgba(12,27,61,0.08)] sm:px-8 sm:py-10">
        <div className="mx-auto flex h-[168px] w-[168px] items-center justify-center rounded-full bg-[#f8fbff] ring-1 ring-[#e2e8f0]">
          <LottieAnimation
            animationData={error404Animation}
            loop
            autoplay
            className="h-32 w-32"
          />
        </div>

        <p className="mt-5 text-[11px] font-black uppercase tracking-[0.26em] text-[#24bcb8]">
          Oups
        </p>
        <h1 className="mt-3 font-playfair text-[2rem] font-bold leading-tight text-[#0d1b3e] sm:text-[2.35rem]">
          Une erreur s&apos;est produite
        </h1>
        <p className="mx-auto mt-4 max-w-[420px] text-sm leading-6 text-[#5c6984] sm:text-[15px]">
          La page a rencontre un probleme inattendu. Tu peux actualiser pour relancer proprement la vue ou revenir a l&apos;accueil.
        </p>

        {error?.digest ? (
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7b869d]">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-[46px] items-center justify-center rounded-[12px] bg-[#0d1b3e] px-6 text-sm font-bold text-white transition-colors hover:bg-[#162654]"
          >
            Retour a l&apos;accueil
          </Link>

          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex min-h-[46px] items-center justify-center rounded-[12px] border border-[#b42318] bg-[#c43228] px-6 text-sm font-bold text-white shadow-[0_12px_30px_rgba(180,35,24,0.18)] transition-colors hover:bg-[#a92820]"
          >
            Actualiser
          </button>
        </div>
      </div>
    </main>
  )
}
