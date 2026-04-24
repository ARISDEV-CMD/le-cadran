export type ProductDescriptionInlineNode =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: ProductDescriptionInlineNode[] }
  | { type: 'em'; children: ProductDescriptionInlineNode[] }
  | { type: 'del'; children: ProductDescriptionInlineNode[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: ProductDescriptionInlineNode[] }

export type ProductDescriptionBlock =
  | { type: 'paragraph'; text: string; children: ProductDescriptionInlineNode[] }
  | { type: 'heading'; level: 1 | 2 | 3; text: string; children: ProductDescriptionInlineNode[] }
  | { type: 'quote'; text: string; children: ProductDescriptionInlineNode[] }
  | { type: 'list'; ordered: boolean; start?: number; items: string[]; richItems: ProductDescriptionInlineNode[][] }

type RawVariantInput = {
  name?: unknown
  value?: unknown
  price?: unknown
  stock?: unknown
}

const UNORDERED_LIST_PATTERN = /^\s*(?:[-*]|\u2022)\s+(.*)$/
const ORDERED_LIST_PATTERN = /^\s*(\d+)[.)]\s+(.*)$/
const HEADING_PATTERN = /^\s*(#{1,3})\s+(.*)$/
const QUOTE_PATTERN = /^\s*>\s?(.*)$/
const ESCAPABLE_CHARACTER_PATTERN = /[*_~`[\]()\\]/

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

function pushTextNode(nodes: ProductDescriptionInlineNode[], text: string) {
  if (!text) return

  const lastNode = nodes[nodes.length - 1]
  if (lastNode?.type === 'text') {
    lastNode.text += text
    return
  }

  nodes.push({ type: 'text', text })
}

function findClosingDelimiter(value: string, delimiter: string, fromIndex: number) {
  let searchIndex = fromIndex

  while (searchIndex < value.length) {
    const foundIndex = value.indexOf(delimiter, searchIndex)
    if (foundIndex === -1) return -1

    let backslashCount = 0
    for (let index = foundIndex - 1; index >= 0 && value[index] === '\\'; index -= 1) {
      backslashCount += 1
    }

    if (backslashCount % 2 === 0) return foundIndex
    searchIndex = foundIndex + delimiter.length
  }

  return -1
}

function sanitizeDescriptionHref(value: string) {
  const href = value.trim()
  if (!href) return null

  if (href.startsWith('/')) return href
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href

  return null
}

function parseDescriptionLink(value: string, startIndex: number) {
  if (value[startIndex] !== '[') return null

  const labelEndIndex = findClosingDelimiter(value, ']', startIndex + 1)
  if (labelEndIndex === -1 || value.slice(labelEndIndex, labelEndIndex + 2) !== '](') return null

  const hrefEndIndex = findClosingDelimiter(value, ')', labelEndIndex + 2)
  if (hrefEndIndex === -1) return null

  const label = value.slice(startIndex + 1, labelEndIndex)
  const href = sanitizeDescriptionHref(value.slice(labelEndIndex + 2, hrefEndIndex))

  if (!label.trim() || !href) return null

  return {
    href,
    label,
    nextIndex: hrefEndIndex + 1,
  }
}

function canUseSingleDelimiter(value: string, index: number) {
  const previous = value[index - 1]
  const next = value[index + 1]
  const isWordCharacter = (character?: string) => Boolean(character && /[A-Za-z0-9]/.test(character))

  return !(isWordCharacter(previous) && isWordCharacter(next))
}

export function parseProductDescriptionInline(value: unknown): ProductDescriptionInlineNode[] {
  const input = typeof value === 'string' ? value : ''
  if (!input) return []

  const nodes: ProductDescriptionInlineNode[] = []
  let cursor = 0

  while (cursor < input.length) {
    const currentCharacter = input[cursor]

    if (currentCharacter === '\\' && ESCAPABLE_CHARACTER_PATTERN.test(input[cursor + 1] ?? '')) {
      pushTextNode(nodes, input[cursor + 1] ?? '')
      cursor += 2
      continue
    }

    if (input.startsWith('**', cursor)) {
      const closingIndex = findClosingDelimiter(input, '**', cursor + 2)
      if (closingIndex > cursor + 2) {
        const content = input.slice(cursor + 2, closingIndex)

        if (content.trim()) {
          nodes.push({ type: 'strong', children: parseProductDescriptionInline(content) })
          cursor = closingIndex + 2
          continue
        }
      }
    }

    if (currentCharacter === '*' && canUseSingleDelimiter(input, cursor)) {
      const closingIndex = findClosingDelimiter(input, '*', cursor + 1)
      if (closingIndex > cursor + 1) {
        const content = input.slice(cursor + 1, closingIndex)

        if (content.trim()) {
          nodes.push({ type: 'strong', children: parseProductDescriptionInline(content) })
          cursor = closingIndex + 1
          continue
        }
      }
    }

    if (currentCharacter === '_' && canUseSingleDelimiter(input, cursor)) {
      const closingIndex = findClosingDelimiter(input, '_', cursor + 1)
      if (closingIndex > cursor + 1) {
        const content = input.slice(cursor + 1, closingIndex)

        if (content.trim()) {
          nodes.push({ type: 'em', children: parseProductDescriptionInline(content) })
          cursor = closingIndex + 1
          continue
        }
      }
    }

    if (input.startsWith('~~', cursor)) {
      const closingIndex = findClosingDelimiter(input, '~~', cursor + 2)
      if (closingIndex > cursor + 2) {
        const content = input.slice(cursor + 2, closingIndex)

        if (content.trim()) {
          nodes.push({ type: 'del', children: parseProductDescriptionInline(content) })
          cursor = closingIndex + 2
          continue
        }
      }
    }

    if (currentCharacter === '`') {
      const closingIndex = findClosingDelimiter(input, '`', cursor + 1)
      if (closingIndex > cursor + 1) {
        const content = input.slice(cursor + 1, closingIndex)

        if (content.trim()) {
          nodes.push({ type: 'code', text: content })
          cursor = closingIndex + 1
          continue
        }
      }
    }

    if (currentCharacter === '[') {
      const parsedLink = parseDescriptionLink(input, cursor)
      if (parsedLink) {
        nodes.push({
          type: 'link',
          href: parsedLink.href,
          children: parseProductDescriptionInline(parsedLink.label),
        })
        cursor = parsedLink.nextIndex
        continue
      }
    }

    pushTextNode(nodes, currentCharacter)
    cursor += 1
  }

  return nodes.filter((node) => (node.type === 'text' ? Boolean(node.text) : true))
}

