'use client'

import GoogleSpinLoader from '@/components/lottie/GoogleSpinLoader'

type GoogleRedirectPhase = 'redirecting' | 'chooser' | 'finalizing'

export default function GoogleRedirectOverlay({
  open,
  phase,
}: {
  open: boolean
  phase: GoogleRedirectPhase
}) {
  if (!open) return null

  const message =
    phase === 'chooser'
      ? 'Ouverture de Google...'
      : phase === 'finalizing'
        ? 'Finalisation de votre espace...'
        : 'Redirection securisee...'

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0d1b3e]/34 px-4 backdrop-blur-[5px]">
      <div className="w-full max-w-xs rounded-[24px] border border-white/35 bg-white/94 px-6 py-6 text-center shadow-[0_28px_70px_rgba(8,18,54,0.22)]">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#d7deec] bg-[#fcfdff] shadow-[0_18px_45px_rgba(13,27,62,0.08)]">
          <GoogleSpinLoader className="h-16 w-16" size={64} />
        </div>

        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.24em] text-[#24bcb8]">
          Le Cadran
        </p>
        <p className="mt-2 text-sm font-semibold text-[#0d1b3e]">{message}</p>
      </div>
    </div>
  )
}
