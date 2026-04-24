'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import PlusMotionIcon from '@/components/lottie/PlusMotionIcon'
import { ArrowLeft, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import WatchLoader from '@/components/lottie/WatchLoader'
import { getProductDescriptionPlainText } from '@/lib/product-format'
import { formatPrice } from '@/lib/utils'

type SearchCategoryNode = {
  id: string
  name: string
  slug: string
  children?: SearchCategoryNode[]
}

type SearchItem = {
  id: string
  name: string
  slug: string
  description: string
  brand: string | null
  category: string
  price: number
  comparePrice: number | null
  image: string | null
  inStock: boolean
  featured: boolean
}

type SearchResponse = {
  query: string
  total: number
  items: SearchItem[]
  source: 'postgres' | 'prisma' | 'typesense'
}

const SEARCH_RESULTS_CACHE_TTL_MS = 2 * 60_000
const searchResponseCache = new Map<string, { expiresAt: number; data: SearchResponse }>()

const POPULAR_SEARCHES = ['Montre automatique', 'Montre femme', 'Chaîne', 'Bracelet cuir', 'Montre connectée', 'Coffret cadeau']

function categoryHref(slug: string) {
  const params = new URLSearchParams()
  params.set('categorie', slug)
  params.set('page', '1')
  return `/catalogue?${params.toString()}`
}

function flattenQuickLinks(roots: SearchCategoryNode[]) {
  const direct = roots.flatMap((root) => [
    { name: root.name, slug: root.slug },
    ...(root.children || []).slice(0, 3).map((child) => ({ name: child.name, slug: child.slug })),
  ])

  const unique = new Map<string, { name: string; slug: string }>()
  for (const item of direct) {
    if (!unique.has(item.slug)) unique.set(item.slug, item)
  }

  return Array.from(unique.values()).slice(0, 9)
}

function getCardTeaser(item: SearchItem) {
  const cleanedDescription = getProductDescriptionPlainText(item.description)

  if (cleanedDescription) return cleanedDescription

  if (item.brand) {
    return `Découvrez cette sélection ${item.category.toLowerCase()} signée ${item.brand} et ouvrez la fiche pour la suite.`
  }

  return `Découvrez cette pièce ${item.category.toLowerCase()} et cliquez pour continuer la découverte.`
}

function normalizeForHighlight(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function getHighlightTokens(query: string) {
  const cleaned = query.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []

  return Array.from(
    new Set(
      cleaned
        .split(' ')
        .map((token) => normalizeForHighlight(token))
        .filter((token) => token.length >= 2)
    )
  ).sort((left, right) => right.length - left.length)
}

function getNormalizedCharMap(text: string) {
  const chars = Array.from(text)
  let normalized = ''
  const normalizedIndexToCharIndex: number[] = []

  chars.forEach((char, charIndex) => {
    const normalizedChar = normalizeForHighlight(char)

    for (const piece of normalizedChar) {
      normalized += piece
      normalizedIndexToCharIndex.push(charIndex)
    }
  })

  return { chars, normalized, normalizedIndexToCharIndex }
}

function mergeRanges(ranges: Array<{ start: number; end: number }>) {
  if (ranges.length === 0) return []

  const sorted = [...ranges].sort((left, right) => left.start - right.start || left.end - right.end)
  const merged = [sorted[0]]

  for (const range of sorted.slice(1)) {
    const previous = merged[merged.length - 1]

    if (range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end)
      continue
    }

    merged.push({ ...range })
  }

  return merged
}

function renderHighlightedText(text: string, query: string) {
  const tokens = getHighlightTokens(query)
  if (!text || tokens.length === 0) return text

  const { chars, normalized, normalizedIndexToCharIndex } = getNormalizedCharMap(text)
  const ranges: Array<{ start: number; end: number }> = []

  for (const token of tokens) {
    let searchFrom = 0

    while (searchFrom < normalized.length) {
      const foundAt = normalized.indexOf(token, searchFrom)
      if (foundAt === -1) break

      const start = normalizedIndexToCharIndex[foundAt]
      const end = normalizedIndexToCharIndex[foundAt + token.length - 1] + 1
      ranges.push({ start, end })
      searchFrom = foundAt + token.length
    }
  }

  const mergedRanges = mergeRanges(ranges)
  if (mergedRanges.length === 0) return text

  const nodes: ReactNode[] = []
  let cursor = 0

  mergedRanges.forEach((range, index) => {
    if (cursor < range.start) {
      nodes.push(
        <span key={`text-${cursor}-${range.start}`}>{chars.slice(cursor, range.start).join('')}</span>
      )
    }

    nodes.push(
      <span
        key={`highlight-${range.start}-${range.end}-${index}`}
        className="rounded-[0.32rem] bg-gradient-to-r from-[#24d5d1]/16 via-[#86f3e0]/24 to-[#ffd56f]/34 px-[0.08rem] text-[#0f8f85] shadow-[inset_0_-0.5em_0_rgba(134,243,224,0.22)] transition-all duration-300"
      >
        {chars.slice(range.start, range.end).join('')}
      </span>
    )

    cursor = range.end
  })

  if (cursor < chars.length) {
    nodes.push(<span key={`text-${cursor}-end`}>{chars.slice(cursor).join('')}</span>)
  }

  return nodes
}

function readCachedSearchResponse(query: string) {
  const cacheKey = query.toLowerCase()
  const entry = searchResponseCache.get(cacheKey)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    searchResponseCache.delete(cacheKey)
    return null
  }
  return entry.data
}

