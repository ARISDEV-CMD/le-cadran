import { Prisma } from '@prisma/client'

function slugLike(term: string) {
  return term
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildSearchTerms(query: string) {
  const cleaned = query.replace(/\s+/g, ' ').trim()
  const terms = new Set<string>()

  if (!cleaned) return []

  const add = (value: string) => {
    const next = value.replace(/\s+/g, ' ').trim()
    if (next) terms.add(next)
  }

  add(cleaned)
  add(cleaned.replace(/-/g, ' '))
  add(cleaned.replace(/\s+/g, '-'))

  const lower = cleaned.toLowerCase()

  if (lower.endsWith('oux')) add(cleaned.slice(0, -1))
  if (lower.endsWith('ou')) add(`${cleaned}x`)
  if (lower.endsWith('s')) add(cleaned.slice(0, -1))
  else add(`${cleaned}s`)

  return Array.from(terms)
}

export function buildProductSearchOr(query: string): Prisma.ProductWhereInput[] {
  const terms = buildSearchTerms(query)

  return terms.flatMap((term) => {
    const slugTerm = slugLike(term)

    return [
      { name: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { brand: { name: { contains: term, mode: 'insensitive' } } },
      { category: { name: { contains: term, mode: 'insensitive' } } },
      { tags: { some: { tag: { contains: term, mode: 'insensitive' } } } },
      { material: { contains: term, mode: 'insensitive' } },
      ...(slugTerm
        ? [
            { slug: { contains: slugTerm, mode: 'insensitive' as const } },
            { category: { slug: { contains: slugTerm, mode: 'insensitive' as const } } },
          ]
        : []),
    ]
  })
}
