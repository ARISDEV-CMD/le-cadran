'use client'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

export default function SettingsForm({
  initial,
}: {
  initial: {
    shopName: string
    whatsapp: string | null
    email: string | null
    address: string | null
    freeShippingThreshold: number
    shippingCost: number
    currency: string
    updatedAtIso: string | null
  }
}) {
  const [shopName, setShopName] = useState(initial.shopName)
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp ?? '')
  const [email, setEmail] = useState(initial.email ?? '')
  const [address, setAddress] = useState(initial.address ?? '')
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(String(initial.freeShippingThreshold ?? 100000))
  const [shippingCost, setShippingCost] = useState(String(initial.shippingCost ?? 3000))
  const [currency, setCurrency] = useState(initial.currency ?? 'XAF')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = shopName.trim()
    if (!name) {
      toast.error('Le nom de la boutique est obligatoire')
      return
    }

    const free = Number(freeShippingThreshold)
    const ship = Number(shippingCost)
    if (!Number.isFinite(free) || free < 0 || !Number.isFinite(ship) || ship < 0) {
      toast.error('Veuillez saisir des montants valides')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: name,
          whatsapp: whatsapp.trim() || null,
          email: email.trim() || null,
          address: address.trim() || null,
          freeShippingThreshold: free,
          shippingCost: ship,
          currency: currency.trim() || 'XAF',
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de sauvegarder les paramètres')
      toast.success('Paramètres enregistrés')
      window.location.reload()
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur paramètres')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Nom de la boutique *
          </label>
          <input
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="input-luxury"
            placeholder="Le Cadran"
          />
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            WhatsApp (optionnel)
          </label>
          <input
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="input-luxury"
            placeholder="+237 6XX XXX XXX"
          />
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Email (optionnel)
          </label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-luxury"
            placeholder="contact@lecadran.cm"
            type="email"
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Adresse (optionnel)
          </label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="input-luxury"
            placeholder="Douala, Cameroun"
          />
        </div>
      </div>

      <div className="border-t border-dark-200 pt-6">
        <h3 className="text-sm font-display text-white mb-4">Livraison</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
              Seuil livraison gratuite
            </label>
            <input
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              className="input-luxury"
              inputMode="numeric"
              placeholder="100000"
            />
          </div>
          <div>
            <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
              Frais de livraison
            </label>
            <input
              value={shippingCost}
              onChange={(e) => setShippingCost(e.target.value)}
              className="input-luxury"
              inputMode="numeric"
              placeholder="3000"
            />
          </div>
          <div>
            <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
              Devise
            </label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-luxury">
              <option value="XAF">XAF</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        {initial.updatedAtIso && (
          <p className="text-[11px] text-silver-600 font-body mt-4">
            Dernière mise à jour: {new Date(initial.updatedAtIso).toLocaleString('fr-FR')}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end">
        <button type="submit" className={cn('btn-gold px-6', loading && 'opacity-80', loading && 'inline-flex items-center gap-2')} disabled={loading}>
          {loading ? <Loading01MotionIcon active className="h-4 w-4 text-dark-700" size={16} /> : null}
          {loading ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