function writeCachedSearchResponse(query: string, data: SearchResponse) {
  const cacheKey = query.toLowerCase()
  searchResponseCache.set(cacheKey, {
    data,
    expiresAt: Date.now() + SEARCH_RESULTS_CACHE_TTL_MS,
  })
}

export default function SearchOverlay({
  open,
  onClose,
  categories,
}: {
  open: boolean
  onClose: () => void
  categories: SearchCategoryNode[]
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<SearchResponse>({
    query: '',
    total: 0,
    items: [],
    source: 'postgres',
  })

  const quickLinks = useMemo(() => flattenQuickLinks(categories), [categories])
  const hasQuery = debouncedQuery.trim().length > 0
  const liveHighlightQuery = query.trim() || debouncedQuery

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), query.trim() ? 260 : 0)
    return () => window.clearTimeout(timer)
  }, [open, query])

  useEffect(() => {
    if (!open) return

    const trimmedQuery = debouncedQuery.trim()
    if (trimmedQuery.length > 0 && trimmedQuery.length < 2) {
      setLoading(false)
      setResults({ query: trimmedQuery, total: 0, items: [], source: 'postgres' })
      return
    }

    const cached = readCachedSearchResponse(trimmedQuery)
    if (cached) {
      setLoading(false)
      setResults(cached)
      return
    }

    const controller = new AbortController()
    setLoading(true)

    fetch(`/api/search/products?q=${encodeURIComponent(trimmedQuery)}&limit=8`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('search_failed')
        return res.json() as Promise<SearchResponse>
      })
      .then((data) => {
        setResults(data)
        writeCachedSearchResponse(trimmedQuery, data)
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setResults({ query: trimmedQuery, total: 0, items: [], source: 'postgres' })
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [debouncedQuery, open])

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    if (!open || loading) return

    console.info('[search-overlay] Search engine:', results.source, {
      query: results.query,
      total: results.total,
    })
  }, [loading, open, results])

  const submitSearch = (value = query) => {
    const next = value.trim()
    if (!next) return
    onClose()
    router.push(`/catalogue?search=${encodeURIComponent(next)}`)
  }

  const spotlightItems = !hasQuery ? results.items : []
  const searchItems = hasQuery ? results.items : []
  const displayItems = hasQuery ? searchItems : spotlightItems
  const categorySuggestions = useMemo(() => quickLinks.slice(0, 5), [quickLinks])
  const brandSuggestions = useMemo(() => {
    const brands = new Map<string, string>()

    for (const item of results.items) {
      if (!item.brand) continue
      const key = item.brand.toLowerCase()
      if (!brands.has(key)) brands.set(key, item.brand)
    }

    const fallback = ['Casio', 'Seiko', 'Fossil', 'Guess']
    for (const brand of fallback) {
      const key = brand.toLowerCase()
      if (!brands.has(key)) brands.set(key, brand)
    }

    return Array.from(brands.values()).slice(0, 4)
  }, [results.items])

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="search-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 z-[70] bg-white/18 backdrop-blur-md sm:bg-white/10"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.section
            key="search-panel"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-[71] overflow-y-auto bg-white sm:bg-transparent sm:px-5 sm:pt-2"
            role="dialog"
            aria-modal="true"
            aria-label="Recherche produits"
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose()
            }}
          >
            <div className="relative mx-auto min-h-full max-w-[1025px] sm:pt-2" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                onClick={onClose}
                className="absolute -right-3 top-0 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-[#d8dfec] bg-white text-[#1d2850] shadow-[0_8px_22px_rgba(18,31,76,0.16)] transition-colors hover:bg-slate-50 sm:inline-flex"
                aria-label="Fermer"
              >
                <X size={20} />
              </button>

              <div className="min-h-full bg-white sm:min-h-0 sm:bg-transparent">
                <div className="sm:overflow-hidden sm:rounded-[24px] sm:border sm:border-[#dfe6f2] sm:bg-white sm:shadow-[0_24px_72px_rgba(11,23,63,0.22)]">
                  <div className="border-b border-[#dfe6f2] px-4 py-4 sm:hidden">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#1d2850] shadow-[0_8px_18px_rgba(18,31,76,0.08)] transition-colors hover:bg-slate-50"
                        aria-label="Retour"
                      >
                        <ArrowLeft size={22} />
                      </button>

                      <div className="relative min-w-0 flex-1">
                        <Search size={22} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#1d2850]" />
                        <input
                          ref={inputRef}
                          type="search"
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') onClose()
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              submitSearch()
                            }
                          }}
                          placeholder="Que recherchez-vous ?"
                          className="w-full rounded-full border-2 border-[#a8d8e9] bg-white py-4 pl-14 pr-11 text-[15px] text-[#1d2850] placeholder:text-[#7582a5] outline-none transition-colors focus:border-[#24d5d1]"
                          aria-label="Rechercher un produit"
                        />
                        {query ? (
                          <button
                            type="button"
                            onClick={() => {
                              setQuery('')
                              inputRef.current?.focus()
                            }}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7582a5] transition-colors hover:text-[#1d2850]"
                            aria-label="Effacer"
                          >
                            <X size={18} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="hidden px-4 pb-2 pt-2 sm:block sm:px-4 sm:pt-3">
                    <div className="relative pr-12">
                      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#1d2850]" />
                      <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') onClose()
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            submitSearch()
                          }
                        }}
                        placeholder="Que recherchez-vous ?"
                        className="w-full rounded-full border-2 border-[#24d5d1] bg-white py-3 pl-11 pr-11 text-[14px] text-[#1d2850] placeholder:text-[#7582a5] outline-none transition-colors focus:border-[#1dc9c4] sm:text-[15px]"
                        aria-label="Rechercher un produit"
                      />
                      {query ? (
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('')
                            inputRef.current?.focus()
                          }}
                          className="absolute right-16 top-1/2 -translate-y-1/2 text-[#7582a5] transition-colors hover:text-[#1d2850]"
                          aria-label="Effacer"
                        >
                          <X size={16} />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="overflow-y-auto px-0 pb-8 pt-0 sm:max-h-[calc(100vh-6rem)] sm:px-4 sm:pb-4 sm:pt-2">
                    <div className="grid gap-0 sm:gap-5 lg:grid-cols-[240px,minmax(0,1fr)] xl:grid-cols-[258px,minmax(0,1fr)]">
                    <aside className="space-y-6">
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        window.dispatchEvent(new CustomEvent('open-assistant-chat'))
                      }}
                      className="flex items-center gap-3 border-b border-[#e7ecf3] px-4 py-4 text-[15px] font-semibold text-[#1d2850] transition-colors hover:text-[#0fc9c4] sm:inline-flex sm:border-b-0 sm:px-0 sm:py-0"
                    >
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#24d5d1]/14 sm:h-8 sm:w-8">
                        <Sparkles size={18} className="text-[#24d5d1]" />
                      </span>
                      Demander à l&apos;assistant
                    </button>

                    <div className="hidden sm:block">
                      <h3 className="text-[15px] font-extrabold text-[#1d2850]">Recherches populaires</h3>
                      <div className="mt-3 space-y-2">
                        {POPULAR_SEARCHES.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => submitSearch(item)}
                            className="block text-left text-[15px] leading-7 text-[#1d2850] transition-colors hover:text-[#0fc9c4]"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <h3 className="text-[15px] font-extrabold text-[#1d2850]">Catégories du moment</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {categorySuggestions.map((item) => (
                          <Link
                            key={item.slug}
                            href={categoryHref(item.slug)}
                            onClick={onClose}
                            className="inline-flex rounded-full border border-[#d7deec] px-4 py-2 text-[15px] font-semibold text-[#1d2850] transition-colors hover:border-[#24d5d1] hover:bg-[#f8fcff] hover:text-[#0fc9c4]"
                          >
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <h3 className="text-[15px] font-extrabold text-[#1d2850]">Marques du moment</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {brandSuggestions.map((brand) => (
                          <button
                            key={brand}
                            type="button"
                            onClick={() => submitSearch(brand)}
                            className="inline-flex rounded-full border border-[#d7deec] px-4 py-2 text-[15px] font-semibold text-[#1d2850] transition-colors hover:border-[#24d5d1] hover:bg-[#f8fcff] hover:text-[#0fc9c4]"
                          >
                            {brand}
                          </button>
                        ))}
                      </div>
                    </div>
                  </aside>

                  <div className="block px-4 pt-4 sm:px-0 sm:pt-0">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[15px] font-extrabold text-[#1d2850] sm:text-[16px]">
                          {hasQuery ? `Résultats pour “${debouncedQuery}”` : 'Top ventes du moment'}
                        </h3>
                        {hasQuery ? (
                          <p className="mt-1 text-sm text-[#7582a5]">
                            {loading ? 'Recherche en cours…' : `${results.total} résultat${results.total > 1 ? 's' : ''} trouvé${results.total > 1 ? 's' : ''}`}
                          </p>
                        ) : null}
                      </div>

                      {hasQuery ? (
                        <button
                          type="button"
                          onClick={() => submitSearch(debouncedQuery)}
                          className="hidden items-center gap-2 rounded-full bg-[#1d2850] px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#162040] sm:inline-flex"
                        >
                          Voir tout
                          <PlusMotionIcon className="h-[14px] w-[14px]" size={14} />
                        </button>
                      ) : null}
                    </div>

                    {loading ? (
                      <div className="space-y-4">
                        <div className="flex flex-col items-center justify-center px-5 py-2 text-center">
                          <WatchLoader className="h-16 w-16" glow />
                          <p className="mt-2 text-base font-semibold text-[#1d2850]">Recherche en cours</p>
                          <p className="mt-1 max-w-sm text-sm text-[#7582a5]">
                            Nous parcourons la selection Le Cadran pour faire remonter les pieces les plus pertinentes.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index} className="overflow-hidden rounded-[12px] border border-[#dfe6f2] bg-white p-2.5 animate-pulse">
                              <div className="aspect-[1.02/1] rounded-[10px] bg-slate-100" />
                              <div className="mt-2.5 h-3 w-16 rounded-full bg-slate-100" />
                              <div className="mt-2.5 h-3 w-5/6 rounded-full bg-slate-100" />
                              <div className="mt-2 h-3 w-3/5 rounded-full bg-slate-100" />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : displayItems.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {displayItems.map((item) => (
                          <Link
                            key={item.id}
                            href={`/shop/products/${item.slug}`}
                            onClick={onClose}
                            className="group min-w-0 overflow-hidden rounded-[9px] border border-[#dfe6f2] bg-white transition-colors hover:border-[#bfcde4] lg:rounded-[10px]"
                          >
                            <div className="relative aspect-[1.02/1] overflow-hidden bg-[#f8fafc] lg:aspect-[0.98/1]">
                              {item.image ? (
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-2.5 transition-transform duration-500 group-hover:scale-[1.03]"
                                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 18vw, 190px"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-4xl text-slate-300">⌚</div>
                              )}
                            </div>

                            <div className="p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                {item.brand ? (
                                  <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[#1d2850]">
                                    {renderHighlightedText(item.brand, liveHighlightQuery)}
                                  </p>
                                ) : <span />}
                                <span className="rounded-[3px] bg-[#86f3e0] px-2 py-1 text-[10px] font-extrabold uppercase text-[#0c6f68]">
                                  Top Prix
                                </span>
                              </div>

                              <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-[#1d2850] lg:text-[14px]">
                                {renderHighlightedText(item.name, liveHighlightQuery)}
                              </p>
                              <p className="mt-1.5 line-clamp-2 text-[12px] leading-5 text-[#7582a5]">
                                {renderHighlightedText(getCardTeaser(item), liveHighlightQuery)}
                              </p>

                              <div className="mt-2.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                                <p className="text-[1.05rem] font-extrabold text-[#ff3f2b] whitespace-nowrap">
                                  {formatPrice(item.price)}
                                </p>
                                {item.comparePrice && item.comparePrice > item.price ? (
                                  <p className="w-full text-xs text-[#7582a5] line-through sm:w-auto sm:text-sm">
                                    {formatPrice(item.comparePrice)}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="px-5 py-10 text-center">
                        <div className="mx-auto flex max-w-md flex-col items-center">
                          <WatchLoader className="h-20 w-20" loop={false} speed={1.05} glow />
                          <p className="mt-3 text-xl font-playfair text-[#1d2850]">Aucun resultat trouve</p>
                          <p className="mt-2 text-sm text-[#7582a5]">
                            Essayez une autre marque, une categorie ou un terme plus large.
                          </p>
                        </div>
                      </div>
                    )}
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </div>
          </motion.section>
        </>
      ) : null}
    </AnimatePresence>
  )
}
