import { NextResponse } from 'next/server'

import { auth } from '@/lib/auth'
import { isTypesenseConfigured } from '@/lib/typesense/config'
import { rebuildTypesenseProductsIndex } from '@/lib/typesense/products'

export async function POST() {
  const session = await auth()

  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 403 })
  }

  if (!isTypesenseConfigured()) {
    return NextResponse.json(
      {
        indexed: 0,
        skipped: true,
        engine: 'typesense',
        message: 'Typesense n est pas configure. Ajoutez TYPESENSE_URL ou TYPESENSE_HOST/TYPESENSE_PORT/TYPESENSE_PROTOCOL, ainsi que TYPESENSE_API_KEY.',
      },
      { status: 412 }
    )
  }

  try {
    const result = await rebuildTypesenseProductsIndex()

    return NextResponse.json({
      ...result,
      skipped: false,
      message: 'Index Typesense reconstruit avec succes.',
    })
  } catch (error) {
    return NextResponse.json(
      {
        indexed: 0,
        skipped: false,
        engine: 'typesense',
        error: error instanceof Error ? error.message : 'La reindexation Typesense a echoue.',
      },
      { status: 500 }
    )
  }
}
