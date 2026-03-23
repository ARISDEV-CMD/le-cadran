import 'server-only'

const typesenseConfig = {
  protocol: process.env.TYPESENSE_PROTOCOL || 'http',
  host: process.env.TYPESENSE_HOST || '',
  port: process.env.TYPESENSE_PORT || '8108',
  apiKey: process.env.TYPESENSE_ADMIN_API_KEY || '',
}

export function isTypesenseConfigured() {
  return Boolean(typesenseConfig.host && typesenseConfig.apiKey)
}

export function getTypesenseCollectionName(name: 'products') {
  if (name === 'products') {
    return process.env.TYPESENSE_COLLECTION_PRODUCTS || 'products'
  }

  return name
}

function getTypesenseBaseUrl() {
  return `${typesenseConfig.protocol}://${typesenseConfig.host}:${typesenseConfig.port}`
}

export async function typesenseFetch(
  path: string,
  init: RequestInit = {}
) {
  if (!isTypesenseConfigured()) {
    throw new Error('Typesense is not configured')
  }

  const headers = new Headers(init.headers)
  headers.set('X-TYPESENSE-API-KEY', typesenseConfig.apiKey)

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${getTypesenseBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  })

  return response
}

export async function typesenseJson<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await typesenseFetch(path, init)

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Typesense request failed (${response.status}): ${body || response.statusText}`)
  }

  return response.json() as Promise<T>
}
