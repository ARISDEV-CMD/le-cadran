'use client'

import { FormEvent, useState } from 'react'
import { Loader2 } from 'lucide-react'

type LeadSubmitStatus = 'idle' | 'loading' | 'success' | 'error'

export default function FooterLeadForm() {
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<LeadSubmitStatus>('idle')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const normalizedPhone = phone.replace(/\s+/g, '').trim()

    if (normalizedPhone.length < 8) {
      setStatus('idle')
      return
    }

    setStatus('loading')

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizedPhone,
          source: 'FOOTER',
        }),
      })

      if (!response.ok) {
        throw new Error('lead_submit_failed')
      }

      setStatus('success')
      setPhone('')
    } catch {
      setStatus('idle')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full items-center gap-3">
      <label htmlFor="footer-lead-phone" className="sr-only">
        Numero WhatsApp
      </label>
      <input
        id="footer-lead-phone"
        type="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        placeholder="Votre numero WhatsApp"
        className="input-luxury h-[46px] min-w-0 flex-1"
        disabled={status === 'loading'}
        aria-label="Numero WhatsApp"
      />
      <button
        type="submit"
        disabled={status === 'loading'}
        className="btn-gold h-[46px] shrink-0 px-5 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {status === 'loading' ? <Loader2 size={14} className="animate-spin" /> : status === 'success' ? 'OK' : 'Envoyer'}
      </button>
    </form>
  )
}
