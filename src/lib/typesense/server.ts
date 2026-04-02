import Typesense from 'typesense'
import type TypesenseClient from 'typesense/lib/Typesense/Client'

import { getTypesenseApiKey, getTypesenseNodeConfig, isTypesenseConfigured } from '@/lib/typesense/config'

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
    connectionTimeoutSeconds: 5,
    numRetries: 2,
  })

  return cachedClient
}
