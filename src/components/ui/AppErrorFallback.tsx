'use client'

import Link from 'next/link'
import { useEffect } from 'react'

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

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-4 py-10">
      <div className="w-full max-w-[520px] rounded-[18px] border border-[#d7deec] bg-white px-6 py-8 text-center sm:px-8 sm:py-10">
        <p className="text-[11px] font-black uppercase tracking-[0.26em] text-[#24bcb8]">
          Oups
        </p>
        <h1 className="mt-3 font-playfair text-[2rem] font-bold leading-tight text-[#0d1b3e] sm:text-[2.35rem]">
          Une erreur s&apos;est produite
        </h1>
        <p className="mx-auto mt-4 max-w-[420px] text-sm leading-6 text-[#5c6984] sm:text-[15px]">
          La page a rencontre un probleme inattendu. Tu peux revenir a l&apos;accueil pour continuer la navigation.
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

          {reset ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-[46px] items-center justify-center rounded-[12px] border border-[#d7deec] bg-white px-6 text-sm font-semibold text-[#0d1b3e] transition-colors hover:border-[#24d5d1] hover:bg-[#f8fcff]"
            >
              Reessayer
            </button>
          ) : null}
        </div>
      </div>
    </main>
  )
}
