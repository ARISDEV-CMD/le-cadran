import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import ProductGallery from '@/components/shop/ProductGallery'
import ProductInfo from '@/components/shop/ProductInfo'
import ProductCard from '@/components/shop/ProductCard'
import { auth } from '@/lib/auth'
import {
  getStorefrontPlacementDefinition,
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  inferPrimaryStorefrontBlock,
  isStorefrontPlacementKey,
  STOREFRONT_BLOCK_QUERY_PARAM,
  type StorefrontPlacementKey,
} from '@/lib/home-sections'
import { getPreferredProductImageUrl } from '@/lib/utils'
import { getProductDescriptionExcerpt } from '@/lib/product-format'
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  buildRobots,
  getDefaultOgImages,
} from '@/lib/seo'

const levelWeights: Record<string, number> = { NONE: 0, SILVER: 1, GOLD: 2, PLATINUM: 3 }
export const dynamic = 'force-dynamic'

interface PageProps {
  params?: Promise<{ slug: string }>
  searchParams?: Promise<Record<string, string | undefined>>
}

const getProduct = unstable_cache(async (slug: string) => {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images:   { orderBy: { position: 'asc' } },
      category: { include: { parent: true } },
      brand:    true,
      variants: true,
      specs:    true,
      tags:     true,
    },
  })
}, ['product-detail'], { revalidate: 300, tags: ['products'] })

const TOP_SELLER_ORDER_STATUSES = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const

