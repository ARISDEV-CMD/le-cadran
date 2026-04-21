import { Suspense } from 'react'
import { Metadata } from 'next'
import { unstable_cache } from 'next/cache'

import CatalogueClient from './CatalogueClient'
import SearchEngineConsoleLog from '@/components/debug/SearchEngineConsoleLog'
import { getProductListing } from '@/lib/products'
import prisma from '@/lib/prisma'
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
  description: 'Decouvrez toute notre collection de montres et bijoux de luxe.',
}

export const dynamic = 'force-dynamic'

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

  const mappedProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    slug: product.slug,
    price: product.price,
    comparePrice: product.comparePrice,
    brand: product.brand?.name ?? null,
    category: product.category.name,
    stock: product.stock,
    featured: product.isFeatured,
    image: getPreferredProductImageUrl(product.images) ?? null,
    images: product.images.map((item) => item.url),
    gender: product.gender,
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
      <Suspense fallback={<div className="py-20 text-center text-[#66748d]">Chargement...</div>}>
        <CatalogueClient products={mappedProducts} total={total} categories={categories} />
      </Suspense>
    </div>
  )
}
