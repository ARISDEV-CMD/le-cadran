export type PhoneCountry = {
  iso2: string
  name: string
  dialCode: string
  flag: string
  example: string
  groups: number[]
  minLength: number
  maxLength: number
  nationalPrefix?: string
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso2: 'CM', name: 'Cameroun', dialCode: '237', flag: '🇨🇲', example: '612 34 56 78', groups: [3, 2, 2, 2], minLength: 9, maxLength: 9, nationalPrefix: '0' },
  { iso2: 'CI', name: "Côte d’Ivoire", dialCode: '225', flag: '🇨🇮', example: '07 12 34 56 78', groups: [2, 2, 2, 2, 2], minLength: 10, maxLength: 10, nationalPrefix: '0' },
  { iso2: 'SN', name: 'Sénégal', dialCode: '221', flag: '🇸🇳', example: '77 123 45 67', groups: [2, 3, 2, 2], minLength: 9, maxLength: 9, nationalPrefix: '0' },
  { iso2: 'GA', name: 'Gabon', dialCode: '241', flag: '🇬🇦', example: '06 12 34 56', groups: [2, 2, 2, 2], minLength: 8, maxLength: 8, nationalPrefix: '0' },
  { iso2: 'CG', name: 'Congo', dialCode: '242', flag: '🇨🇬', example: '06 123 45 67', groups: [2, 3, 2, 2], minLength: 9, maxLength: 9, nationalPrefix: '0' },
  { iso2: 'CD', name: 'RD Congo', dialCode: '243', flag: '🇨🇩', example: '081 234 5678', groups: [3, 3, 4], minLength: 9, maxLength: 10, nationalPrefix: '0' },
  { iso2: 'NG', name: 'Nigeria', dialCode: '234', flag: '🇳🇬', example: '0802 123 4567', groups: [4, 3, 4], minLength: 10, maxLength: 10, nationalPrefix: '0' },
  { iso2: 'GH', name: 'Ghana', dialCode: '233', flag: '🇬🇭', example: '024 123 4567', groups: [3, 3, 4], minLength: 9, maxLength: 9, nationalPrefix: '0' },
  { iso2: 'BJ', name: 'Bénin', dialCode: '229', flag: '🇧🇯', example: '01 90 12 34 56', groups: [2, 2, 2, 2, 2], minLength: 8, maxLength: 10, nationalPrefix: '0' },
  { iso2: 'TG', name: 'Togo', dialCode: '228', flag: '🇹🇬', example: '90 12 34 56', groups: [2, 2, 2, 2], minLength: 8, maxLength: 8, nationalPrefix: '0' },
  { iso2: 'FR', name: 'France', dialCode: '33', flag: '🇫🇷', example: '06 12 34 56 78', groups: [2, 2, 2, 2, 2], minLength: 9, maxLength: 9, nationalPrefix: '0' },
  { iso2: 'BE', name: 'Belgique', dialCode: '32', flag: '🇧🇪', example: '0470 12 34 56', groups: [4, 2, 2, 2], minLength: 8, maxLength: 9, nationalPrefix: '0' },
]

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0]

function chunkByGroups(value: string, groups: number[]) {
  const parts: string[] = []
  let index = 0

  for (const size of groups) {
    if (index >= value.length) break
    parts.push(value.slice(index, index + size))
    index += size
  }

  if (index < value.length) {
    parts.push(value.slice(index))
  }

  return parts.filter(Boolean).join(' ')
}

export function getPhoneCountryByIso(iso2: string | null | undefined) {
  if (!iso2) return DEFAULT_PHONE_COUNTRY
  return PHONE_COUNTRIES.find((country) => country.iso2 === iso2.toUpperCase()) ?? DEFAULT_PHONE_COUNTRY
}

export function extractDigits(value: string | null | undefined) {
  return (value ?? '').replace(/\D/g, '')
}

export function formatNationalPhone(country: PhoneCountry, input: string) {
  let digits = extractDigits(input)

  if (country.nationalPrefix && digits.startsWith(country.nationalPrefix)) {
    digits = digits.slice(country.nationalPrefix.length)
  }

  digits = digits.slice(0, country.maxLength)

  return {
    digits,
    formatted: chunkByGroups(digits, country.groups),
  }
}

export function formatInternationalPhone(country: PhoneCountry, input: string) {
  const normalized = formatNationalPhone(country, input)

  if (!normalized.digits) {
    return {
      ...normalized,
      value: '',
    }
  }

  return {
    ...normalized,
    value: `+${country.dialCode} ${normalized.formatted}`.trim(),
  }
}

export function findCountryFromPhone(value: string | null | undefined) {
  const digits = extractDigits(value)
  const matched = [...PHONE_COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length).find((country) => digits.startsWith(country.dialCode))

  if (!matched) {
    return {
      country: DEFAULT_PHONE_COUNTRY,
      nationalDigits: digits,
    }
  }

  return {
    country: matched,
    nationalDigits: digits.slice(matched.dialCode.length),
  }
}

export function parseStoredPhone(value: string | null | undefined) {
  if (!value) {
    return {
      country: DEFAULT_PHONE_COUNTRY,
      nationalDigits: '',
      formattedNational: '',
      international: '',
    }
  }

  const { country, nationalDigits } = findCountryFromPhone(value)
  const formatted = formatInternationalPhone(country, nationalDigits)

  return {
    country,
    nationalDigits: formatted.digits,
    formattedNational: formatted.formatted,
    international: formatted.value,
  }
}

export function validatePhoneForCountry(country: PhoneCountry, input: string) {
  const normalized = formatInternationalPhone(country, input)

  if (!normalized.digits) {
    return {
      ...normalized,
      isValid: false,
      message: 'Ajoutez un numéro de téléphone.',
    }
  }

  if (normalized.digits.length < country.minLength || normalized.digits.length > country.maxLength) {
    return {
      ...normalized,
      isValid: false,
      message: `Le numéro doit contenir ${country.minLength === country.maxLength ? `${country.minLength}` : `entre ${country.minLength} et ${country.maxLength}`} chiffres pour ${country.name}.`,
    }
  }

  if (/^(\d)\1+$/.test(normalized.digits)) {
    return {
      ...normalized,
      isValid: false,
      message: 'Le numéro saisi ne semble pas valide.',
    }
  }

  return {
    ...normalized,
    isValid: true,
    message: '',
  }
}
