'use client'

import { useEffect, useState } from 'react'
import type { ReadonlyURLSearchParams } from 'next/navigation'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Grid2X2, List, ChevronDown, X } from 'lucide-react'

import SlidersHorizontalMotionIcon from '@/components/lottie/SlidersHorizontalMotionIcon'
import ProductCard from '@/components/shop/ProductCard'
import type { StorefrontPlacementDefinition } from '@/lib/home-sections'
import { STOREFRONT_BLOCK_QUERY_PARAM } from '@/lib/home-sections'
import { cn } from '@/lib/utils'

interface Product {
  id: string
  name: string
  description?: string | null
  slug: string
  price: number
  comparePrice?: number | null
  brand?: string | null
  category: string
  stock: number
  featured: boolean
  image?: string | null
  images?: string[] | null
  gender?: string
}

interface Category {
  id: string
  name: string
  slug: string
  parentId?: string | null
}

interface Props {
  products: Product[]
  total: number
  categories: Category[]
  storefrontPlacement?: StorefrontPlacementDefinition | null
}

type MobileFilters = {
  sort: string
  genre: string
  categorie: string
  minPrice: string
  maxPrice: string
  inStock: boolean
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Nouveautes' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix decroissant' },
]

const GENDER_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'HOMME', label: 'Homme' },
  { value: 'FEMME', label: 'Femme' },
  { value: 'UNISEX', label: 'Unisexe' },
]

const PRICE_OPTIONS = [
  { value: '-', label: 'Tous les budgets' },
  { value: '0-50000', label: 'Moins de 50 000' },
  { value: '50000-150000', label: '50 000 - 150 000' },
  { value: '150000-300000', label: '150 000 - 300 000' },
  { value: '300000-', label: 'Plus de 300 000' },
]

const ROOT_CATEGORY_OPTIONS = [
  { value: '', label: 'Toutes les categories' },
  { value: 'montres', label: 'Montres' },
  { value: 'bijoux', label: 'Bijoux' },
  { value: 'accessoires', label: 'Accessoires' },
]

const CATALOGUE_HERO_IMAGES: Record<string, string> = {
  default: '/images/banair/banair_montres.png',
  montres: '/images/banair/banair_montres.png',
  bijoux: '/images/banair/banair_bijoux.png',
  accessoires: '/images/banair/main_banair.png',
}

function getRootCategorySlug(categories: Category[], slug?: string | null) {
  if (!slug) return ''

  if (ROOT_CATEGORY_OPTIONS.some((option) => option.value === slug && option.value)) {
    return slug
  }

  const bySlug = new Map(categories.map((category) => [category.slug, category]))
  const byId = new Map(categories.map((category) => [category.id, category]))

  let current = bySlug.get(slug)

  while (current?.parentId) {
    const parent = byId.get(current.parentId)
    if (!parent || parent.id === current.id) break
    current = parent
  }

  return current?.slug && ROOT_CATEGORY_OPTIONS.some((option) => option.value === current.slug)
    ? current.slug
    : ''
}

function buildFiltersFromSearchParams(searchParams: ReadonlyURLSearchParams): MobileFilters {
  return {
    sort: searchParams.get('sort') || 'newest',
    genre: searchParams.get('genre') || 'all',
    categorie: searchParams.get('categorie') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') === 'true',
  }
}

function buildPriceValue(filters: MobileFilters) {
  return `${filters.minPrice}-${filters.maxPrice}`
}

