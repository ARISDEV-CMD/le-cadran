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
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-transparent pointer-events-none">
      <GoogleSpinLoader className="h-16 w-16" size={64} />
    </div>
  )
}
