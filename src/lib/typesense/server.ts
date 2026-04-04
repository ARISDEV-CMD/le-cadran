import Typesense from 'typesense'
import type TypesenseClient from 'typesense/lib/Typesense/Client'

import {
  getTypesenseApiKey,
  getTypesenseConnectionTimeoutSeconds,
  getTypesenseNodeConfig,
  getTypesenseNumRetries,
  isTypesenseConfigured,
} from '@/lib/typesense/config'

let cachedClient: TypesenseClient | null = null

export function getTypesenseClient() {
  if (!isTypesenseConfigured()) return null
  if (cachedClient) return cachedClient

  const node = getTypesenseNodeConfig()
  const apiKey = getTypesenseApiKey()

  if (!node || !apiKey) return null

  cachedClient = new Typesense.Client({
    nodes: [node],
    apiKey,
    connectionTimeoutSeconds: getTypesenseConnectionTimeoutSeconds(),
    numRetries: getTypesenseNumRetries(),
  })

  return cachedClient
}
