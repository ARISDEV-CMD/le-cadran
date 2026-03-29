'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SlidersHorizontal, Grid2X2, List, ChevronDown } from 'lucide-react'
import ProductCard from '@/components/shop/ProductCard'
import { cn } from '@/lib/utils'

interface Product {
  id: string; name: string; description?: string | null; slug: string; price: number;
  comparePrice?: number | null; brand?: string | null; category: string;
  stock: number; featured: boolean; image?: string | null; gender?: string;
}
interface Category { id: string; name: string; slug: string; }

interface Props {
  products: Product[]
  total: number
  categories: Category[]
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Nouveautés' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
]

const GENDER_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'HOMME', label: 'Homme' },
  { value: 'FEMME', label: 'Femme' },
  { value: 'UNISEX', label: 'Unisexe' },
]

export default function CatalogueClient({ products, total, categories }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== 'all') params.set(key, value)
    else params.delete(key)
    router.push(`/catalogue?${params.toString()}`)
  }

  const currentSort = searchParams.get('sort') || 'newest'
  const currentGender = searchParams.get('genre') || 'all'
  const currentCategory = searchParams.get('categorie') || ''

  return (
    <div className="page-shell pt-0.5 pb-4 sm:pt-1 sm:pb-8">
      {/* Toolbar */}
      <div className="mb-3 flex flex-col gap-3 sm:mb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3">
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-all sm:justify-start',
              filtersOpen
                ? 'border-[#24d5d1] bg-white text-[#0f8f85]'
                : 'border-[#d7deec] bg-white text-[#4f5d75] hover:border-[#24d5d1] hover:text-[#0d1b3e]'
            )}
          >
            <SlidersHorizontal size={14} />
            Filtres
          </button>

          {/* Gender filter pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.value}
                onClick={() => updateParam('genre', g.value)}
                className={cn(
                  'whitespace-nowrap rounded-full border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] transition-all',
                  currentGender === g.value
                    ? 'border-[#24d5d1] bg-white text-[#0f8f85]'
                    : 'border-[#d7deec] bg-white text-[#55627a] hover:border-[#24d5d1] hover:text-[#0d1b3e]'
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {/* Sort */}
          <div className="relative min-w-0 flex-1 sm:flex-none">
            <select
              value={currentSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="input-dark w-full appearance-none rounded-full !border-[#d7deec] !bg-white py-2.5 pr-8 text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer sm:w-auto"
              style={{ paddingRight: '2rem' }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66748d] pointer-events-none" />
          </div>

          {/* View toggle */}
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

      {/* Filters panel */}
      {filtersOpen && (
        <div className="mb-4 animate-fade-in rounded-[18px] border border-[#e6ebf3] bg-white p-4 sm:mb-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#e7edf5] pb-3 sm:mb-5">
            <h3 className="text-lg font-bold text-[#0d1b3e]">Filtres</h3>
            <button onClick={() => setFiltersOpen(false)} className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#66748d] transition-colors hover:text-[#0d1b3e]">
              Fermer ✕
            </button>
          </div>
          <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-end md:gap-5">
            {/* Sélecteur Catégorie */}
            <div className="w-full md:flex-1 relative">
              <label className="mb-2 block pl-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#66748d]">Catégorie</label>
              <div className="relative">
                <select 
                  value={currentCategory}
                  onChange={(e) => updateParam('categorie', e.target.value)}
                  className="input-luxury w-full appearance-none !border-[#d7deec] !bg-white pr-8 py-2.5 text-sm cursor-pointer"
                >
                  <option value="">Toutes les catégories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>{cat.name}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66748d] pointer-events-none" />
              </div>
            </div>

            {/* Sélecteur Budget */}
            <div className="w-full md:flex-1 relative">
              <label className="mb-2 block pl-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#66748d]">Budget (FCFA)</label>
              <div className="relative">
                <select
                  value={`${searchParams.get('minPrice') || ''}-${searchParams.get('maxPrice') || ''}`}
                  onChange={(e) => {
                    const [min, max] = e.target.value.split('-');
                    updateParam('minPrice', min);
                    updateParam('maxPrice', max);
                  }}
                  className="input-luxury w-full appearance-none !border-[#d7deec] !bg-white pr-8 py-2.5 text-sm cursor-pointer"
                >
                  <option value="-">Tous les budgets</option>
                  <option value="0-50000">Moins de 50 000</option>
                  <option value="50000-150000">50 000 – 150 000</option>
                  <option value="150000-300000">150 000 – 300 000</option>
                  <option value="300000-">Plus de 300 000</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66748d] pointer-events-none" />
              </div>
            </div>
            
            {/* Actions */}
            <div className="mt-1 flex w-full flex-row justify-end gap-3 md:mt-0 md:w-auto md:flex-col">
               {(currentCategory || searchParams.get('minPrice') || currentGender !== 'all') && (
                 <button onClick={() => router.push('/catalogue')} className="flex-1 whitespace-nowrap rounded-full border border-[#d7deec] bg-white px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#66748d] transition-colors hover:border-[#24d5d1] hover:text-[#0d1b3e]">
                   Réinitialiser
                 </button>
               )}
            </div>
          </div>
        </div>
      )}

      {/* Products grid */}
      {products.length === 0 ? (
        <div className="surface-card px-6 py-20 text-center">
          <p className="mb-3 text-2xl font-bold text-[#0d1b3e]">Aucun produit trouvé</p>
          <p className="text-sm text-[#55627a]">Essayez d'autres filtres ou revenez plus tard.</p>
        </div>
      ) : (
        <div className={cn(
          'grid gap-2 sm:gap-2.5 lg:gap-3',
          view === 'grid'
            ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
            : 'grid-cols-1'
        )}>
          {products.map((product) => (
            <ProductCard key={product.id} {...product} flat />
          ))}
        </div>
      )}
    </div>
  )
}
