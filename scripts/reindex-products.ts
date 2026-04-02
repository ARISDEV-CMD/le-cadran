import { loadEnvConfig } from '@next/env'

import { isTypesenseConfigured } from '@/lib/typesense/config'
import { rebuildTypesenseProductsIndex } from '@/lib/typesense/products'

loadEnvConfig(process.cwd())

async function main() {
  if (!isTypesenseConfigured()) {
    throw new Error(
      'Typesense n est pas configure. Ajoutez TYPESENSE_URL ou TYPESENSE_HOST/TYPESENSE_PORT/TYPESENSE_PROTOCOL, ainsi que TYPESENSE_API_KEY.'
    )
  }

  const result = await rebuildTypesenseProductsIndex()
  console.log(JSON.stringify(result, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