const getRelatedProducts = unstable_cache(async (
  storefrontBlock: StorefrontPlacementKey | null,
  categoryId: string,
  productId: string
) => {
  const include = {
    images: { orderBy: { position: 'asc' }, take: 4 },
    category: { select: { name: true } },
    brand: { select: { name: true } },
  } as const

  if (storefrontBlock === 'topSelling') {
    const topSellingRows = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        productId: { not: productId },
        order: {
          status: { in: [...TOP_SELLER_ORDER_STATUSES] },
        },
        product: {
          isActive: true,
        },
      },
      _sum: { quantity: true },
      orderBy: {
        _sum: { quantity: 'desc' },
      },
      take: 4,
    })

    const orderedIds = topSellingRows.map((row) => row.productId)
    if (orderedIds.length === 0) return []

    const products = await prisma.product.findMany({
      where: { id: { in: orderedIds } },
      include,
    })

    const productMap = new Map(products.map((product) => [product.id, product]))
    return orderedIds.flatMap((id) => {
      const product = productMap.get(id)
      return product ? [product] : []
    })
  }

  const storefrontWhere =
    storefrontBlock === 'featured'
      ? { isFeatured: true }
      : storefrontBlock === 'promo'
        ? { comparePrice: { not: null } }
        : storefrontBlock === 'selection'
          ? { tags: { some: { tag: HOME_SELECTION_TAG } } }
          : storefrontBlock === 'spotlight'
            ? { tags: { some: { tag: HOME_SPOTLIGHT_TAG } } }
            : storefrontBlock === 'latest'
              ? {}
              : { categoryId }

  return prisma.product.findMany({
    where: {
      isActive: true,
      id: { not: productId },
      ...storefrontWhere,
    },
    take: 4,
    orderBy:
      storefrontBlock === 'latest'
        ? { createdAt: 'desc' }
        : [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    include,
  })
}, ['product-related'], { revalidate: 300, tags: ['products', 'orders'] })

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params
  if (!resolvedParams?.slug) return { title: 'Produit introuvable' }

  const product = await getProduct(resolvedParams.slug)
  if (!product) return { title: 'Produit introuvable' }
  const description = getProductDescriptionExcerpt(product.description, 160)
  const canonical = `/shop/products/${product.slug}`
  const images =
    product.images.length > 0
      ? product.images.map((image) => ({ url: absoluteUrl(image.url), alt: product.name }))
      : getDefaultOgImages()

  return {
    title: product.brand?.name ? `${product.name} | ${product.brand.name}` : product.name,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      url: canonical,
      title: product.name,
      description,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description,
      images: images.map((image) => image.url),
    },
    robots: buildRobots(true, true),
  }
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = (await searchParams) ?? {}
  if (!resolvedParams?.slug) notFound()

  const product = await getProduct(resolvedParams.slug)
  if (!product) notFound()

  const requestedStorefrontBlock = isStorefrontPlacementKey(
    resolvedSearchParams[STOREFRONT_BLOCK_QUERY_PARAM]
  )
    ? resolvedSearchParams[STOREFRONT_BLOCK_QUERY_PARAM]
    : null
  const relatedStorefrontBlock =
    requestedStorefrontBlock ??
    inferPrimaryStorefrontBlock({
      comparePrice: product.comparePrice,
      isFeatured: product.isFeatured,
      tags: product.tags,
    })
  const relatedStorefrontPlacement = getStorefrontPlacementDefinition(relatedStorefrontBlock)

  const minVipLevel = (product as any).minVipLevel ?? 'NONE'
  const user =
    minVipLevel !== 'NONE'
      ? await auth().then((session) =>
          session?.user?.id
            ? prisma.user.findUnique({ where: { id: session.user.id }, select: { vipLevel: true } })
            : null
        )
      : null

  const userVipLevel = user?.vipLevel ?? 'NONE'
  const isVipLocked = levelWeights[minVipLevel] > levelWeights[userVipLevel]

  // Produits similaires
  const related = await getRelatedProducts(relatedStorefrontBlock, product.categoryId, product.id)
  const productUrl = absoluteUrl(`/shop/products/${product.slug}`)
  const productDescription = getProductDescriptionExcerpt(product.description, 160)
  const productImages =
    product.images.length > 0
      ? product.images.map((image) => absoluteUrl(image.url))
      : getDefaultOgImages().map((image) => image.url)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Accueil', url: absoluteUrl('/') },
    { name: 'Catalogue', url: absoluteUrl('/catalogue') },
    {
      name: product.category.name,
      url: absoluteUrl(`/catalogue?categorie=${encodeURIComponent(product.category.slug)}`),
    },
    { name: product.name, url: productUrl },
  ])
  const productJsonLd = buildProductJsonLd({
    name: product.name,
    description: productDescription,
    url: productUrl,
    images: productImages,
    price: product.price,
    availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    brand: product.brand?.name ?? null,
    category: product.category.name,
  })

  const relatedCards = related.map((p) => ({
    id:           p.id,
    name:         p.name,
    description:  p.description,
    slug:         p.slug,
    price:        p.price,
    comparePrice: p.comparePrice,
    image:        getPreferredProductImageUrl(p.images) ?? null,
    images:       p.images.map((item) => item.url),
    brand:        p.brand?.name ?? null,
    category:     p.category.name,
    stock:        p.stock,
    featured:     p.isFeatured,
    gender:       p.gender,
    storefrontBlock: relatedStorefrontBlock,
  }))

  return (
    <div className="min-h-screen bg-[#fbfcfe] pb-1 pt-16 sm:pb-16 sm:pt-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="page-shell">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-x-2 gap-y-1 overflow-x-auto py-4 text-[10px] uppercase tracking-[0.16em] text-[#7b849b] sm:flex-wrap sm:py-6 sm:text-xs sm:tracking-[0.2em]">
          <Link href="/" className="transition-colors hover:text-[#0f8f85]">Accueil</Link>
          <span className="text-[#c7d2e3]">/</span>
          <Link href="/catalogue" className="transition-colors hover:text-[#0f8f85]">Catalogue</Link>
          <span className="text-[#c7d2e3]">/</span>
          <Link
            href={`/catalogue?categorie=${encodeURIComponent(product.category.slug)}`}
            className="min-w-max transition-colors hover:text-[#0f8f85] sm:min-w-0 sm:break-words"
          >
            {product.category.name}
          </Link>
          <span className="text-[#c7d2e3]">/</span>
          <span className="min-w-max text-[#0d1b3e] sm:min-w-0 sm:break-words">{product.name}</span>
        </nav>

        {/* ── Product ── */}
        <div className="grid grid-cols-1 gap-5 rounded-[14px] bg-white p-2.5 sm:rounded-xl sm:p-5 lg:grid-cols-2 lg:gap-10 xl:gap-16 xl:p-8">
          <ProductGallery images={product.images as any} productName={product.name} videoUrl={(product as any).videoUrl} model3dUrl={(product as any).model3dUrl} />
          <ProductInfo product={product as any} isVipLocked={isVipLocked} minVipLevel={minVipLevel} />
        </div>

        {/* ── Specs ── */}
        {product.specs.length > 0 && (
          <div className="mt-8 rounded-[14px] bg-white p-4 sm:mt-12 sm:rounded-xl sm:p-6">
            <h2 className="mb-4 text-xl font-bold text-[#0d1b3e] sm:mb-6 sm:text-2xl">Caractéristiques</h2>
            <div className="grid grid-cols-1 gap-0 overflow-hidden rounded-[14px] bg-[#fcfdff] md:grid-cols-2">
              {product.specs.map((spec) => (
                <div
                  key={spec.id}
                  className="flex items-center gap-3 bg-white px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4"
                >
                  <span className="w-28 flex-shrink-0 text-[10px] uppercase tracking-[0.16em] text-[#7b849b] sm:w-40 sm:text-xs sm:tracking-[0.18em]">
                    {spec.label}
                  </span>
                  <span className="text-[13px] text-[#1d2850] sm:text-sm">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Related products ── */}
        {related.length > 0 && (
          <div className="mt-8 sm:mt-12">
            <div className="mb-5 sm:mb-8">
              <p className="section-subtitle mb-2">
                {relatedStorefrontPlacement ? 'Du meme bloc homepage' : 'Vous aimerez aussi'}
              </p>
              <h2 className="text-xl font-bold text-[#0d1b3e] sm:text-2xl">
                {relatedStorefrontPlacement?.title ?? 'Pieces similaires'}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
              {relatedCards.map((p) => <ProductCard key={p.id} {...p} flat />)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
