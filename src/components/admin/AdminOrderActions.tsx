'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { CheckCircle, XCircle, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { emitOrderUpdated } from '@/lib/live-updates'

interface AdminOrderActionsProps {
  orderId: string
  status: string
  paymentStatus?: string
  paymentMethod?: string
}

export default function AdminOrderActions({ orderId, status, paymentStatus, paymentMethod }: AdminOrderActionsProps) {
  const [isLoading, setIsLoading] = useState(false)

  const canManage =
    !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(status) &&
    !(status === 'PENDING' && paymentMethod !== 'CASH_ON_DELIVERY' && paymentStatus !== 'PAID')

  if (!canManage) return null

  const updateStatus = async (newStatus: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (res.ok) {
        const updated = await res.json().catch(() => null)
        emitOrderUpdated({
          orderId,
          status: updated?.status ?? newStatus,
          paymentStatus: updated?.paymentStatus,
        })
        toast.success(`Statut mis à jour: ${updated?.status ?? newStatus}`)
      } else {
        toast.error('Erreur lors de la mise à jour')
      }
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex gap-2 mt-4 pt-4 border-t border-dark-200">
      {['PROCESSING', 'CONFIRMED'].includes(status) && (
        <button
          onClick={() => updateStatus('SHIPPED')}
          disabled={isLoading}
          className="flex-1 bg-gold-600 hover:bg-gold-700 text-white text-[10px] tracking-widest uppercase font-bold py-2 px-3 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Truck size={14} />
          Marquer expédiée
        </button>
      )}

      {status === 'SHIPPED' && (
        <button
          onClick={() => updateStatus('DELIVERED')}
          disabled={isLoading}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-[10px] tracking-widest uppercase font-bold py-2 px-3 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <CheckCircle size={14} />
          Confirmer livraison
        </button>
      )}
    </div>
  )
}
