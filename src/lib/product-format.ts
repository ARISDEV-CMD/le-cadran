type DescriptionBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }

type RawVariantInput = {
  name?: unknown
  value?: unknown
  price?: unknown
  stock?: unknown
}

const BULLET_PATTERN = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/

function asTrimmedString(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function toNullableNumber(value: unknown) {
  if (value === '' || value === null || value === undefined) return null
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : null
}

function toNonNegativeInteger(value: unknown) {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 0
  return Math.max(0, Math.round(numericValue))
}

export function normalizeProductDescription(value: unknown) {
  const input = typeof value === 'string' ? value : ''

  return input
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function parseProductDescriptionBlocks(value: unknown): DescriptionBlock[] {
  const description = normalizeProductDescription(value)
  if (!description) return []

  const blocks: DescriptionBlock[] = []
  const paragraphLines: string[] = []
  const listItems: string[] = []

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return
    blocks.push({
      type: 'paragraph',
      text: paragraphLines.join(' ').replace(/\s+/g, ' ').trim(),
    })
    paragraphLines.length = 0
  }

  const flushList = () => {
    if (listItems.length === 0) return
    blocks.push({
      type: 'list',
      items: listItems.map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean),
    })
    listItems.length = 0
  }

  for (const rawLine of description.split('\n')) {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    const bulletMatch = line.match(BULLET_PATTERN)
    if (bulletMatch) {
      flushParagraph()
      listItems.push(bulletMatch[1] ?? '')
      continue
    }

    flushList()
    paragraphLines.push(line)
  }

  flushParagraph()
  flushList()

  return blocks.filter((block) => (block.type === 'paragraph' ? Boolean(block.text) : block.items.length > 0))
}

export function getProductDescriptionExcerpt(value: unknown, maxLength = 160) {
  const plainText = normalizeProductDescription(value).replace(/\s+/g, ' ').trim()
  if (!plainText) return ''
  if (plainText.length <= maxLength) return plainText

  const truncated = plainText.slice(0, maxLength)
  const safeCut = truncated.lastIndexOf(' ')
  return `${(safeCut > 80 ? truncated.slice(0, safeCut) : truncated).trim()}...`
}

export function normalizeProductVariants(variants: RawVariantInput[] | null | undefined, fallbackName = 'Variante') {
  if (!Array.isArray(variants)) return []

  return variants
    .map((variant) => {
      const name = asTrimmedString(variant?.name) || fallbackName
      const value = asTrimmedString(variant?.value)
      return {
        name,
        value,
        price: toNullableNumber(variant?.price),
        stock: toNonNegativeInteger(variant?.stock),
      }
    })
    .filter((variant) => variant.value.length > 0)
}
