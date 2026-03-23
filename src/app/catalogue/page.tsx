import { Suspense } from 'react'
import { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import CartDrawer from '@/components/layout/CartDrawer'
import CatalogueClient from './CatalogueClient'
import prisma from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { getDescendantCategoryIds } from '@/lib/category-tree'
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

export const dynamic = 'force-dynamic'

async function getProducts(searchParams: Record<string, string | undefined>) {
  const where: Prisma.ProductWhereInput = { isActive: true }

  if (searchParams.genre && searchParams.genre !== 'all') {
    where.gender = searchParams.genre.toUpperCase() as any
  }
  if (searchParams.featured === 'true') {
    where.isFeatured = true
  }
  if (searchParams.search) {
    where.OR = [
      { name: { contains: searchParams.search, mode: 'insensitive' } },
      { brand: { name: { contains: searchParams.search, mode: 'insensitive' } } },
    ]
  }

  const minPrice = searchParams.minPrice ? parseFloat(searchParams.minPrice) : undefined
  const maxPrice = searchParams.maxPrice ? parseFloat(searchParams.maxPrice) : undefined
  if (minPrice || maxPrice) {
    where.price = { ...(minPrice ? { gte: minPrice } : {}), ...(maxPrice ? { lte: maxPrice } : {}) }
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' }
  if (searchParams.sort === 'price-asc') orderBy = { price: 'asc' }
  else if (searchParams.sort === 'price-desc') orderBy = { price: 'desc' }
  else if (searchParams.sort === 'newest') orderBy = { createdAt: 'desc' }

  try {
    const categories = await getCachedCategories()

    if (searchParams.categorie) {
      const ids = getDescendantCategoryIds(categories, searchParams.categorie)
      where.categoryId = { in: ids ?? [] }
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          slug: true,
          price: true,
          comparePrice: true,
          stock: true,
          isFeatured: true,
          gender: true,
          category: { select: { name: true } },
          brand: { select: { name: true } },
          images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } }
        },
        orderBy,
        take: 25,
        skip: searchParams.page ? (parseInt(searchParams.page) - 1) * 25 : 0,
      }),
      prisma.product.count({ where }),
    ])
    return { products, total, categories }
  } catch {
    return { products: [], total: 0, categories: [] }
  }
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | undefined>>
}) {
  const resolved = (await searchParams) ?? {}
  const { products, total, categories } = await getProducts(resolved)

  const mappedProducts = products.map(p => ({
    id: p.id, name: p.name, description: p.description, slug: p.slug, price: p.price,
    comparePrice: p.comparePrice, brand: p.brand?.name ?? null, category: p.category.name,
    stock: p.stock, featured: p.isFeatured, image: getPreferredProductImageUrl(p.images) ?? null,
    gender: p.gender,
  }))

  return (
    <>
      <Navbar />
      <CartDrawer />
      <main className="min-h-screen bg-[#f4f7fb]">
        <div className="page-shell py-4 sm:py-8">
          <div className="surface-card overflow-hidden">
            <div className="grid gap-4 px-4 py-4 sm:px-7 sm:py-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:py-8">
              <div>
                <p className="page-kicker text-[10px] sm:text-[11px]">Catalogue</p>
                <h1 className="mt-2 text-[1.55rem] font-bold leading-tight text-[#0d1b3e] sm:mt-3 sm:text-[2.4rem] md:page-title">
                  Notre collection
                </h1>
                <p className="mt-2 max-w-2xl text-[13px] leading-5 text-[#55627a] sm:mt-3 sm:text-base sm:leading-7 md:page-copy">
                  Montres, bijoux et accessoires organisés pour une exploration plus claire, avec filtres rapides et navigation marchande.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="surface-card-muted px-3 py-3 sm:px-4 sm:py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#66748d]">Produits</p>
                  <p className="mt-2 text-lg font-bold text-[#0d1b3e] sm:text-2xl">{total}</p>
                </div>
                <div className="surface-card-muted px-3 py-3 sm:px-4 sm:py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#66748d]">Univers</p>
                  <p className="mt-2 text-lg font-bold text-[#0d1b3e] sm:text-2xl">{categories.length}</p>
                </div>
                <div className="surface-card-muted px-3 py-3 sm:px-4 sm:py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#66748d]">Vue</p>
                  <p className="mt-2 text-[11px] font-semibold leading-4 text-[#0f8f85] sm:text-sm">Marketplace claire</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Suspense fallback={<div className="py-20 text-center text-[#66748d]">Chargement...</div>}>
          <CatalogueClient products={mappedProducts} total={total} categories={categories} />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
