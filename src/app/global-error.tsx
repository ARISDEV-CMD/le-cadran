'use client'

import './globals.css'

import { AppErrorFallback } from '@/components/ui/AppErrorFallback'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="fr">
      <body className="theme-light">
        <AppErrorFallback error={error} reset={reset} />
      </body>
    </html>
  )
}
