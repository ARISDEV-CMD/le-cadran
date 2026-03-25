'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { XCircle, Trash2, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { emitOrderUpdated } from '@/lib/live-updates'

interface OrderActionsProps {
  orderId: string
  status: string
  paymentStatus: string
  paymentMethod: string
}

export default function OrderActions({ orderId, status, paymentStatus, paymentMethod }: OrderActionsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const canCancel =
    paymentStatus !== 'PAID' &&
    paymentMethod === 'CASH_ON_DELIVERY' &&
    ['PROCESSING', 'CONFIRMED'].includes(status)

  if (!canCancel) return null

  const handleCancel = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CANCELLED' }),
      })

      if (res.ok) {
        const updated = await res.json().catch(() => null)
        emitOrderUpdated({
          orderId,
          status: updated?.status ?? 'CANCELLED',
          paymentStatus: updated?.paymentStatus,
        })
        toast.success('Commande annulée avec succès')
      } else {
        const err = await res.json()
        toast.error(err.error || "Erreur lors de l'annulation")
      }
    } catch (error) {
      toast.error("Une erreur est survenue")
    } finally {
      setIsLoading(false)
      setShowConfirm(false)
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      {!showConfirm ? (
        <button
          onClick={() => setShowConfirm(true)}
          className="flex items-center justify-center gap-2 w-full py-3 px-4 border border-red-500/30 text-red-500 text-xs tracking-widest uppercase font-bold hover:bg-red-500/5 transition-all"
        >
          <XCircle size={14} />
          Annuler ma commande
        </button>
      ) : (
        <div className="p-4 bg-red-500/10 border border-red-500/30 animate-fade-in">
          <p className="text-xs text-red-400 font-medium mb-3 flex items-center gap-2">
            <AlertTriangle size={14} />
            Êtes-vous sûr de vouloir annuler cette commande ?
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleCancel}
              disabled={isLoading}
              className="flex-1 py-2 bg-red-600 text-white text-[10px] tracking-widest uppercase font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Annulation...' : 'Oui, Annuler'}
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              disabled={isLoading}
              className="flex-1 py-2 bg-dark-400 text-silver-300 text-[10px] tracking-widest uppercase font-bold hover:bg-dark-300 transition-colors"
            >
              Retour
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
