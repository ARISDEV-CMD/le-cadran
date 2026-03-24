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
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/18 shadow-[0_18px_45px_rgba(8,18,54,0.22)] backdrop-blur-[6px]">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/92">
          <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#24bcb8]/25 border-t-[#24bcb8]" />
        </div>
      </div>
    </div>
  )
}
