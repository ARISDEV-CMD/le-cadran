import { unstable_cache } from 'next/cache'

import { buildCategoryTree, type CategoryTreeNode } from '@/lib/category-tree'
import { prisma } from '@/lib/prisma'

export type NavCategoryNode = CategoryTreeNode

export const getNavCategoryRoots = unstable_cache(async () => {
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true, order: true },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
  })

  return buildCategoryTree(categories)
}, ['nav-categories'], { revalidate: 3600, tags: ['categories'] })
