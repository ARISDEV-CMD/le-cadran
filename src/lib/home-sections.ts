export const HOME_SELECTION_TAG = 'home-selection'
export const HOME_SPOTLIGHT_TAG = 'home-spotlight'
export const STOREFRONT_BLOCK_QUERY_PARAM = 'bloc'

const HOME_SECTION_TAGS = new Set([HOME_SELECTION_TAG, HOME_SPOTLIGHT_TAG])

export type StorefrontPlacementKey =
  | 'featured'
  | 'promo'
  | 'selection'
  | 'spotlight'
  | 'topSelling'
  | 'latest'

export type StorefrontPlacementDefinition = {
  key: StorefrontPlacementKey
  title: string
  adminLabel: string
  mode: 'manual' | 'automatic'
  rule: string
  details: string
}

export const STOREFRONT_PLACEMENT_DEFINITIONS: StorefrontPlacementDefinition[] = [
  {
    key: 'featured',
    title: 'Les produits vedettes',
    adminLabel: 'Bloc homepage · Les produits vedettes',
    mode: 'automatic',
    rule: 'Produit actif + option "Mis en avant" active.',
    details: 'La homepage récupère les produits avec isActive=true et isFeatured=true, triés par création récente.',
  },
  {
    key: 'promo',
    title: 'Nos offres du moment',
    adminLabel: 'Bloc homepage · Nos offres du moment',
    mode: 'automatic',
    rule: 'Produit actif + prix barré renseigné.',
    details: 'La homepage récupère les produits actifs avec un comparePrice défini pour alimenter la zone promo.',
  },
  {
    key: 'selection',
    title: 'Notre sélection maison',
    adminLabel: 'Bloc homepage · Notre sélection maison',
    mode: 'manual',
    rule: 'Produit actif + placement éditorial "Sélection maison" coché.',
    details: `La homepage récupère les produits taggés ${HOME_SELECTION_TAG} pour cette zone éditoriale.`,
  },
  {
    key: 'spotlight',
    title: 'À la une',
    adminLabel: 'Bloc homepage · À la une',
    mode: 'manual',
    rule: 'Produit actif + placement éditorial "À la une" coché.',
    details: `La homepage récupère les produits taggés ${HOME_SPOTLIGHT_TAG} pour ce bloc de mise en lumière.`,
  },
  {
    key: 'topSelling',
    title: 'Nos top ventes',
    adminLabel: 'Bloc homepage · Nos top ventes',
    mode: 'automatic',
    rule: 'Bloc calculé après des commandes confirmées, en préparation, expédiées ou livrées.',
    details: 'Ce placement ne se force pas manuellement : il dépend du volume de ventes du produit.',
  },
  {
    key: 'latest',
    title: 'Le choix du moment',
    adminLabel: 'Bloc homepage · Le choix du moment',
    mode: 'automatic',
    rule: 'Bloc alimenté par les produits actifs les plus récents.',
    details: 'Les créations les plus récentes servent de renfort dans le hero et certains modules secondaires.',
  },
]

export function isStorefrontPlacementKey(value: string | null | undefined): value is StorefrontPlacementKey {
  return STOREFRONT_PLACEMENT_DEFINITIONS.some((placement) => placement.key === value)
}

export function getStorefrontPlacementDefinition(key: string | null | undefined) {
  if (!isStorefrontPlacementKey(key)) return null
  return STOREFRONT_PLACEMENT_DEFINITIONS.find((placement) => placement.key === key) ?? null
}

export function buildStorefrontBlockCatalogueHref(block: StorefrontPlacementKey) {
  const params = new URLSearchParams()
  params.set(STOREFRONT_BLOCK_QUERY_PARAM, block)
  params.set('page', '1')
  return `/catalogue?${params.toString()}`
}

export function buildProductHrefWithStorefrontBlock(
  slug: string,
  block?: StorefrontPlacementKey | null
) {
  if (!block) return `/shop/products/${slug}`

  const params = new URLSearchParams()
  params.set(STOREFRONT_BLOCK_QUERY_PARAM, block)
  return `/shop/products/${slug}?${params.toString()}`
}

type TagLike = string | { tag?: string | null } | null | undefined

function normalizeTag(input: TagLike) {
  if (typeof input === 'string') return input.trim()
  if (typeof input?.tag === 'string') return input.tag.trim()
  return ''
}

export function hasHomeSectionTag(tags: TagLike[] | null | undefined, target: string) {
  return Array.isArray(tags) && tags.some((tag) => normalizeTag(tag) === target)
}

export function filterOutHomeSectionTags(tags: TagLike[] | null | undefined) {
  if (!Array.isArray(tags)) return []

  return tags
    .map(normalizeTag)
    .filter((tag) => tag.length > 0 && !HOME_SECTION_TAGS.has(tag))
}

export function mergeHomeSectionTags(
  tags: TagLike[] | null | undefined,
  placements: { selection: boolean; spotlight: boolean }
) {
  const merged = new Set(filterOutHomeSectionTags(tags))

  if (placements.selection) merged.add(HOME_SELECTION_TAG)
  if (placements.spotlight) merged.add(HOME_SPOTLIGHT_TAG)

  return [...merged]
}

export function inferPrimaryStorefrontBlock(input: {
  comparePrice?: number | null
  isFeatured?: boolean | null
  tags?: TagLike[] | null | undefined
}) {
  if (hasHomeSectionTag(input.tags, HOME_SELECTION_TAG)) return 'selection' as const
  if (hasHomeSectionTag(input.tags, HOME_SPOTLIGHT_TAG)) return 'spotlight' as const
  if (input.comparePrice !== null && input.comparePrice !== undefined) return 'promo' as const
  if (input.isFeatured) return 'featured' as const
  return 'latest' as const
}
