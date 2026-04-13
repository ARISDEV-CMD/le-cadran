import { NextResponse } from 'next/server'
import { getNavCategoryRoots } from '@/lib/nav-categories'

// GET /api/categories  (public)
export const dynamic = 'force-dynamic'

export async function GET() {
  const roots = await getNavCategoryRoots()
  return NextResponse.json({ roots })
}