export default function CatalogueClient({ products, categories, storefrontPlacement = null }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get('categorie') || ''
  const currentRootCategory = getRootCategorySlug(categories, currentCategory)
  const currentHeroImage = CATALOGUE_HERO_IMAGES[currentRootCategory || 'default']

  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [isFilterHovered, setIsFilterHovered] = useState(false)
  const [mobileFilters, setMobileFilters] = useState<MobileFilters>(() => ({
    ...buildFiltersFromSearchParams(searchParams),
    categorie: getRootCategorySlug(categories, searchParams.get('categorie') || ''),
  }))

  useEffect(() => {
    setMobileFilters({
      ...buildFiltersFromSearchParams(searchParams),
      categorie: getRootCategorySlug(categories, searchParams.get('categorie') || ''),
    })
  }, [categories, searchParams])

  useEffect(() => {
    if (!filtersOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [filtersOpen])

  const currentSort = searchParams.get('sort') || 'newest'
  const currentGender = searchParams.get('genre') || 'all'
  const hasActiveFilters =
    currentCategory ||
    currentGender !== 'all' ||
    searchParams.get('minPrice') ||
    searchParams.get('maxPrice') ||
    searchParams.get('inStock') === 'true'

  const pushParams = (params: URLSearchParams) => {
    const next = params.toString()
    router.push(next ? `/catalogue?${next}` : '/catalogue')
  }

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== 'all') params.set(key, value)
    else params.delete(key)
    pushParams(params)
  }

  const resetFilters = () => {
    const params = new URLSearchParams(searchParams.toString())
    const storefrontBlock = params.get(STOREFRONT_BLOCK_QUERY_PARAM)

    setMobileFilters({
      sort: 'newest',
      genre: 'all',
      categorie: '',
      minPrice: '',
      maxPrice: '',
      inStock: false,
    })

    params.delete('sort')
    params.delete('genre')
    params.delete('categorie')
    params.delete('minPrice')
    params.delete('maxPrice')
    params.delete('inStock')
    params.delete('page')

    if (storefrontBlock) {
      params.set(STOREFRONT_BLOCK_QUERY_PARAM, storefrontBlock)
    }

    const next = params.toString()
    router.push(next ? `/catalogue?${next}` : '/catalogue')
  }

  const applyMobileFilters = () => {
    const params = new URLSearchParams(searchParams.toString())

    if (mobileFilters.sort && mobileFilters.sort !== 'newest') params.set('sort', mobileFilters.sort)
    else params.delete('sort')

    if (mobileFilters.genre && mobileFilters.genre !== 'all') params.set('genre', mobileFilters.genre)
    else params.delete('genre')

    if (mobileFilters.categorie) params.set('categorie', mobileFilters.categorie)
    else params.delete('categorie')

    if (mobileFilters.minPrice) params.set('minPrice', mobileFilters.minPrice)
    else params.delete('minPrice')

    if (mobileFilters.maxPrice) params.set('maxPrice', mobileFilters.maxPrice)
    else params.delete('maxPrice')

    if (mobileFilters.inStock) params.set('inStock', 'true')
    else params.delete('inStock')

    pushParams(params)
    setFiltersOpen(false)
  }

  const activeFilterCount = [
    currentCategory ? 1 : 0,
    currentGender !== 'all' ? 1 : 0,
    searchParams.get('minPrice') || searchParams.get('maxPrice') ? 1 : 0,
    searchParams.get('inStock') === 'true' ? 1 : 0,
  ].reduce((sum, value) => sum + value, 0)

  return (
    <div className="pb-24 sm:pb-8">
      <div
        className="relative left-1/2 right-1/2 h-[120px] w-screen -translate-x-1/2 overflow-hidden bg-[#eef2f7] bg-cover bg-center bg-no-repeat sm:h-[160px] lg:h-[240px] xl:h-[290px]"
        style={{ backgroundImage: `url('${currentHeroImage}')` }}
      />

      <div className="page-shell pt-4 sm:pt-5">
        {storefrontPlacement ? (
          <div className="mb-4 rounded-[16px] border border-[#dbe4ef] bg-[#f8fbff] px-4 py-3 sm:mb-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0f8f85]">Bloc homepage</p>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0d1b3e]">{storefrontPlacement.title}</p>
                <p className="mt-1 text-[12px] leading-5 text-[#637089]">{storefrontPlacement.rule}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams(searchParams.toString())
                  params.delete(STOREFRONT_BLOCK_QUERY_PARAM)
                  params.delete('page')
                  const next = params.toString()
                  router.push(next ? `/catalogue?${next}` : '/catalogue')
                }}
                className="inline-flex items-center gap-2 self-start rounded-full border border-[#dbe4ef] bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0d1b3e] transition-colors hover:border-[#24d5d1] hover:text-[#0f8f85]"
              >
                Retirer ce bloc
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-5 hidden sm:mb-6 sm:flex sm:justify-end">
          <div className="flex items-center gap-3">
            <div className="relative min-w-[156px]">
              <select
                value={currentRootCategory}
                onChange={(e) => updateParam('categorie', e.target.value)}
                className="input-dark w-full appearance-none rounded-[12px] !border-[#d7deec] !bg-white/95 py-2.5 pr-9 text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer"
                style={{ paddingRight: '2.25rem' }}
              >
                {ROOT_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66748d] pointer-events-none" />
            </div>

            <div className="relative min-w-[210px]">
              <select
                value={currentSort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="input-dark w-full appearance-none rounded-[12px] !border-[#d7deec] !bg-white/95 py-2.5 pr-9 text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer"
                style={{ paddingRight: '2.25rem' }}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66748d] pointer-events-none" />
            </div>

            <div className="flex shrink-0 overflow-hidden rounded-full border border-[#d7deec] bg-white">
              <button
                onClick={() => setView('grid')}
                className={cn('p-2.5 transition-colors', view === 'grid' ? 'bg-white text-[#0f8f85]' : 'text-[#66748d] hover:text-[#0d1b3e]')}
              >
                <Grid2X2 size={16} />
              </button>
              <button
                onClick={() => setView('list')}
                className={cn('border-l border-[#d7deec] p-2.5 transition-colors', view === 'list' ? 'bg-white text-[#0f8f85]' : 'text-[#66748d] hover:text-[#0d1b3e]')}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

      {products.length === 0 ? (
        <div className="surface-card px-6 py-20 text-center">
          <p className="mb-3 text-2xl font-bold text-[#0d1b3e]">Aucun produit trouve</p>
          <p className="text-sm text-[#55627a]">Essayez d'autres filtres ou revenez plus tard.</p>
        </div>
      ) : (
        <div
          className={cn(
            'grid gap-2 sm:gap-2.5 lg:gap-3',
            view === 'grid'
              ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
              : 'grid-cols-1'
          )}
        >
          {products.map((product) => (
            <ProductCard key={product.id} {...product} flat />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setFiltersOpen(true)}
        onMouseEnter={() => setIsFilterHovered(true)}
        onMouseLeave={() => setIsFilterHovered(false)}
        onFocus={() => setIsFilterHovered(true)}
        onBlur={() => setIsFilterHovered(false)}
        className="fixed bottom-5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0d1b3e] px-5 py-3 text-sm font-bold text-white shadow-[0_18px_30px_rgba(13,27,62,0.28)] sm:hidden"
      >
        <SlidersHorizontalMotionIcon
          active={filtersOpen || isFilterHovered}
          className="h-4 w-4"
          size={16}
        />
        Filtrer et trier{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
      </button>

      <AnimatePresence>
        {filtersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 bg-[rgba(13,27,62,0.38)] sm:hidden"
          >
          <div className="absolute inset-0" onClick={() => setFiltersOpen(false)} />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'tween', duration: 0.15, ease: 'easeOut' }}
            className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-white px-5 pb-5 pt-4 shadow-[0_-18px_40px_rgba(13,27,62,0.18)]"
          >
            <div className="mb-4 flex items-center justify-center">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#0d1b3e] shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5">
              <div className="rounded-[12px] border border-[#d7deec] bg-[#f8fafc] px-4 py-3">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#66748d]">Trier par</label>
                <div className="relative">
                  <select
                    value={mobileFilters.sort}
                    onChange={(e) => setMobileFilters((prev) => ({ ...prev, sort: e.target.value }))}
                    className="w-full appearance-none bg-transparent pr-7 text-[14px] font-semibold text-[#0d1b3e] outline-none"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-[#e7edf5] pb-4">
                <div>
                  <p className="text-[16px] font-semibold text-[#0d1b3e]">En stock seulement</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileFilters((prev) => ({ ...prev, inStock: !prev.inStock }))}
                  className={cn(
                    'relative h-7 w-12 rounded-full transition-colors',
                    mobileFilters.inStock ? 'bg-[#24bcb8]' : 'bg-[#e2e8f0]'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-1 h-5 w-5 rounded-full bg-white transition-transform',
                      mobileFilters.inStock ? 'left-6' : 'left-1'
                    )}
                  />
                </button>
              </div>

              <div className="space-y-4 border-b border-[#e7edf5] pb-4">
                <div>
                  <label className="mb-2 block text-[16px] font-semibold text-[#0d1b3e]">Prix</label>
                  <div className="relative rounded-[12px] border border-[#d7deec] px-4 py-3">
                    <select
                      value={buildPriceValue(mobileFilters)}
                      onChange={(e) => {
                        const [min, max] = e.target.value.split('-')
                        setMobileFilters((prev) => ({
                          ...prev,
                          minPrice: min || '',
                          maxPrice: max || '',
                        }))
                      }}
                      className="w-full appearance-none bg-transparent pr-7 text-[14px] font-semibold text-[#0d1b3e] outline-none"
                    >
                      {PRICE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[16px] font-semibold text-[#0d1b3e]">Categorie</label>
                  <div className="relative rounded-[12px] border border-[#d7deec] px-4 py-3">
                    <select
                      value={mobileFilters.categorie}
                      onChange={(e) => setMobileFilters((prev) => ({ ...prev, categorie: e.target.value }))}
                      className="w-full appearance-none bg-transparent pr-7 text-[14px] font-semibold text-[#0d1b3e] outline-none"
                    >
                      {ROOT_CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[16px] font-semibold text-[#0d1b3e]">Genre</label>
                  <div className="relative rounded-[12px] border border-[#d7deec] px-4 py-3">
                    <select
                      value={mobileFilters.genre}
                      onChange={(e) => setMobileFilters((prev) => ({ ...prev, genre: e.target.value }))}
                      className="w-full appearance-none bg-transparent pr-7 text-[14px] font-semibold text-[#0d1b3e] outline-none"
                    >
                      {GENDER_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="flex-1 rounded-[12px] border border-[#d7deec] bg-white px-4 py-3 text-sm font-semibold text-[#0d1b3e]"
                  >
                    Reinitialiser
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={applyMobileFilters}
                  className="flex-1 rounded-[12px] bg-[#0d1b3e] px-4 py-4 text-sm font-bold text-white"
                >
                  Appliquer ({activeFilterCount})
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
      </div>
    </div>
  )
}
