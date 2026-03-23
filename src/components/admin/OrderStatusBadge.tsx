'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, cn } from '@/lib/utils'
import { emitOrderUpdated, subscribeToOrderUpdates } from '@/lib/live-updates'

const TRANSITIONS: Record<string, string[]> = {
  PENDING:    ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:  ['PROCESSING', 'DELIVERED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED:    ['DELIVERED'],
  DELIVERED:  [],
  CANCELLED:  ['REFUNDED'],
  REFUNDED:   [],
}

interface Props {
  orderId:       string
  currentStatus: string
}

export default function OrderStatusBadge({ orderId, currentStatus }: Props) {
  const [status,    setStatus]    = useState(currentStatus)
  const [isLoading, setIsLoading] = useState(false)
  const [showMenu,  setShowMenu]  = useState(false)

  const nextStatuses = TRANSITIONS[status] ?? []

  useEffect(() => {
    setStatus(currentStatus)
  }, [currentStatus])

  useEffect(() => {
    const unsubscribe = subscribeToOrderUpdates((payload) => {
      if (payload.orderId !== orderId || !payload.status) return
      setStatus(payload.status)
    })

    return unsubscribe
  }, [orderId])

  const updateStatus = async (newStatus: string) => {
    setIsLoading(true)
    setShowMenu(false)
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        const updated = await res.json().catch(() => null)
        const nextStatus = updated?.status ?? newStatus
        setStatus(nextStatus)
        emitOrderUpdated({
          orderId,
          status: nextStatus,
          paymentStatus: updated?.paymentStatus,
        })
        toast.success(`Statut mis à jour: ${ORDER_STATUS_LABELS[newStatus]}`)
      } else {
        toast.error('Erreur mise à jour du statut')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => nextStatuses.length > 0 && setShowMenu(!showMenu)}
        disabled={isLoading || nextStatuses.length === 0}
        className={cn(
          'text-[10px] px-2 py-0.5 uppercase tracking-widest transition-opacity',
          ORDER_STATUS_COLORS[status],
          nextStatuses.length > 0 && 'cursor-pointer hover:opacity-80',
          isLoading && 'opacity-50'
        )}
      >
        {ORDER_STATUS_LABELS[status]}
        {nextStatuses.length > 0 && ' ▾'}
      </button>

      {showMenu && (
        <div className="absolute top-full left-0 mt-1 bg-dark-400 border border-dark-200 z-10 min-w-max shadow-luxury">
          {nextStatuses.map((s) => (
            <button
              key={s}
              onClick={() => updateStatus(s)}
              className="w-full text-left px-3 py-2 text-[10px] tracking-widest uppercase text-silver-300 hover:text-white hover:bg-dark-300 transition-colors"
            >
              → {ORDER_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