function inlineNodesToPlainText(nodes: ProductDescriptionInlineNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text' || node.type === 'code') return node.text
      return inlineNodesToPlainText(node.children)
    })
    .join('')
}

export function parseProductDescriptionBlocks(value: unknown): ProductDescriptionBlock[] {
  const description = normalizeProductDescription(value)
  if (!description) return []

  const blocks: ProductDescriptionBlock[] = []
  const paragraphLines: string[] = []
  const quoteLines: string[] = []
  let currentList: { ordered: boolean; start?: number; items: string[] } | null = null

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return
    const text = paragraphLines.join(' ').replace(/\s+/g, ' ').trim()
    blocks.push({
      type: 'paragraph',
      text,
      children: parseProductDescriptionInline(text),
    })
    paragraphLines.length = 0
  }

  const flushQuote = () => {
    if (quoteLines.length === 0) return
    const text = quoteLines.join(' ').replace(/\s+/g, ' ').trim()
    blocks.push({
      type: 'quote',
      text,
      children: parseProductDescriptionInline(text),
    })
    quoteLines.length = 0
  }

  const flushList = () => {
    if (!currentList || currentList.items.length === 0) return
    const items = currentList.items
      .map((item) => item.replace(/\s+/g, ' ').trim())
      .filter(Boolean)

    blocks.push({
      type: 'list',
      ordered: currentList.ordered,
      ...(currentList.ordered && currentList.start ? { start: currentList.start } : {}),
      items,
      richItems: items.map((item) => parseProductDescriptionInline(item)),
    })
    currentList = null
  }

  for (const rawLine of description.split('\n')) {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushQuote()
      flushList()
      continue
    }

    const headingMatch = line.match(HEADING_PATTERN)
    if (headingMatch) {
      flushParagraph()
      flushQuote()
      flushList()

      const level = Math.min(3, headingMatch[1]?.length ?? 1) as 1 | 2 | 3
      const text = (headingMatch[2] ?? '').trim()
      const children = parseProductDescriptionInline(text)
      if (children.length > 0) {
        blocks.push({ type: 'heading', level, text, children })
      }
      continue
    }

    const quoteMatch = line.match(QUOTE_PATTERN)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      quoteLines.push(quoteMatch[1] ?? '')
      continue
    }

    const orderedMatch = line.match(ORDERED_LIST_PATTERN)
    if (orderedMatch) {
      flushParagraph()
      flushQuote()

      if (!currentList || !currentList.ordered) {
        flushList()
        currentList = {
          ordered: true,
          start: Number.isFinite(Number(orderedMatch[1])) ? Number(orderedMatch[1]) : 1,
          items: [],
        }
      }

      currentList.items.push(orderedMatch[2] ?? '')
      continue
    }

    const unorderedMatch = line.match(UNORDERED_LIST_PATTERN)
    if (unorderedMatch) {
      flushParagraph()
      flushQuote()

      if (!currentList || currentList.ordered) {
        flushList()
        currentList = { ordered: false, items: [] }
      }

      currentList.items.push(unorderedMatch[1] ?? '')
      continue
    }

    flushList()
    flushQuote()
    paragraphLines.push(line)
  }

  flushParagraph()
  flushQuote()
  flushList()

  return blocks.filter((block) => {
    if (block.type === 'list') return block.richItems.length > 0
    return block.children.length > 0
  })
}

export function getProductDescriptionPlainText(value: unknown) {
  const blocks = parseProductDescriptionBlocks(value)
  if (blocks.length === 0) return ''

  return blocks
    .map((block) => {
      if (block.type === 'list') {
        return block.richItems.map((item) => inlineNodesToPlainText(item)).join(' - ')
      }

      return inlineNodesToPlainText(block.children)
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function getProductDescriptionExcerpt(value: unknown, maxLength = 160) {
  const plainText = getProductDescriptionPlainText(value)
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
