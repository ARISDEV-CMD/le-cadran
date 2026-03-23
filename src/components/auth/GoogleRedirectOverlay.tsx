'use client'

type GoogleRedirectPhase = 'redirecting' | 'chooser' | 'finalizing'

const PHASE_COPY: Record<GoogleRedirectPhase, { title: string; body: string }> = {
  redirecting: {
    title: 'Ouverture de Google…',
    body: 'Nous préparons votre connexion sécurisée. La page Google va s’ouvrir dans un instant.',
  },
  chooser: {
    title: 'Choisissez votre compte Google',
    body: 'Si plusieurs comptes apparaissent, sélectionnez celui à utiliser pour finaliser la connexion.',
  },
  finalizing: {
    title: 'Finalisation de la connexion…',
    body: 'Google répond un peu plus lentement que prévu, mais le processus continue normalement.',
  },
}

export default function GoogleRedirectOverlay({
  open,
  phase,
}: {
  open: boolean
  phase: GoogleRedirectPhase
}) {
  if (!open) return null

  const copy = PHASE_COPY[phase]

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0d1b3e]/55 px-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-[20px] border border-[#dfe6f2] bg-white p-6 text-center shadow-[0_30px_90px_rgba(11,23,63,0.24)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#effdfc]">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#24bcb8]/25 border-t-[#24bcb8]" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-[#0d1b3e]">{copy.title}</h2>
        <p className="mt-2 text-sm leading-6 text-[#637089]">{copy.body}</p>
      </div>
    </div>
  )
}
