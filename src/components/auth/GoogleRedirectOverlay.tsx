'use client'

import GoogleSpinLoader from '@/components/lottie/GoogleSpinLoader'

type GoogleRedirectPhase = 'redirecting' | 'chooser' | 'finalizing'

export default function GoogleRedirectOverlay({
  open,
  phase: _phase,
}: {
  open: boolean
  phase: GoogleRedirectPhase
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#081024]/45 backdrop-blur-[2px]">
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-white/8 shadow-[0_18px_50px_rgba(8,16,36,0.22)]">
        <div className="absolute inset-0 rounded-full bg-[#24bcb8]/10 blur-2xl" aria-hidden="true" />
        <GoogleSpinLoader className="relative z-10 h-16 w-16" size={64} />
      </div>
    </div>
  )
}
