'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'
import { logoutAndRedirect } from '@/lib/auth-client'

export default function ProfileForm({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string
  initialPhone: string
  email: string
}) {
  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState(initialPhone)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de mettre à jour le profil')
      toast.success('Profil mis à jour')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur mise à jour du profil')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
          Email
        </label>
        <input value={email} disabled className="input-luxury opacity-70" />
      </div>

      <div>
        <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
          Nom
        </label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="input-luxury" placeholder="Votre nom" />
      </div>

      <div>
        <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
          Téléphone
        </label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-luxury" placeholder="+237 6XX XXX XXX" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button type="submit" disabled={loading} className={cn('btn-gold w-full justify-center', loading && 'opacity-80')}>
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-dark-700 border-t-transparent rounded-full animate-spin" />
              Enregistrement…
            </span>
          ) : (
            'Enregistrer'
          )}
        </button>
        <button
          type="button"
          onClick={() => void logoutAndRedirect('/')}
          className="btn-outline w-full justify-center"
        >
          Se déconnecter
        </button>
      </div>
    </form>
  )
}
