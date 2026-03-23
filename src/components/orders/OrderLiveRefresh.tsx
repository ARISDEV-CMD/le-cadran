'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

import { subscribeToOrderUpdates } from '@/lib/live-updates'

type Props = {
  orderId: string
  initialStatus: string
  initialPaymentStatus: string
  refreshMs?: number
}

export default function OrderLiveRefresh({
  orderId,
  initialStatus,
  initialPaymentStatus,
  refreshMs = 4000,
}: Props) {
  const router = useRouter()
  const currentRef = useRef({
    status: initialStatus,
    paymentStatus: initialPaymentStatus,
  })
  const refreshLockRef = useRef(false)

  const queueRefresh = useCallback(
    (nextStatus?: string, nextPaymentStatus?: string) => {
      if (nextStatus) currentRef.current.status = nextStatus
      if (nextPaymentStatus) currentRef.current.paymentStatus = nextPaymentStatus

      if (refreshLockRef.current) return
      refreshLockRef.current = true

      router.refresh()

      window.setTimeout(() => {
        refreshLockRef.current = false
      }, 500)
    },
    [router]
  )

  const refreshFromServer = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        cache: 'no-store',
      })

      if (!res.ok) return

      const data = (await res.json()) as { status?: string; paymentStatus?: string }
      if (!data.status || !data.paymentStatus) return

      if (
        data.status !== currentRef.current.status ||
        data.paymentStatus !== currentRef.current.paymentStatus
      ) {
        queueRefresh(data.status, data.paymentStatus)
      }
    } catch (error) {
      console.error('[ORDER_LIVE_REFRESH]', error)
    }
  }, [orderId, queueRefresh])

  useEffect(() => {
    currentRef.current = {
      status: initialStatus,
      paymentStatus: initialPaymentStatus,
    }
  }, [initialPaymentStatus, initialStatus])

  useEffect(() => {
    void refreshFromServer()

    const unsubscribe = subscribeToOrderUpdates((payload) => {
      if (payload.orderId !== orderId) return

      if (
        payload.status !== currentRef.current.status ||
        (payload.paymentStatus && payload.paymentStatus !== currentRef.current.paymentStatus)
      ) {
        queueRefresh(payload.status, payload.paymentStatus)
      }
    })

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshFromServer()
      }
    }

    const interval = window.setInterval(() => {
      void refreshFromServer()
    }, refreshMs)

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      unsubscribe()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [orderId, queueRefresh, refreshFromServer, refreshMs])

  return null
}
