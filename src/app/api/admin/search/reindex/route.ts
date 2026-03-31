import { NextResponse } from 'next/server'

import { auth } from '@/lib/auth'

export async function POST() {
  const session = await auth()

  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 403 })
  }

  return NextResponse.json({
    indexed: 0,
    skipped: true,
    engine: 'postgres',
    message: 'La recherche PostgreSQL est disponible sans reindexation externe.',
  })
}
