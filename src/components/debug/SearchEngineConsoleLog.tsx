'use client'

import { useEffect } from 'react'

export default function SearchEngineConsoleLog({
  scope,
  source,
  details,
}: {
  scope: string
  source: 'typesense' | 'postgres' | 'prisma'
  details?: Record<string, unknown>
}) {
  useEffect(() => {
    console.info(`[${scope}] Search engine: ${source}`, details ?? {})
  }, [details, scope, source])

  return null
}
