import { Suspense } from 'react'
import { Search } from 'lucide-react'
import { unstable_cache } from 'next/cache'

import SearchEngineConsoleLog from '@/components/debug/SearchEngineConsoleLog'
import ProductCard from '@/components/shop/ProductCard'
import ProductFilters from '@/components/shop/ProductFilters'
import MobileProductQuickFilters from '@/components/shop/MobileProductQuickFilters'
import Pagination from '@/components/ui/Pagination'
import { Skeleton } from '@/components/ui/Skeleton'
import { prisma } from '@/lib/prisma'
import { getProductListing } from '@/lib/products'
import { buildRobots } from '@/lib/seo'
import { getPreferredProductImageUrl } from '@/lib/utils'
import type { ProductFilters as Filters } from '@/types'
import type { Metadata } from 'next'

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

export const metadata: Metadata = {
  title: 'Catalogue interne',
  description: 'Vue interne du catalogue Le Cadran.',
  alternates: {
    canonical: '/catalogue',
  },
  robots: buildRobots(false, true),
}
export const revalidate = 120

const SHOP_PRODUCTS_HERO_IMAGE = '/images/banair/all_product.png'

export default async function ProductsPage({ searchParams }: PageProps) {
  const resolved = (await searchParams) ?? {}
  const page = Number((resolved as any).page ?? 1)
  const filters: Filters = { ...(resolved as any), page, pageSize: 12 }

  const [{ data: products, total, totalPages, source }, categories, brands] = await Promise.all([
    getProducts(filters),
    getCategories(),
    getBrands(),
  ])

  const cardProducts = (products ?? []).map((product: any) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    slug: product.slug,
    price: product.price,
    comparePrice: product.comparePrice,
    image: getPreferredProductImageUrl(product.images ?? []) ?? null,
    images: (product.images ?? []).map((item: { url: string }) => item.url),
    brand: product.brand?.name ?? null,
    category: product.category?.name ?? '',
    stock: product.stock,
    featured: product.isFeatured,
    gender: product.gender,
  }))

  return (
    <div className="min-h-screen bg-white pb-20">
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

      <div
        className="relative left-1/2 right-1/2 h-[120px] w-screen -translate-x-1/2 overflow-hidden bg-[#eef2f7] bg-cover bg-center bg-no-repeat sm:h-[165px] lg:h-[250px] xl:h-[300px]"
        style={{ backgroundImage: `url('${SHOP_PRODUCTS_HERO_IMAGE}')` }}
      />

      <div className="mx-auto max-w-7xl px-1.5 pt-4 md:px-8 md:pt-5">
        <div className="flex gap-8">
          <aside className="hidden w-64 flex-shrink-0 lg:block">
            <div className="sticky top-[7.5rem]">
              <ProductFilters categories={categories} brands={brands} currentFilters={filters} />
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-4 lg:hidden">
              <MobileProductQuickFilters categories={categories} />
            </div>

            <Suspense
              fallback={
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <Skeleton key={index} className="aspect-[3/4] rounded-lg" />
                  ))}
                </div>
              }
            >
              {cardProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3 md:gap-3.5">
                  {cardProducts.map((product: any) => (
                    <ProductCard key={product.id} {...product} flat />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-[#e2e8f0] bg-white py-24 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                    <Search size={28} className="text-[#cbd5e1]" />
                  </div>
                  <p className="mb-2 text-lg font-semibold text-[#0d1b3e]">Aucun produit trouve</p>
                  <p className="text-sm text-[#637089]">Essayez de modifier vos filtres de recherche</p>
                </div>
              )}
            </Suspense>

            <div className="mt-10">
              <p className="mb-3 text-center text-sm text-[#637089]">
                Page <span className="font-semibold text-[#0d1b3e]">{page}</span> sur {totalPages || 1}
              </p>

              {totalPages > 1 && (
                <Pagination currentPage={page} totalPages={totalPages} filters={filters} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
