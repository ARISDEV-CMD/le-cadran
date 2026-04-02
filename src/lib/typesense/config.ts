type TypesenseNodeConfig = {
  host: string
  port: number
  protocol: 'http' | 'https'
}

function parseUrlNodeConfig(value: string): TypesenseNodeConfig | null {
  try {
    const parsed = new URL(value)
    const protocol = parsed.protocol === 'https:' ? 'https' : parsed.protocol === 'http:' ? 'http' : null

    if (!protocol || !parsed.hostname) return null

    return {
      host: parsed.hostname,
      port: Number(parsed.port || (protocol === 'https' ? 443 : 80)),
      protocol,
    }
  } catch {
    return null
  }
}

export function getTypesenseNodeConfig(): TypesenseNodeConfig | null {
  const urlConfig = parseUrlNodeConfig((process.env.TYPESENSE_URL || '').trim())
  if (urlConfig) return urlConfig

  const host = (process.env.TYPESENSE_HOST || '').trim()
  if (!host) return null

  const protocol = ((process.env.TYPESENSE_PROTOCOL || 'https').trim().toLowerCase() === 'http' ? 'http' : 'https') as
    | 'http'
    | 'https'
  const fallbackPort = protocol === 'https' ? 443 : 8108
  const parsedPort = Number(process.env.TYPESENSE_PORT || fallbackPort)

  return {
    host,
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : fallbackPort,
    protocol,
  }
}

export function getTypesenseApiKey() {
  return (process.env.TYPESENSE_API_KEY || process.env.TYPESENSE_ADMIN_API_KEY || '').trim()
}

export function getTypesenseProductsCollectionName() {
  return (process.env.TYPESENSE_COLLECTION_PRODUCTS || 'products').trim()
}

export function isTypesenseConfigured() {
  return Boolean(getTypesenseNodeConfig() && getTypesenseApiKey())
}
