'use client'

import { FormEvent, useState } from 'react'
import toast from 'react-hot-toast'
import { Send } from 'lucide-react'
import { DEFAULT_PHONE_COUNTRY, extractDigits, formatNationalPhone, validatePhoneForCountry } from '@/lib/phone'

function formatCameroonLeadPhone(input: string) {
  let digits = extractDigits(input)

  if (digits.startsWith(DEFAULT_PHONE_COUNTRY.dialCode)) {
    digits = digits.slice(DEFAULT_PHONE_COUNTRY.dialCode.length)
  }

  const formatted = formatNationalPhone(DEFAULT_PHONE_COUNTRY, digits)

  return {
    ...formatted,
    display: formatted.formatted ? `${DEFAULT_PHONE_COUNTRY.dialCode} ${formatted.formatted}` : '',
    stored: formatted.formatted ? `${DEFAULT_PHONE_COUNTRY.dialCode} ${formatted.formatted}` : '',
  }
}

export default function FooterLeadCapture() {
  const [phone, setPhone] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const formattedPhone = formatCameroonLeadPhone(phone)
    const validation = validatePhoneForCountry(DEFAULT_PHONE_COUNTRY, formattedPhone.digits)

    if (!validation.isValid) {
      toast.error(validation.message || 'Entre un numero WhatsApp valide')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: formattedPhone.stored,
          source: 'FOOTER_LEAD',
        }),
      })

      if (!response.ok) throw new Error('Lead rejected')

      setPhone('')
      toast.success('Numero enregistre, merci !')
    } catch {
      toast.error("Impossible d'enregistrer le numero")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 flex max-w-sm overflow-hidden rounded-[6px] bg-white">
      <input
        type="tel"
        inputMode="tel"
        value={phone}
        onChange={(event) => setPhone(formatCameroonLeadPhone(event.target.value).display)}
        placeholder="Entrez votre numero : 237 6XX XX XX XX"
        className="min-w-0 flex-1 px-3 py-2.5 text-sm text-[#0d1b3e] outline-none placeholder:text-[#8b97aa]"
        aria-label="Numero WhatsApp"
      />
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-1 bg-[#f5d000] px-3 text-xs font-black text-[#0d1b3e] transition-colors hover:bg-[#ffd82c] disabled:cursor-not-allowed disabled:opacity-70"
      >
        <Send size={13} />
        {isSubmitting ? 'Envoi...' : 'Envoyer'}
      </button>
    </form>
  )
}
