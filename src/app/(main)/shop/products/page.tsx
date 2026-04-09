import { Suspense } from 'react'
import { prisma } from '@/lib/prisma'
import SearchEngineConsoleLog from '@/components/debug/SearchEngineConsoleLog'
import ProductCard from '@/components/shop/ProductCard'
import ProductFilters from '@/components/shop/ProductFilters'
import ProductSort from '@/components/shop/ProductSort'
import Pagination from '@/components/ui/Pagination'
import { Skeleton } from '@/components/ui/Skeleton'
import { Search } from 'lucide-react'
import type { ProductFilters as Filters } from '@/types'
import { getPreferredProductImageUrl } from '@/lib/utils'
import { unstable_cache } from 'next/cache'
import { getProductListing } from '@/lib/products'

interface PageProps {
  searchParams?: Promise<Filters & { page?: string }>
}

async function getProducts(filters: Filters) {
  return getProductListing(filters)
}

const getCategories = unstable_cache(async () => {
  return prisma.category.findMany({ where: { parentId: null }, orderBy: { name: 'asc' } })
}, ['shop-products-categories'], { revalidate: 3600, tags: ['categories'] })

const getBrands = unstable_cache(async () => {
  return prisma.brand.findMany({ orderBy: { name: 'asc' } })
}, ['shop-products-brands'], { revalidate: 3600, tags: ['brands'] })

export const metadata = { title: 'Catalogue — Le Cadran' }
export const revalidate = 60

export default async function ProductsPage({ searchParams }: PageProps) {
  const resolved = (await searchParams) ?? {}
  const page = Number((resolved as any).page ?? 1)
  const filters: Filters = { ...(resolved as any), page, pageSize: 12 }

  const [{ data: products, total, totalPages, source }, categories, brands] = await Promise.all([
    getProducts(filters),
    getCategories(),
    getBrands(),
  ])

  const cardProducts = (products ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    slug: p.slug,
    price: p.price,
    comparePrice: p.comparePrice,
    image: getPreferredProductImageUrl(p.images ?? []) ?? null,
    images: (p.images ?? []).map((item: { url: string }) => item.url),
    brand: p.brand?.name ?? null,
    category: p.category?.name ?? '',
    stock: p.stock,
    featured: p.isFeatured,
    gender: p.gender,
  }))

  return (
    <div className="min-h-screen bg-white pt-24 pb-20">
      <SearchEngineConsoleLog
        scope="shop-products-page"
        source={source}
        details={{
          query: filters.search ?? '',
          category: filters.category ?? null,
          brand: filters.brand ?? null,
          total,
          page,
        }}
      />
      <div className="max-w-7xl mx-auto px-1.5 md:px-8">

        {/* ── Header ── */}
        <div className="py-10 text-center">
          <p className="page-kicker mb-3">Boutique</p>
          <h1 className="page-title">Notre Catalogue</h1>
          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent mx-auto mt-4 mb-3" />
          <p className="text-[#637089] text-sm">
            <span className="font-semibold text-[#0d1b3e]">{total}</span> pièce{total > 1 ? 's' : ''} disponible{total > 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex gap-8">
          {/* ── Sidebar ── */}
          <aside className="hidden w-64 flex-shrink-0 lg:block">
            <div className="sticky top-[7.5rem]">
              <ProductFilters
                categories={categories}
                brands={brands}
                currentFilters={filters}
              />
            </div>
          </aside>

          {/* ── Main ── */}
          <div className="flex-1 min-w-0">
            <div className="mb-6 flex items-center justify-between gap-3">
              <p className="text-sm text-[#637089]">
                Page <span className="font-semibold text-[#0d1b3e]">{page}</span> sur {totalPages || 1}
              </p>
              <div className="lg:hidden">
                <ProductSort currentSort={filters.sortBy} />
              </div>
            </div>

            {/* Grid */}
            <Suspense fallback={
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[3/4] rounded-lg" />
                ))}
              </div>
            }>
              {cardProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3 md:gap-3.5">
                  {cardProducts.map((product: any) => <ProductCard key={product.id} {...product} flat />)}
                </div>
              ) : (
                <div className="text-center py-24 bg-white rounded-lg border border-[#e2e8f0]">
                  <div className="w-16 h-16 bg-[#f8fafc] rounded-md flex items-center justify-center mx-auto mb-4 border border-[#e2e8f0]">
                    <Search size={28} className="text-[#cbd5e1]" />
                  </div>
                  <p className="font-semibold text-[#0d1b3e] text-lg mb-2">Aucun produit trouvé</p>
                  <p className="text-[#637089] text-sm">Essayez de modifier vos filtres de recherche</p>
                </div>
              )}
            </Suspense>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-12">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  filters={filters}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
