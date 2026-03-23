export type CategoryTreeRow = {
  id: string
  parentId: string | null
  slug: string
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
