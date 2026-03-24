'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRIES,
  PhoneCountry,
  formatInternationalPhone,
  formatNationalPhone,
  getPhoneCountryByIso,
  parseStoredPhone,
  validatePhoneForCountry,
} from '@/lib/phone'
import { cn } from '@/lib/utils'

type PhoneInputMeta = {
  country: PhoneCountry
  international: string
  nationalDigits: string
  isValid: boolean
  message: string
}

export default function PhoneInput({
  value,
  onChange,
  onMetaChange,
  label,
  required = false,
  placeholder,
  shellClassName,
  inputClassName,
  buttonClassName,
  helperClassName,
  helperText,
}: {
  value: string
  onChange: (value: string) => void
  onMetaChange?: (meta: PhoneInputMeta) => void
  label?: string
  required?: boolean
  placeholder?: string
  shellClassName?: string
  inputClassName?: string
  buttonClassName?: string
  helperClassName?: string
  helperText?: string
}) {
  const initial = useMemo(() => parseStoredPhone(value), [value])
  const [country, setCountry] = useState<PhoneCountry>(initial.country)
  const [localValue, setLocalValue] = useState(initial.formattedNational)
  const [open, setOpen] = useState(false)
  const [countryQuery, setCountryQuery] = useState('')
  const shellRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const parsed = parseStoredPhone(value)
    setCountry(parsed.country)
    setLocalValue(parsed.formattedNational)
  }, [value])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (shellRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const filteredCountries = useMemo(() => {
    const query = countryQuery.trim().toLowerCase()
    if (!query) return PHONE_COUNTRIES

    return PHONE_COUNTRIES.filter((item) => {
      const haystack = `${item.name} ${item.iso2} ${item.dialCode}`.toLowerCase()
      return haystack.includes(query)
    })
  }, [countryQuery])

  const emitMeta = (nextCountry: PhoneCountry, nextInput: string) => {
    const validation = validatePhoneForCountry(nextCountry, nextInput)
    onMetaChange?.({
      country: nextCountry,
      international: validation.value,
      nationalDigits: validation.digits,
      isValid: validation.isValid,
      message: validation.message,
    })
  }

  const handleCountrySelect = (iso2: string) => {
    const nextCountry = getPhoneCountryByIso(iso2)
    const nextFormatted = formatInternationalPhone(nextCountry, localValue)
    setCountry(nextCountry)
    setLocalValue(nextFormatted.formatted)
    onChange(nextFormatted.value)
    emitMeta(nextCountry, nextFormatted.digits)
    setCountryQuery('')
    setOpen(false)
  }

  const handlePhoneChange = (input: string) => {
    const internationalPattern = input.trim().startsWith('+')
    const parsed = internationalPattern ? parseStoredPhone(input) : null
    const nextCountry = parsed?.international ? parsed.country : country
    const normalized = internationalPattern ? formatInternationalPhone(nextCountry, parsed?.nationalDigits ?? '') : formatInternationalPhone(country, input)

    if (nextCountry.iso2 !== country.iso2) {
      setCountry(nextCountry)
    }

    setLocalValue(normalized.formatted)
    onChange(normalized.value)
    emitMeta(nextCountry, normalized.digits)
  }

  useEffect(() => {
    emitMeta(country, localValue)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const helper = helperText ?? `${country.name} • Format conseillé : ${country.example}`

  return (
    <div className="space-y-2" ref={shellRef}>
      {label ? (
        <label className="mb-2 block text-xs tracking-widest uppercase text-silver-400 font-sans">
          {label}{required ? ' *' : ''}
        </label>
      ) : null}

      <div className={cn('flex gap-2', shellClassName)}>
        <div className="relative w-[148px] shrink-0 sm:w-[172px]">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className={cn(
              'flex h-full w-full items-center justify-between rounded-[12px] border border-[#d7deec] bg-white px-3 py-3 text-left text-sm text-[#0d1b3e] transition-colors hover:border-[#24bcb8]',
              buttonClassName
            )}
            aria-expanded={open}
            aria-label="Choisir un pays"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="text-base">{country.flag}</span>
              <span className="min-w-0 truncate font-semibold">{country.iso2}</span>
              <span className="text-[#637089]">+{country.dialCode}</span>
            </span>
            <ChevronDown size={16} className={cn('shrink-0 text-[#637089] transition-transform', open && 'rotate-180')} />
          </button>

          {open ? (
            <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-[280px] overflow-hidden rounded-[16px] border border-[#d7deec] bg-white shadow-[0_18px_45px_rgba(11,23,63,0.12)]">
              <div className="border-b border-[#eef2f7] p-3">
                <div className="relative">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7582a5]" />
                  <input
                    value={countryQuery}
                    onChange={(event) => setCountryQuery(event.target.value)}
                    placeholder="Rechercher un pays"
                    className="w-full rounded-[10px] border border-[#d7deec] bg-white py-2.5 pl-9 pr-9 text-sm text-[#0d1b3e] outline-none transition-colors focus:border-[#24bcb8]"
                  />
                  {countryQuery ? (
                    <button
                      type="button"
                      onClick={() => setCountryQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7582a5]"
                      aria-label="Effacer la recherche"
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto py-1">
                {filteredCountries.map((item) => (
                  <button
                    key={item.iso2}
                    type="button"
                    onClick={() => handleCountrySelect(item.iso2)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-[#f8fcff]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="text-lg">{item.flag}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#0d1b3e]">{item.name}</span>
                        <span className="block text-xs text-[#7582a5]">+{item.dialCode} • {item.example}</span>
                      </span>
                    </span>
                    {country.iso2 === item.iso2 ? <Check size={16} className="shrink-0 text-[#0f8f85]" /> : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <input
            type="tel"
            required={required}
            value={localValue}
            onChange={(event) => handlePhoneChange(event.target.value)}
            className={cn(
              'w-full rounded-[12px] border border-[#d7deec] bg-white px-4 py-3 text-sm text-[#0d1b3e] outline-none transition-colors focus:border-[#24bcb8]',
              inputClassName
            )}
            placeholder={placeholder ?? country.example}
            inputMode="numeric"
            autoComplete="tel"
          />
        </div>
      </div>

      <p className={cn('text-[11px] leading-5 text-[#7582a5]', helperClassName)}>{helper}</p>
    </div>
  )
}
