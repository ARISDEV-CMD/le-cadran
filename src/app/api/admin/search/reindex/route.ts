import { timingSafeEqual } from 'crypto'

import { NextRequest, NextResponse } from 'next/server'

import { auth } from '@/lib/auth'
import { isTypesenseConfigured } from '@/lib/typesense/config'
import { rebuildTypesenseProductsIndex } from '@/lib/typesense/products'

function getPresentedReindexToken(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || ''
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i)

  return (
    bearerMatch?.[1]?.trim() ||
    req.headers.get('x-typesense-reindex-token')?.trim() ||
    req.headers.get('x-reindex-token')?.trim() ||
    ''
  )
}

function tokensMatch(expected: string, presented: string) {
  const left = Buffer.from(expected)
  const right = Buffer.from(presented)

  if (left.length !== right.length) return false

  return timingSafeEqual(left, right)
}

async function isAuthorized(req: NextRequest) {
  const session = await auth()

  if (session?.user && ['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return true
  }

  const expectedToken = (process.env.TYPESENSE_REINDEX_TOKEN || '').trim()
  const presentedToken = getPresentedReindexToken(req)

  if (!expectedToken || !presentedToken) return false

  return tokensMatch(expectedToken, presentedToken)
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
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
