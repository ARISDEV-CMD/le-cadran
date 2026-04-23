import { Suspense } from 'react'
import { Metadata } from 'next'
import { unstable_cache } from 'next/cache'

import CatalogueClient from './CatalogueClient'
import SearchEngineConsoleLog from '@/components/debug/SearchEngineConsoleLog'
import { getProductListing } from '@/lib/products'
import prisma from '@/lib/prisma'
import { buildRobots, buildUrl, getDefaultOgImages } from '@/lib/seo'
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

export const revalidate = 120

type CatalogueSearchParams = Record<string, string | undefined>

function normalizeSearchParam(value?: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function buildCatalogueCanonical(searchParams: CatalogueSearchParams) {
  const params = new URLSearchParams()
  const category = normalizeSearchParam(searchParams.categorie)

  if (category) {
    params.set('categorie', category)
  }

  return buildUrl('/catalogue', params.size > 0 ? params : undefined)
}

function shouldIndexCataloguePage(searchParams: CatalogueSearchParams) {
  const page = Number(searchParams.page ?? '1')
  const hasSearch = Boolean(normalizeSearchParam(searchParams.search))
  const hasExtraFilters =
    Boolean(normalizeSearchParam(searchParams.minPrice)) ||
    Boolean(normalizeSearchParam(searchParams.maxPrice)) ||
    searchParams.inStock === 'true' ||
    searchParams.featured === 'true' ||
    searchParams.promo === 'true' ||
    searchParams.sale === 'true' ||
    (normalizeSearchParam(searchParams.sort) ?? 'newest') !== 'newest' ||
    Boolean(normalizeSearchParam(searchParams.genre))

  return !hasSearch && page <= 1 && !hasExtraFilters
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<CatalogueSearchParams>
}): Promise<Metadata> {
  const resolved = (await searchParams) ?? {}
  const categories = await getCachedCategories()
  const categorySlug = normalizeSearchParam(resolved.categorie)
  const categoryName = categorySlug ? categories.find((category) => category.slug === categorySlug)?.name ?? null : null
  const canonical = buildCatalogueCanonical(resolved)
  const indexPage = shouldIndexCataloguePage(resolved)
  const title = categoryName ? `${categoryName} | Catalogue Le Cadran` : 'Catalogue | Montres, bijoux et accessoires'
  const description = categoryName
    ? `Decouvrez notre selection ${categoryName.toLowerCase()} sur Le Cadran, avec livraison a Douala et partout au Cameroun.`
    : 'Parcourez le catalogue Le Cadran : montres, bijoux et accessoires disponibles a Douala et partout au Cameroun.'

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      url: canonical,
      title,
      description,
      images: getDefaultOgImages(),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: getDefaultOgImages().map((image) => image.url),
    },
    robots: buildRobots(indexPage, true),
  }
}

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
  searchParams?: Promise<CatalogueSearchParams>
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
