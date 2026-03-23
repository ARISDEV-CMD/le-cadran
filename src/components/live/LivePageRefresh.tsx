'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

import { subscribeToOrderUpdates, subscribeToSupportUpdates } from '@/lib/live-updates'

type Props = {
  resource: 'order' | 'support'
  intervalMs?: number
}

export default function LivePageRefresh({ resource, intervalMs = 6000 }: Props) {
  const router = useRouter()
  const refreshLockRef = useRef(false)

  const triggerRefresh = useCallback(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    if (refreshLockRef.current) return

    refreshLockRef.current = true
    router.refresh()

    window.setTimeout(() => {
      refreshLockRef.current = false
    }, 700)
  }, [router])

  useEffect(() => {
    const unsubscribe =
      resource === 'order'
        ? subscribeToOrderUpdates(() => triggerRefresh())
        : subscribeToSupportUpdates(() => triggerRefresh())

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerRefresh()
      }
    }

    const interval = window.setInterval(() => {
      triggerRefresh()
    }, intervalMs)

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      unsubscribe()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [intervalMs, resource, triggerRefresh])

  return null
}
