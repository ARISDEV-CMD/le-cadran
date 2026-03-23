import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type CategoryNode = {
  id: string
  name: string
  slug: string
  parentId: string | null
  order: number
  children: CategoryNode[]
}

function sortTree(nodes: CategoryNode[]) {
  nodes.sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name, 'fr'))
  for (const n of nodes) {
    if (n.children.length) sortTree(n.children)
  }
}

// GET /api/categories  (public)
export async function GET() {
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true, order: true },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
  })

  const byId = new Map<string, CategoryNode>()
  const nodes: CategoryNode[] = categories.map((c) => ({
    ...c,
    children: [],
  }))

  for (const n of nodes) byId.set(n.id, n)

  const roots: CategoryNode[] = []
  for (const n of nodes) {
    if (n.parentId && n.parentId !== n.id) {
      const parent = byId.get(n.parentId)
      if (parent) parent.children.push(n)
      else roots.push(n)
    } else {
      roots.push(n)
    }
  }

  sortTree(roots)

  return NextResponse.json({ roots })
}

