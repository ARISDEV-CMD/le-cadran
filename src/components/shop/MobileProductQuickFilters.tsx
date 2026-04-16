'use client'

import type { ReadonlyURLSearchParams } from 'next/navigation'
import { useRouter, useSearchParams } from 'next/navigation'
import { ChevronDown } from 'lucide-react'

import type { Category } from '@/types'

const PRICE_OPTIONS = [
  { value: '', label: 'Prix' },
  { value: '0-50000', label: '- 50 000' },
  { value: '50000-150000', label: '50k - 150k' },
  { value: '150000-300000', label: '150k - 300k' },
  { value: '300000-', label: '+ 300 000' },
]

function buildPriceValue(searchParams: ReadonlyURLSearchParams) {
  const minPrice = searchParams.get('minPrice') || ''
  const maxPrice = searchParams.get('maxPrice') || ''
  const combined = `${minPrice}-${maxPrice}`

  return PRICE_OPTIONS.some((option) => option.value === combined) ? combined : ''
}

export default function MobileProductQuickFilters({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const currentPrice = buildPriceValue(searchParams)
  const currentCategory = searchParams.get('category') || ''

  const pushParams = (updater: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString())
    updater(params)
    params.delete('page')
    const next = params.toString()
    router.push(next ? `/shop/products?${next}` : '/shop/products')
  }

  const handlePriceChange = (value: string) => {
    pushParams((params) => {
      const [minPrice, maxPrice] = value.split('-')

      if (minPrice) params.set('minPrice', minPrice)
      else params.delete('minPrice')

      if (maxPrice) params.set('maxPrice', maxPrice)
      else params.delete('maxPrice')
    })
  }

  const handleCategoryChange = (value: string) => {
    pushParams((params) => {
      if (value) params.set('category', value)
      else params.delete('category')
    })
  }

  return (
    <div className="grid grid-cols-2 gap-2 lg:hidden">
      <div className="relative">
        <select
          value={currentPrice}
          onChange={(event) => handlePriceChange(event.target.value)}
          className="h-9 w-full appearance-none rounded-[10px] border border-[#d7deec] bg-white px-3 pr-8 text-[11px] font-semibold text-[#1d2850] outline-none transition-colors focus:border-[#24d5d1]"
        >
          {PRICE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
      </div>

      <div className="relative">
        <select
          value={currentCategory}
          onChange={(event) => handleCategoryChange(event.target.value)}
          className="h-9 w-full appearance-none rounded-[10px] border border-[#d7deec] bg-white px-3 pr-8 text-[11px] font-semibold text-[#1d2850] outline-none transition-colors focus:border-[#24d5d1]"
        >
          <option value="">Categorie</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
      </div>
    </div>
  )
}
