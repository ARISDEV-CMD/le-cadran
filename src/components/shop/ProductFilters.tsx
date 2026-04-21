'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import SlidersHorizontalMotionIcon from '@/components/lottie/SlidersHorizontalMotionIcon'
import { Category, Brand } from '@/types'
import { PRODUCT_SORT_OPTIONS } from './ProductSort'

interface Props { categories: Category[]; brands: Brand[]; currentFilters: any }
export default function ProductFilters({ categories, brands, currentFilters }: Props) {
  const router = useRouter()
  const [localFilters, setLocalFilters] = useState(currentFilters)

  const apply = (key: string, value: any) => {
    const updated = { ...localFilters, [key]: value, page: 1 }
    setLocalFilters(updated)
    const params = new URLSearchParams()
    Object.entries(updated).forEach(([k, v]) => {
      if (!v || k === 'pageSize') return
      if (k === 'sortBy' && v === 'newest') return
      params.set(k, String(v))
    })
    router.push(`/shop/products?${params}`)
  }

  const hasFilters =
    localFilters.category ||
    localFilters.brand ||
    localFilters.inStock ||
    (localFilters.sortBy && localFilters.sortBy !== 'newest')

  return (
    <div className="max-h-[calc(100vh-8.5rem)] overflow-y-auto  border border-[#e2e8f0] bg-white p-5 rounded-lg [scrollbar-width:thin] [scrollbar-color:#b8c6dc_transparent]">      {/* Header */}
      <div className="space-y-5 pr-1">
      <div className="flex items-center gap-2 pb-4 border-b border-[#f1f5f9]">
        <SlidersHorizontalMotionIcon className="h-[15px] w-[15px]" size={15} tone="teal" />
        <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#0d1b3e]">Filtres</span>
      </div>

      {/* Catégorie */}
      <div>
        <label className="block text-[10px] tracking-[0.22em] uppercase text-[#6a768f] mb-2.5 font-bold">
          Catégorie
        </label>
        <div className="relative">
          <select
            value={localFilters.category || ''}
            onChange={(e) => apply('category', e.target.value)}
            className="input-luxury w-full text-sm cursor-pointer appearance-none pr-8 py-2.5"
          >
            <option value="">Toutes les catégories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>{cat.name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none" />
        </div>
      </div>

      {/* Marque */}
      {brands.length > 0 && (
        <div>
          <label className="block text-[10px] tracking-[0.22em] uppercase text-[#6a768f] mb-2.5 font-bold">
            Marque
          </label>
          <div className="relative">
            <select
              value={localFilters.brand || ''}
              onChange={(e) => apply('brand', e.target.value)}
              className="input-luxury w-full text-sm cursor-pointer appearance-none pr-8 py-2.5"
            >
              <option value="">Toutes les marques</option>
              {brands.map(brand => (
                <option key={brand.id} value={brand.slug}>{brand.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none" />
          </div>
        </div>
      )}

      <div>
        <label className="block text-[10px] tracking-[0.22em] uppercase text-[#6a768f] mb-2.5 font-bold">
          Trier
        </label>
        <div className="relative">
          <select
            value={localFilters.sortBy || 'newest'}
            onChange={(e) => apply('sortBy', e.target.value)}
            className="input-luxury w-full text-sm cursor-pointer appearance-none pr-8 py-2.5"
          >
            {PRODUCT_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none" />
        </div>
      </div>

      {/* En stock */}
      <div>
        <label className="flex items-center gap-3 cursor-pointer p-3 hover:bg-[#f8fafc] rounded-md transition-colors border border-transparent hover:border-[#e8f4f8]">
          <input
            type="checkbox"
            checked={String(localFilters.inStock) === 'true'}
            onChange={e => apply('inStock', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded accent-[#0d1b3e] cursor-pointer"
          />
          <span className="text-sm text-[#374151]">En stock uniquement</span>
        </label>
      </div>

      {/* Reset */}
      {hasFilters && (
        <div className="pt-1">
          <button
            onClick={() => { setLocalFilters({}); router.push('/shop/products') }}
            className="text-[10px] tracking-widest uppercase text-[#637089] hover:text-[#0d1b3e] border border-[#e2e8f0] hover:border-[#24d5d1] py-2.5 w-full transition-colors rounded-md bg-[#f8fafc] hover:bg-white"
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}
      </div>
    </div>
  )
}
