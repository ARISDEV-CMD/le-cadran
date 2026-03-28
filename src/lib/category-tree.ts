export type CategoryTreeRow = {
  id: string
  parentId: string | null
  slug: string
}

export type OrderedCategoryTreeRow = CategoryTreeRow & {
  name: string
  order: number
}

export type CategoryTreeNode = OrderedCategoryTreeRow & {
  children: CategoryTreeNode[]
}

export function getDescendantCategoryIds(categories: CategoryTreeRow[], slug: string) {
  const target = categories.find((c) => c.slug === slug)
  if (!target) return null

  const childrenByParent = new Map<string, string[]>()
  for (const c of categories) {
    if (!c.parentId) continue
    const arr = childrenByParent.get(c.parentId)
    if (arr) arr.push(c.id)
    else childrenByParent.set(c.parentId, [c.id])
  }

  const ids: string[] = []
  const visited = new Set<string>()
  const stack = [target.id]
  while (stack.length > 0) {
    const id = stack.pop()!
    if (visited.has(id)) continue
    visited.add(id)
    ids.push(id)
    const children = childrenByParent.get(id)
    if (children?.length) stack.push(...children)
  }

  return ids
}

function sortCategoryTree(nodes: CategoryTreeNode[]) {
  nodes.sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name, 'fr'))
  for (const node of nodes) {
    if (node.children.length > 0) sortCategoryTree(node.children)
  }
}

export function buildCategoryTree(categories: OrderedCategoryTreeRow[]) {
  const byId = new Map<string, CategoryTreeNode>()
  const nodes: CategoryTreeNode[] = categories.map((category) => ({
    ...category,
    children: [],
  }))

  for (const node of nodes) {
    byId.set(node.id, node)
  }

  const roots: CategoryTreeNode[] = []
  for (const node of nodes) {
    if (node.parentId && node.parentId !== node.id) {
      const parent = byId.get(node.parentId)
      if (parent) parent.children.push(node)
      else roots.push(node)
    } else {
      roots.push(node)
    }
  }

  sortCategoryTree(roots)
  return roots
}
