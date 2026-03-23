import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { reindexAllProductsInTypesense } from '@/lib/typesense/products'

export async function POST() {
  const session = await auth()
  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  try {
    const result = await reindexAllProductsInTypesense()
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Erreur lors de la réindexation Typesense' },
      { status: 500 }
    )
  }
}
