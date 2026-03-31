import { Prisma } from '@prisma/client'

import { prisma } from '@/lib/prisma'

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

  cleaned.split(' ').forEach((word) => {
    const token = word.trim()
    if (token.length >= 2) add(token)
  })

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

type FullTextSearchRow = {
  id: string
  total_count: bigint | number
}

export async function searchProductsByPostgres(query: string, limit = 8) {
  const cleaned = query.replace(/\s+/g, ' ').trim()

  if (!cleaned) {
    return { ids: [] as string[], total: 0 }
  }

  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(Math.floor(limit), 50)) : 8
  const rawLikeTerm = `%${cleaned}%`
  const slugLikeTerm = `%${slugLike(cleaned)}%`

  const rows = await prisma.$queryRaw<FullTextSearchRow[]>(Prisma.sql`
    SELECT
      p.id,
      COUNT(*) OVER() AS total_count
    FROM "products" p
    INNER JOIN "categories" c ON c.id = p."categoryId"
    LEFT JOIN "brands" b ON b.id = p."brandId"
    LEFT JOIN "product_tags" pt ON pt."productId" = p.id
    WHERE p."isActive" = true
    GROUP BY p.id, p.name, p.slug, p.description, p.material, p."isFeatured", p."createdAt", b.name, c.name, c.slug
    HAVING (
      setweight(to_tsvector('simple', COALESCE(p.name, '')), 'A') ||
      setweight(to_tsvector('simple', COALESCE(b.name, '')), 'A') ||
      setweight(to_tsvector('simple', COALESCE(c.name, '')), 'B') ||
      setweight(to_tsvector('simple', COALESCE(p.material, '')), 'B') ||
      setweight(to_tsvector('simple', COALESCE(string_agg(DISTINCT pt.tag, ' '), '')), 'B') ||
      setweight(to_tsvector('simple', COALESCE(p.description, '')), 'C')
    ) @@ websearch_to_tsquery('simple', ${cleaned})
    OR p.name ILIKE ${rawLikeTerm}
    OR p.description ILIKE ${rawLikeTerm}
    OR COALESCE(b.name, '') ILIKE ${rawLikeTerm}
    OR c.name ILIKE ${rawLikeTerm}
    OR p.slug ILIKE ${slugLikeTerm}
    OR c.slug ILIKE ${slugLikeTerm}
    ORDER BY
      ts_rank_cd(
        (
          setweight(to_tsvector('simple', COALESCE(p.name, '')), 'A') ||
          setweight(to_tsvector('simple', COALESCE(b.name, '')), 'A') ||
          setweight(to_tsvector('simple', COALESCE(c.name, '')), 'B') ||
          setweight(to_tsvector('simple', COALESCE(p.material, '')), 'B') ||
          setweight(to_tsvector('simple', COALESCE(string_agg(DISTINCT pt.tag, ' '), '')), 'B') ||
          setweight(to_tsvector('simple', COALESCE(p.description, '')), 'C')
        ),
        websearch_to_tsquery('simple', ${cleaned})
      ) DESC,
      p."isFeatured" DESC,
      p."createdAt" DESC
    LIMIT ${safeLimit}
  `)

  return {
    ids: rows.map((row) => row.id),
    total: Number(rows[0]?.total_count ?? 0),
  }
}
