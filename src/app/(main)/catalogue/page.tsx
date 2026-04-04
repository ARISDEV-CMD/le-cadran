import { Suspense } from 'react'
import { Metadata } from 'next'
import CatalogueClient from './CatalogueClient'
import SearchEngineConsoleLog from '@/components/debug/SearchEngineConsoleLog'
import { getProductListing } from '@/lib/products'
import prisma from '@/lib/prisma'
import { unstable_cache } from 'next/cache'
import { getPreferredProductImageUrl } from '@/lib/utils'

const getCachedCategories = unstable_cache(
  async () => {
    return prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, parentId: true },
    })
  },
  ['catalogue-categories'],
  { revalidate: 3600, tags: ['categories'] }
)

export const metadata: Metadata = {
  title: 'Catalogue - Montres & Bijoux',
  description: 'Découvrez toute notre collection de montres et bijoux de luxe.',
}

export const revalidate = 60

async function getProducts(searchParams: Record<string, string | undefined>) {
  try {
    const [categories, listing] = await Promise.all([
      getCachedCategories(),
      getProductListing({
        page: searchParams.page,
        pageSize: 25,
        category: searchParams.categorie,
        search: searchParams.search,
        minPrice: searchParams.minPrice,
        maxPrice: searchParams.maxPrice,
        inStock: searchParams.inStock,
        featured: searchParams.featured,
        sale: searchParams.promo === 'true' || searchParams.sale === 'true',
        sortBy:
          searchParams.sort === 'price-asc'
            ? 'price_asc'
            : searchParams.sort === 'price-desc'
              ? 'price_desc'
              : searchParams.sort === 'featured'
                ? 'featured'
                : 'newest',
        gender: searchParams.genre,
      }),
    ])

    return { products: listing.data, total: listing.total, categories, source: listing.source }
  } catch {
    return { products: [], total: 0, categories: [], source: 'postgres' as const }
  }
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | undefined>>
}) {
  const resolved = (await searchParams) ?? {}
  const { products, total, categories, source } = await getProducts(resolved)

  const mappedProducts = products.map(p => ({
    id: p.id, name: p.name, description: p.description, slug: p.slug, price: p.price,
    comparePrice: p.comparePrice, brand: p.brand?.name ?? null, category: p.category.name,
    stock: p.stock, featured: p.isFeatured, image: getPreferredProductImageUrl(p.images) ?? null,
    images: p.images.map((item) => item.url),
    gender: p.gender,
  }))

  return (
    <div className="min-h-full bg-white">
      <SearchEngineConsoleLog
        scope="catalogue-page"
        source={source}
        details={{
          query: resolved.search ?? '',
          category: resolved.categorie ?? null,
          total,
        }}
      />
      <div className="page-shell pt-4 pb-0 sm:pt-7 sm:pb-0">
        <div className="px-0 py-2 sm:px-0 sm:py-3">
          <p className="page-kicker text-[10px] sm:text-[11px]">Catalogue</p>
          <h1 className="mt-2 text-[1.5rem] font-bold leading-tight text-[#0d1b3e] sm:mt-2.5 sm:text-[2.2rem] md:page-title">
            Notre collection
          </h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-5 text-[#5b6880] sm:mt-2.5 sm:text-[15px] sm:leading-6 md:page-copy">
            Montres, bijoux et accessoires organisés pour une exploration plus claire, avec filtres rapides et navigation marchande.
          </p>
        </div>
      </div>
      <Suspense fallback={<div className="py-20 text-center text-[#66748d]">Chargement...</div>}>
        <CatalogueClient products={mappedProducts} total={total} categories={categories} />
      </Suspense>
    </div>
  )
}
