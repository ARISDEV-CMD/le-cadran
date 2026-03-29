export const HOME_SELECTION_TAG = 'home-selection'
export const HOME_SPOTLIGHT_TAG = 'home-spotlight'

const HOME_SECTION_TAGS = new Set([HOME_SELECTION_TAG, HOME_SPOTLIGHT_TAG])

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
