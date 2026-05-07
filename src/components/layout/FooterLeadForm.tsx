'use client'

import Image from 'next/image'
import { FormEvent, useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'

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
      setStatus('error')
    }
  }

  return (
    <div className="overflow-hidden rounded-[22px] border border-[#dfe6f2] bg-white shadow-[0_28px_56px_rgba(13,27,62,0.1)]">
      <div className="grid min-w-0 gap-0 xl:grid-cols-[minmax(0,1.05fr)_320px]">
        {/* <div className="px-6 py-6 xl:px-7 xl:py-7">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#24bcb8]">
            Lead WhatsApp
          </p>
          <h3 className="mt-3 text-[1.7rem] font-extrabold leading-tight text-[#0d1b3e]">
            Recevez nos bons plans et laissez un conseiller vous recontacter rapidement.
          </h3>
          <p className="mt-3 max-w-[34rem] text-sm leading-6 text-[#5c6984]">
            Laissez votre numero WhatsApp pour recevoir nos nouveautes, les offres du
            moment et un accompagnement plus direct pour choisir ou commander.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex w-full items-center gap-3">
            <label htmlFor="footer-lead-phone" className="sr-only">
              Numero WhatsApp
            </label>
            <input
              id="footer-lead-phone"
              type="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                if (status !== 'idle') setStatus('idle')
              }}
              placeholder="Votre numero WhatsApp"
              className="input-luxury h-[48px] min-w-0 flex-1"
              disabled={status === 'loading'}
              aria-label="Numero WhatsApp"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="btn-gold h-[48px] shrink-0 px-5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === 'loading'
                ? <Loader2 size={14} className="animate-spin" />
                : status === 'success'
                  ? 'Envoye'
                  : 'Envoyer'}
            </button>
          </form>

          {status === 'success' ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#effcfb] px-3 py-2 text-[11px] font-semibold text-[#0f8f85]">
              <CheckCircle2 size={14} />
              Numero bien enregistre. Un conseiller peut vous ecrire tres vite.
            </div>
          ) : null}

          {status === 'error' ? (
            <p className="mt-3 text-[11px] font-medium text-[#d14b4b]">
              Impossible d'enregistrer votre numero pour l'instant. Reessayez dans un instant.
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-[#637089]">
            <span>Support WhatsApp</span>
            <span>Offres exclusives</span>
            <span>Reponse rapide</span>
          </div>
        </div> */}

        <div className="relative min-h-[280px] border-t border-[#eef3f8] bg-[linear-gradient(180deg,#f8fbff_0%,#eef4fb_100%)] xl:min-h-full xl:border-l xl:border-t-0">
          <Image
            src="/images/image_lead.png"
            alt="Conseiller Le Cadran tenant un colis de livraison"
            fill
            className="object-contain object-center"
            sizes="(max-width: 1279px) 100vw, 320px"
            priority={false}
          />
        </div>
      </div>
    </div>
  )
}