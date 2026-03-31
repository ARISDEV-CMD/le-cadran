export const COOKIE_CONSENT_STORAGE_KEY = 'cookie_consent'
export const COOKIE_CONSENT_ANONYMOUS_ID_KEY = 'cookie_consent_anonymous_id'
export const COOKIE_CONSENT_VERSION = '1.0'
export const COOKIE_CONSENT_MAX_AGE_MONTHS = 13
export const COOKIE_CONSENT_REPROMPT_AFTER_MS = 24 * 60 * 60 * 1000

export type CookieConsentCategories = {
  analytics: boolean
  marketing: boolean
  personalization: boolean
}

export type CookieConsentRecord = CookieConsentCategories & {
  date: string
  version: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isCookieConsentRecord(value: unknown): value is CookieConsentRecord {
  if (!isRecord(value)) return false

  return (
    typeof value.analytics === 'boolean' &&
    typeof value.marketing === 'boolean' &&
    typeof value.personalization === 'boolean' &&
    typeof value.date === 'string' &&
    typeof value.version === 'string'
  )
}

export function isCookieConsentExpired(consent: CookieConsentRecord): boolean {
  if (consent.version !== COOKIE_CONSENT_VERSION) return true

  const savedAt = new Date(consent.date)
  if (Number.isNaN(savedAt.valueOf())) return true

  const expiresAt = new Date(savedAt)
  expiresAt.setMonth(expiresAt.getMonth() + COOKIE_CONSENT_MAX_AGE_MONTHS)
  return Date.now() > expiresAt.getTime()
}

export function shouldReopenCookieConsent(
  consent: CookieConsentRecord,
  now: Date = new Date()
): boolean {
  const savedAt = new Date(consent.date)
  if (Number.isNaN(savedAt.valueOf())) return true

  return now.getTime() - savedAt.getTime() >= COOKIE_CONSENT_REPROMPT_AFTER_MS
}

function setConsentCookie(consent: CookieConsentRecord) {
  const savedAt = new Date(consent.date)
  const expiresAt = new Date(savedAt)
  expiresAt.setMonth(expiresAt.getMonth() + COOKIE_CONSENT_MAX_AGE_MONTHS)

  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''

  document.cookie = `${COOKIE_CONSENT_STORAGE_KEY}=${encodeURIComponent(
    JSON.stringify(consent)
  )}; Expires=${expiresAt.toUTCString()}; Path=/; SameSite=Lax${secure}`
}

function getConsentCookie(): CookieConsentRecord | null {
  if (typeof document === 'undefined') return null
  const cookies = document.cookie.split(';').map((c) => c.trim())
  const raw = cookies.find((c) => c.startsWith(`${COOKIE_CONSENT_STORAGE_KEY}=`))
  if (!raw) return null

  try {
    const encoded = raw.slice(COOKIE_CONSENT_STORAGE_KEY.length + 1)
    const parsed = JSON.parse(decodeURIComponent(encoded)) as unknown
    return isCookieConsentRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function loadCookieConsent(): CookieConsentRecord | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)
    if (!raw) {
      const fromCookie = getConsentCookie()
      if (!fromCookie) return null
      if (isCookieConsentExpired(fromCookie)) {
        clearCookieConsent()
        return null
      }
      return fromCookie
    }

    const parsed = JSON.parse(raw) as unknown
    if (!isCookieConsentRecord(parsed)) return null
    if (isCookieConsentExpired(parsed)) {
      clearCookieConsent()
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveCookieConsent(consent: CookieConsentRecord) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent))
  } catch {
    setConsentCookie(consent)
  }
}

export function clearCookieConsent() {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY)
  } catch {}

  document.cookie = `${COOKIE_CONSENT_STORAGE_KEY}=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; SameSite=Lax`
}

export function createCookieConsent(
  categories: CookieConsentCategories,
  now: Date = new Date()
): CookieConsentRecord {
  return {
    ...categories,
    date: now.toISOString(),
    version: COOKIE_CONSENT_VERSION,
  }
}

function generateAnonymousId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `lc_${Date.now().toString(16)}_${Math.random().toString(16).slice(2)}`
}

export function getOrCreateCookieConsentAnonymousId(): string {
  if (typeof window === 'undefined') return generateAnonymousId()

  try {
    const existing = window.localStorage.getItem(COOKIE_CONSENT_ANONYMOUS_ID_KEY)
    if (existing) return existing
  } catch {}

  const nextId = generateAnonymousId()

  try {
    window.localStorage.setItem(COOKIE_CONSENT_ANONYMOUS_ID_KEY, nextId)
  } catch {}

  return nextId
}
