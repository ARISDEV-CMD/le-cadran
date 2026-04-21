'use client'

import BellRingMotionIcon from '@/components/lottie/BellRingMotionIcon'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'
import { syncPushDeviceWithReason } from '@/lib/push-client'

type PushTestState = {
  tokens: number
  successCount: number
  failureCount: number
} | null

export default function PushTestPanel() {
  const [title, setTitle] = useState('Test push • Le Cadran')
  const [body, setBody] = useState('Si vous voyez cette notification, le flux push fonctionne correctement.')
  const [url, setUrl] = useState('/admin/settings')
  const [loading, setLoading] = useState(false)
  const [lastResult, setLastResult] = useState<PushTestState>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()

    setLoading(true)
    try {
      const sync = await syncPushDeviceWithReason('manual_test')
      if (!sync.ok) {
        if (sync.reason === 'permission_denied') {
          throw new Error('Les notifications sont refusées sur ce navigateur.')
        }
        if (sync.reason === 'unsupported') {
          throw new Error('Ce navigateur ne supporte pas les notifications push.')
        }
        if (sync.reason === 'invalid_vapid_key') {
          throw new Error(sync.error || 'La clé VAPID Firebase est invalide.')
        }
        if (sync.reason === 'token_unavailable') {
          throw new Error('Le token push n’a pas pu être généré pour cet appareil.')
        }
        throw new Error(sync.error || 'Impossible de synchroniser cet appareil')
      }

      const response = await fetch('/api/admin/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          url: url.trim(),
        }),
      })

      const data = await response.json().catch(() => null)
      setLastResult(data?.result ?? null)

      if (!response.ok) {
        throw new Error(data?.error || 'Impossible d’envoyer la notification de test')
      }

      toast.success(data?.message || 'Notification de test envoyée')
    } catch (error: any) {
      toast.error(error?.message || 'Impossible d’envoyer la notification de test')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-dark-500 border border-dark-200 p-6">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 border border-gold-500/25 bg-dark-400 flex items-center justify-center text-gold-500 shrink-0">
          <BellRingMotionIcon active className="h-[18px] w-[18px]" size={18} tone="gold" />
        </div>
        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 font-sans">Notifications push</p>
          <h2 className="text-lg font-display text-white mt-1">Test rapide sur cet appareil</h2>
          <p className="text-sm text-silver-500 font-body mt-2 max-w-2xl">
            Envoie une notification FCM au compte admin actuellement connecté. Si aucun appareil n’est enregistré,
            autorisez d’abord les notifications puis rechargez cette page.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
              Titre
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="input-luxury"
              placeholder="Test push • Le Cadran"
              maxLength={80}
            />
          </div>

          <div>
            <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
              URL d’ouverture
            </label>
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className="input-luxury"
              placeholder="/admin/settings"
              maxLength={500}
            />
          </div>
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Message
          </label>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="input-luxury min-h-[110px] resize-y"
            placeholder="Si vous voyez cette notification, le flux push fonctionne correctement."
            maxLength={200}
          />
        </div>

        {lastResult && (
          <div className="border border-dark-200 bg-dark-600 px-4 py-3 text-sm text-silver-300 font-body">
            <span className="text-white">{lastResult.successCount}</span> envoi(x) réussi(s) sur{' '}
            <span className="text-white">{lastResult.tokens}</span> appareil(s)
            {lastResult.failureCount > 0 && (
              <span className="text-silver-500"> • {lastResult.failureCount} échec(s)</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-end">
          <button type="submit" className={cn('btn-gold px-6', loading && 'opacity-80', loading && 'inline-flex items-center gap-2')} disabled={loading}>
            {loading ? <Loading01MotionIcon active className="h-4 w-4 text-dark-700" size={16} /> : null}
            {loading ? 'Envoi…' : 'Envoyer une notification test'}
          </button>
        </div>
      </form>
    </div>
  )
}
