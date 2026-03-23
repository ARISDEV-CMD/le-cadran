'use client'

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
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0d1b3e]/34 backdrop-blur-[5px]">
      <span className="h-11 w-11 animate-spin rounded-full border-[3px] border-white/30 border-t-white" />
    </div>
  )
}
