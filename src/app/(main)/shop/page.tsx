import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import PlusMotionIcon from '@/components/lottie/PlusMotionIcon'
import {
  ChevronRight,
} from 'lucide-react'
import HorizontalProductRow from '@/components/shop/HorizontalProductRow'
import BrandCarousel from '@/components/shop/BrandCarousel'
import MobileHeroCarousel from '@/components/shop/MobileHeroCarousel'
import MobilePromoCarousel from '@/components/shop/MobilePromoCarousel'
import MarketplacePriceRow from '@/components/shop/MarketplacePriceRow'
import OccasionPacksSection, { type OccasionPack } from '@/components/shop/OccasionPacksSection'
import { unstable_cache } from 'next/cache'
import type { Gender } from '@prisma/client'

import { prisma } from '@/lib/prisma'
import { CONTACT } from '@/lib/contact'
import {
  buildStorefrontBlockCatalogueHref,
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  type StorefrontPlacementKey,
} from '@/lib/home-sections'
import { getProductDescriptionPlainText } from '@/lib/product-format'
import { buildRobots, DEFAULT_SEO_DESCRIPTION, getDefaultOgImages } from '@/lib/seo'
import { cn, formatPrice, getDiscountPercent, getPreferredProductImageUrl } from '@/lib/utils'
import StorefrontPromoPoster, { type StorefrontPromoPosterConfig } from '@/components/shop/StorefrontPromoPoster'

export const metadata: Metadata = {
  title: 'Accueil boutique',
  description: DEFAULT_SEO_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    url: '/',
    title: 'Accueil boutique | Le Cadran',
    description: DEFAULT_SEO_DESCRIPTION,
    images: getDefaultOgImages(),
  },
  robots: buildRobots(false, true),
}

export const revalidate = 300

type ProductLite = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  comparePrice: number | null
  stock: number
  isFeatured: boolean
  gender: Gender
  images: Array<{ url: string; isPrimary?: boolean; position?: number }>
  category: { name: string }
  brand: { name: string } | null
}

function categoryHref(slug: string) {
  const params = new URLSearchParams()
  params.set('categorie', slug)
  params.set('page', '1')
  return `/catalogue?${params.toString()}`
}

function mapProductCard(product: ProductLite, storefrontBlock?: StorefrontPlacementKey | null) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    comparePrice: product.comparePrice,
    image: getPreferredProductImageUrl(product.images) ?? null,
    images: product.images.map((item) => item.url),
    brand: product.brand?.name ?? null,
    category: product.category.name,
    stock: product.stock,
    featured: product.isFeatured,
    gender: product.gender,
    storefrontBlock: storefrontBlock ?? null,
    flat: true,
  }
}

function getProductTeaser(product: {
  description?: string | null
  brand?: { name: string } | string | null
  category: { name: string } | string
}) {
  const cleanedDescription = getProductDescriptionPlainText(product.description)
  const brandName = typeof product.brand === 'string' ? product.brand : product.brand?.name ?? null
  const categoryName = typeof product.category === 'string' ? product.category : product.category.name

  if (cleanedDescription) return cleanedDescription

  if (brandName) {
    return `Découvrez cette sélection ${categoryName.toLowerCase()} signée ${brandName} et ouvrez la fiche pour la suite.`
  }

  return `Découvrez cette pièce ${categoryName.toLowerCase()} et cliquez pour continuer la découverte.`
}

function SectionHeader({
  eyebrow: _eyebrow,
  title,
  description: _description,
  href,
  cta = 'Voir tout',
  badge,
}: {
  eyebrow: string
  title: string
  description: string
  href?: string
  cta?: string
  badge?: React.ReactNode
}) {
  return (
    <div className="mb-2 flex flex-col gap-4">
      <div className="hidden rounded-[7px] bg-[#0d1b3e] px-4 py-3 lg:flex lg:items-center lg:justify-between">
        <div className="relative min-w-0">
          <div className="flex items-center gap-3">
            <h2 className="truncate font-playfair text-[1.75rem] font-bold text-white xl:text-[1.95rem]">
              {title}
            </h2>
            {badge}
          </div>
        </div>

        {href ? (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[11px] bg-gray-50 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#0d1b3e]"
          >
            {cta}
            <PlusMotionIcon className="h-[15px] w-[15px]" size={15} />
          </Link>
        ) : null}
      </div>

      {/* Mobile-only compact header style */}
      {href ? (
        <div className="rounded-none bg-[#0d1b3e] px-3 py-2.5 sm:rounded-[12px] lg:hidden">
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[13px] font-black uppercase tracking-[0.08em] text-white">
                  {title}
                </span>
                {badge}
              </div>
            </div>

            <Link
              href={href}
              className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-white px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-[#0d1b3e]"
            >
              {cta}
              <PlusMotionIcon className="h-[13px] w-[13px]" size={13} />
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-none bg-[#0d1b3e] px-3 py-2.5 sm:rounded-[12px] lg:hidden">
          <div className="relative min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-[13px] font-black uppercase tracking-[0.08em] text-white">
                {title}
              </span>
              {badge}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const EDITORIAL_POSTERS: StorefrontPromoPosterConfig[] = [
  {
    image: '/images/portrait/le cadran (4).png',
    alt: 'Affiche editoriale Le Cadran - Montres',
    href: categoryHref('montres'),
    eyebrow: 'Montres',
    title: 'Style qui marque',
    subtitle: 'Des pieces fortes, choisies pour faire ressortir la presence au poignet.',
    footer: 'Explorer les montres',
    theme: 'montres',
  },
  {
    image: '/images/portrait/le cadran (5).png',
    alt: 'Affiche editoriale Le Cadran - Bijoux',
    href: categoryHref('bijoux'),
    eyebrow: 'Bijoux',
    title: "L'eclat juste",
    subtitle: 'Des finitions qui relevent une allure avec plus de finesse que de bruit.',
    footer: 'Voir les bijoux',
    theme: 'bijoux',
  },
  {
    image: '/images/portrait/le cadran (6).png',
    alt: 'Affiche editoriale Le Cadran - Selection Le Cadran',
    href: buildStorefrontBlockCatalogueHref('latest'),
    eyebrow: 'Selection',
    title: 'Le choix du moment',
    subtitle: 'Les coups de coeur de la boutique, reunis dans un meme elan de style.',
    footer: 'Tous les produits',
    theme: 'selection',
  },
]

const HOMEPAGE_EDGE_SHELL_CLASS = 'mx-auto max-w-[1320px] px-0 sm:px-6'
const HOMEPAGE_PRODUCT_SHELL_CLASS = 'mx-auto max-w-[1320px] px-0 sm:px-6'
const STOREFRONT_BLOCK_CLASS =
  'bg-white px-0 py-2.5 sm:px-3 sm:py-4 lg:px-4 lg:py-4 lg:shadow-[0_10px_24px_rgba(13,27,62,0.04)]'

const getFeaturedProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  return prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    take: 8,
    orderBy: { createdAt: 'desc' },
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })
}, ['shop-home-featured-products'], { revalidate: 300, tags: ['products'] })

const getHomeSelectionProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  return prisma.product.findMany({
    where: {
      isActive: true,
      tags: { some: { tag: HOME_SELECTION_TAG } },
    },
    take: 8,
    orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }, { createdAt: 'desc' }],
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })
}, ['shop-home-selection-products'], { revalidate: 300, tags: ['products'] })

const getPromoProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  return prisma.product.findMany({
    where: { isActive: true, comparePrice: { not: null } },
    take: 8,
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })
}, ['shop-home-promo-products'], { revalidate: 300, tags: ['products'] })

const getSpotlightProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  return prisma.product.findMany({
    where: {
      isActive: true,
      tags: { some: { tag: HOME_SPOTLIGHT_TAG } },
    },
    take: 8,
    orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }, { createdAt: 'desc' }],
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })
}, ['shop-home-spotlight-products'], { revalidate: 300, tags: ['products'] })

const getLatestProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  return prisma.product.findMany({
    where: { isActive: true },
    take: 3,
    orderBy: { createdAt: 'desc' },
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })
}, ['shop-home-latest-products'], { revalidate: 300, tags: ['products'] })

const TOP_SELLER_ORDER_STATUSES = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const

const getTopSellingProducts = unstable_cache(async (): Promise<ProductLite[]> => {
  const topSales = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: {
      order: {
        status: { in: [...TOP_SELLER_ORDER_STATUSES] },
      },
    },
    _sum: { quantity: true },
    orderBy: {
      _sum: { quantity: 'desc' },
    },
    take: 8,
  })

  if (topSales.length === 0) return []

  const products = await prisma.product.findMany({
    where: {
      id: { in: topSales.map((item) => item.productId) },
      isActive: true,
    },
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
      images: { orderBy: { position: 'asc' }, take: 4, select: { url: true, isPrimary: true, position: true } },
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  })

  const productMap = new Map(products.map((product) => [product.id, product]))

  return topSales.flatMap((item) => {
    const product = productMap.get(item.productId)
    return product ? [product] : []
  })
}, ['shop-home-top-selling-products'], { revalidate: 300, tags: ['orders', 'products'] })

export default async function ShopHomePage() {
  const featuredProducts = await getFeaturedProducts()
  const homeSelectionProducts = await getHomeSelectionProducts()
  const promoProducts = await getPromoProducts()
  const spotlightProducts = await getSpotlightProducts()
  const topSellingProducts = await getTopSellingProducts()
  const latestProducts = await getLatestProducts()

  const featuredCards = featuredProducts.map((product) => mapProductCard(product, 'featured'))
  const homeSelectionCards = homeSelectionProducts.map((product) => mapProductCard(product, 'selection'))
  const promoCards = promoProducts.map((product) => mapProductCard(product, 'promo'))
  const spotlightCards = spotlightProducts.map((product) => mapProductCard(product, 'spotlight'))
  const topSellingCards = topSellingProducts.map((product) => mapProductCard(product, 'topSelling'))
  const latestCards = latestProducts.map((product) => mapProductCard(product, 'latest'))
  const packPool = Array.from(
    new Map([...featuredCards, ...promoCards, ...topSellingCards, ...latestCards].map((product) => [product.id, product])).values()
  )
  const marketplaceShowcaseCards = Array.from(
    new Map([...promoCards, ...featuredCards, ...topSellingCards, ...latestCards].map((product) => [product.id, product])).values()
  ).slice(0, 4)
  const sideProducts = [promoCards[0], promoCards[1] ?? latestCards[1]].filter(
    (product): product is ReturnType<typeof mapProductCard> => Boolean(product)
  )
  const sideCardThemes = [
    {
      card: 'bg-[linear-gradient(135deg,#1e3a8a_0%,#1a2440_100%)] text-white',
      label: 'bg-[#ff5b3d] text-white',
      meta: 'text-white/92',
      price: 'text-white',
      compare: 'text-white/72',
      discount: 'bg-[#c8ff26] text-[#0d1b3e]',
      imageOverlay: 'from-[#1a2440]/10 via-[#1a2440]/15 to-[#1a2440]',
    },
    {
      card: 'bg-[linear-gradient(135deg,#1a2440_0%,#1e40af_100%)] text-white',
      label: 'bg-[#0d1b3e] text-[#7de8dc]',
      meta: 'text-white/90',
      price: 'text-white',
      compare: 'text-white/72',
      discount: 'bg-white text-[#1a2440]',
      imageOverlay: 'from-[#172554]/10 via-[#172554]/20 to-[#172554]',
    },
    {
      card: 'bg-[linear-gradient(135deg,#0d1b3e_0%,#133772_100%)] text-white',
      label: 'bg-[#1ecfc4] text-[#0d1b3e]',
      meta: 'text-white/88',
      price: 'text-white',
      compare: 'text-white/72',
      discount: 'bg-[#f5d000] text-[#0d1b3e]',
      imageOverlay: 'from-[#0d1b3e]/15 via-[#0d1b3e]/20 to-[#0d1b3e]',
    },
  ] as const

  const buildPackProducts = (startIndex: number) => {
    if (packPool.length === 0) return []

    return Array.from({ length: Math.min(3, packPool.length) }, (_, offset) => {
      return packPool[(startIndex + offset) % packPool.length]
    })
  }

  const occasionPacks: OccasionPack[] = packPool.length > 0
    ? [
        {
          eyebrow: 'Anniversaire',
          title: 'Pack Anniversaire',
          subtitle: 'Des pieces qui marquent le jour et laissent un vrai souvenir a offrir.',
          href: categoryHref('montres'),
          cta: 'Voir le pack',
          note: 'Idee cadeau',
          theme: 'celebration',
          products: buildPackProducts(0),
        },
        {
          eyebrow: 'Mariage',
          title: 'Pack Mariage',
          subtitle: 'Une composition plus elegante pour accompagner unions, ceremonies et grandes promesses.',
          href: categoryHref('bijoux'),
          cta: 'Explorer',
          note: 'Moment fort',
          theme: 'union',
          products: buildPackProducts(2),
        },
        {
          eyebrow: 'Couple',
          title: 'Pack Couple',
          subtitle: 'Des attentions choisies pour celebrer deux styles qui se repondent bien.',
          href: '/shop/products',
          cta: 'Decouvrir',
          note: 'A deux',
          theme: 'romance',
          products: buildPackProducts(4),
        },
        {
          eyebrow: 'Prestige',
          title: 'Pack Prestige',
          subtitle: 'Une selection plus marquee pour les cadeaux qu on veut rendre memorables.',
          href: '/shop/products',
          cta: 'Voir plus',
          note: 'Edition chic',
          theme: 'prestige',
          products: buildPackProducts(6),
        },
      ]
    : []

  return (
    <div className="bg-white text-charcoal" style={{ fontFamily: 'var(--font-dm)' }}>
      <section className="bg-[#f0f2f5]">
        <div
          className={cn(
            HOMEPAGE_EDGE_SHELL_CLASS,
            'grid gap-1.5 py-4 sm:gap-4 sm:py-5 md:grid-cols-[minmax(0,1.22fr)_290px] xl:grid-cols-[minmax(0,1.45fr)_390px]'
          )}
        >
          <div className="-mt-4 md:hidden">
            <MobileHeroCarousel />
          </div>
          <Link
            href="/catalogue?featured=true"
            className="group relative hidden overflow-hidden rounded-[10px] bg-[#1a2440] shadow-lg transition-all hover:shadow-xl sm:rounded-[12px] md:block"
          >
            <div className="relative aspect-[16/9] w-full sm:aspect-[21/9] lg:h-full">
              <Image
                src="/images/banair/main_banair.png"
                alt="Bannière principale Le Cadran"
                fill
                priority
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                sizes="(max-width: 1024px) 100vw, 920px"
              />
              <div className="absolute inset-0 bg-black/5 transition-colors group-hover:bg-black/0" />
            </div>
            {/* Mobile-only subtle label */}
            <div className="absolute bottom-4 left-4 rounded-full bg-midnight/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d8ff2d] backdrop-blur-sm lg:hidden">
              Le choix des passionnés
            </div>
          </Link>

          <div className="hidden md:grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-1 md:gap-3 lg:gap-4">
            {sideProducts.map((product, index) => {
              const discount = getDiscountPercent(product.price, product.comparePrice ?? 0)
              const theme = sideCardThemes[index % sideCardThemes.length]

              return (
                  <Link
                    key={product.id}
                    href={`/shop/products/${product.slug}`}
                    className={cn(
                      'group relative min-h-[116px] overflow-hidden rounded-[10px] px-4 py-3 transition-all hover:-translate-y-0.5 sm:min-h-[126px] sm:rounded-[12px] sm:px-5 sm:py-3.5',
                      theme.card
                    )}
                  >
                    {discount > 0 ? (
                      <span className={cn('absolute right-3 top-3 z-20 inline-flex rounded-full px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] sm:right-4 sm:top-4', theme.discount)}>
                        -{discount}%
                      </span>
                    ) : null}

                  <div className="absolute inset-y-0 right-0 w-[48%] overflow-hidden sm:w-[36%]">
                    {product.image ? (
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-contain scale-[1.32] sm:scale-100"
                        sizes="300px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-5xl text-white/35">⌚</div>
                    )}
                    <div className={cn('absolute inset-0 bg-gradient-to-l', theme.imageOverlay)} />
                  </div>

                  <div className="relative z-10 flex h-full max-w-[52%] flex-col justify-between sm:max-w-[62%]">
                    <div>
                      <span className={cn('inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em]', theme.label)}>
                        {index === 0 ? 'Offre spéciale' : 'Sélection'}
                      </span>
                      <h3 className="mt-2.5 line-clamp-2 text-[1.15rem] font-extrabold leading-[1.03] sm:mt-3 sm:text-[1.45rem]">
                        {discount > 0 ? `Jusqu'à -${discount}%` : product.name}
                      </h3>
                      <p className={cn('mt-1.5 line-clamp-2 text-[11px] leading-4 sm:mt-2 sm:text-[13px] sm:leading-5', theme.meta)}>
                        {getProductTeaser(product)}
                      </p>
                      <p className={cn('mt-1.5 line-clamp-1 text-[11px] leading-4 sm:mt-2 sm:line-clamp-2 sm:text-sm sm:leading-5', theme.meta)}>
                        {product.brand || product.category}
                      </p>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 sm:mt-3 sm:gap-3">
                      <p className={cn('text-base font-extrabold whitespace-nowrap sm:text-lg', theme.price)}>
                        {formatPrice(product.price)}
                      </p>
                      {product.comparePrice && product.comparePrice > product.price ? (
                        <p className={cn('text-[11px] line-through sm:text-sm', theme.compare)}>
                          {formatPrice(product.comparePrice)}
                        </p>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/92 sm:text-[11px]">
                        Voir
                        <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                  </Link>
              )
            })}
          </div>
        </div>

        {/* Promo Banners Grid - Iziway style */}
        <div className={HOMEPAGE_EDGE_SHELL_CLASS}>
          <div className="hidden gap-3 sm:grid sm:grid-cols-2 sm:gap-4">
            <Link href="/catalogue?featured=true" className="group relative block aspect-[2.35/1] overflow-hidden rounded-[10px] bg-slate-100 sm:aspect-[2.4/1] sm:rounded-[12px]">
              <Image
                src="/images/banair/seconde_banair.png"
                alt="Promotion 1"
                fill
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-black/5 transition-colors group-hover:bg-black/0" />
            </Link>
            <Link href="/catalogue?sort=newest" className="group relative block aspect-[2.35/1] overflow-hidden rounded-[10px] bg-slate-100 sm:aspect-[2.4/1] sm:rounded-[12px]">
              <Image
                src="/images/banair/car_banair.png"
                alt="Promotion 2"
                fill
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-black/5 transition-colors group-hover:bg-black/0" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-0">
        <div className={HOMEPAGE_EDGE_SHELL_CLASS}>
          {/* <OffersProductCarousel
            products={carouselProducts}
            quickLinks={[
              { label: 'Montres automatiques', href: searchHref('montre automatique') },
              { label: 'Bijoux signature', href: categoryHref('bijoux') },
              { label: 'Accessoires de montre', href: categoryHref('accessoires') },
            ]}
            adviceHref={`https://wa.me/${CONTACT.whatsappDigits}`}
          /> */}
        </div>
      </section>
{/*
      <section className="bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
          <SectionHeader
            eyebrow="Explorer par catégorie"
            title="Parcourez les univers principaux"
            description="Une navigation hiérarchisée, avec accès direct aux familles fortes et à leurs sous-catégories pour retrouver rapidement les produits."
            href="/catalogue"
            cta="Voir toutes les catégories"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rootCategories.map((root, index) => (
              <Link
                key={root.id}
                href={categoryHref(root.slug)}
                className="group flex flex-col overflow-hidden border border-border-cadran bg-white transition-all hover:border-[#24bcb8] hover:shadow-md"
              >
                <div className="relative aspect-[16/7] w-full overflow-hidden bg-slate-100">
                  {root.image ? (
                    <Image
                      src={root.image}
                      alt={root.name}
                      fill
                      className="object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-4xl text-slate-200">
                      {root.name[0]}
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d8ff2d]">
                      {index === 0 ? 'Univers 01' : index === 1 ? 'Univers 02' : 'Univers 03'}
                    </p>
                    <h3 className="mt-1 font-playfair text-xl font-bold text-white sm:text-2xl">{root.name}</h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap gap-2">
                    {root.children?.slice(0, 4).map((child) => (
                      <span
                        key={child.id}
                        className="rounded-full border border-border-cadran bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-midnight transition-colors group-hover:border-[#24bcb8]/30 sm:px-3 sm:py-1.5"
                      >
                        {child.name}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-[#24bcb8]">
                    <span>Découvrir l'univers</span>
                    <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section> */}

      <section className="bg-white py-4 sm:py-6">
        <div className={HOMEPAGE_PRODUCT_SHELL_CLASS}>
          {homeSelectionCards.length > 0 ? (
            <div className={STOREFRONT_BLOCK_CLASS}>
              <SectionHeader
                eyebrow="Shopping"
                title="Notre sélection maison"
                description="Les pièces que vous avez choisies manuellement pour représenter l’univers de la boutique."
                href={buildStorefrontBlockCatalogueHref('selection')}
              />
              <HorizontalProductRow title="" products={homeSelectionCards} />
            </div>
          ) : null}

          <section className="bg-white py-0">
            <div className="mx-auto max-w-[1320px] px-0 sm:px-0">
              <div className={STOREFRONT_BLOCK_CLASS}>
              <SectionHeader
                eyebrow="Incontournables"
                title="Les produits vedettes"
                description="Les références fortes de la boutique, mises en avant comme sur une homepage de marketplace marchande."
                href={buildStorefrontBlockCatalogueHref('featured')}
                cta="Voir tout"
              />

              <HorizontalProductRow
                title=""
                products={featuredCards}
                desktopLead={EDITORIAL_POSTERS[0]}
                autoScrollOnView
                mobileLimit={4}
              />

              <div className="py-6 sm:hidden">
                {/* <div className="mb-4 sm:mb-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#24bcb8]">Inspirations</p>
                  <h2 className="mt-2 font-playfair text-2xl font-bold text-midnight sm:text-3xl">
                    Les affiches du moment
                  </h2>
                </div> */}

                <div className="overflow-hidden sm:hidden">
                  <div
                    className="promo-marquee-track gap-2"
                    style={{ animationDuration: '18s', animationDelay: '1.4s' }}
                  >
                    {[...EDITORIAL_POSTERS, ...EDITORIAL_POSTERS].map((poster, index) => (
                      <StorefrontPromoPoster
                        key={`${poster.image}-${index}`}
                        poster={poster}
                        compact
                        className="promo-marquee-item w-[calc(50vw-0.625rem)] min-w-[calc(50vw-0.625rem)]"
                      />
                    ))}
                  </div>
                </div>

              </div>
              </div>

              {promoCards.length > 0 ? (
                <div className={STOREFRONT_BLOCK_CLASS}>
                  <div>
                    <SectionHeader
                      eyebrow="Tendance"
                      title="Nos offres du moment"
                      description="Les produits affichés ici sont ceux qui ont un prix barré actif dans l’admin."
                      href={buildStorefrontBlockCatalogueHref('promo')}
                      cta="Voir les promos"
                    />
                  </div>
                  <HorizontalProductRow title="" products={promoCards} desktopLead={EDITORIAL_POSTERS[1]} autoScrollOnView />
                  <div className="mt-4 md:hidden">
                    <MobilePromoCarousel />
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          {/* {occasionPacks.length > 0 ? (
            <div className={STOREFRONT_BLOCK_CLASS}>
              <SectionHeader
                eyebrow="Packs"
                title="Packs cadeaux"
                description="Des compositions pensees par intention d achat, avec plus d emotion et un peu de mouvement."
                href="/shop/products"
                cta="Voir tout"
              />
              <OccasionPacksSection packs={occasionPacks} />
            </div>
          ) : null} */}

          {topSellingCards.length > 0 ? (
            <div className={STOREFRONT_BLOCK_CLASS}>
              <SectionHeader
                eyebrow="Tendance"
                title="Nos top ventes"
                badge={
                  <div className="inline-flex items-center gap-1.5 rounded-full border-[#d7deec] bg-white px-2 py-1 text-[10px] font-bold tracking-tight text-[#55627a]">
                    <span>Sponsorisé</span>
                    <span className="text-[12px] opacity-70">ⓘ</span>
                  </div>
                }
                description="Classement automatique basé sur les commandes confirmées, en préparation, expédiées ou livrées."
                href={buildStorefrontBlockCatalogueHref('topSelling')}
              />
              <HorizontalProductRow title="" products={topSellingCards} desktopLead={EDITORIAL_POSTERS[2]} autoScrollOnView />
            </div>
          ) : null}

          

          {spotlightCards.length > 0 ? (
            <div className={STOREFRONT_BLOCK_CLASS}>
              <SectionHeader
                eyebrow="Exclusif"
                title="À la une"
                description="Les pièces mises en lumière manuellement depuis l’administration."
                href={buildStorefrontBlockCatalogueHref('spotlight')}
              />
              <HorizontalProductRow title="" products={spotlightCards} />
            </div>
          ) : null}

          <div className="-mt-3 sm:-mt-4">
            <BrandCarousel />
          </div>
        </div>
      </section>



      {/* <section className="border-y border-border-cadran bg-slate-50">
        <div className="mx-auto grid max-w-[1320px] gap-3 px-4 py-4 sm:px-6 md:grid-cols-2 xl:grid-cols-5">
          {[
            { icon: Truck, title: 'Livraison rapide', description: 'Partout à Douala et dans les grandes villes' },
            { icon: ShieldCheck, title: 'Authenticité garantie', description: 'Pièces vérifiées avant mise en vente' },
            { icon: CreditCard, title: 'Paiement flexible', description: 'Mobile Money et carte bancaire' },
            { icon: BadgePercent, title: 'Offres du moment', description: 'Sélections promotionnelles actualisées' },
            { icon: MessageCircleMore, title: 'Conseil WhatsApp', description: `Réponse rapide au ${CONTACT.whatsappDisplay}` },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 border border-border-cadran bg-white px-4 py-4">
              <item.icon size={18} className="mt-1 shrink-0 text-emerald" />
              <div>
                <p className="text-sm font-semibold text-midnight">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-grey">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section> */}

      {/* <section className="bg-slate-50 py-12 sm:py-14">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
          <SectionHeader
            eyebrow="Conseils & inspirations"
            title="Des contenus qui aident vraiment à choisir"
            description="Comme sur les meilleures pages d’accueil e-commerce, cette zone éditoriale apporte du contexte, rassure et crée de l’engagement."
          />

          <div className="grid gap-5 lg:grid-cols-3">
            {editorialCards.map((card) => (
              <Link key={card.title} href={card.href} className="group overflow-hidden border border-border-cadran bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_45px_rgba(15,22,40,0.10)]">
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    className="object-contain"
                    sizes="(max-width: 1024px) 100vw, 33vw"
                  />
                </div>

                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald">{card.label}</p>
                  <h3 className="mt-3 text-xl font-semibold text-midnight">{card.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-grey">{card.description}</p>
                  <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal transition-colors group-hover:text-emerald">
                    Lire la sélection
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section> */}
      <section className="bg-midnight py-10 text-white sm:py-12">
        <div className="mx-auto grid max-w-[1320px] gap-6 px-3 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-cadran">Restez connectés</p>
            <h2 className="mt-3 font-playfair text-3xl font-bold">Recevez les pièces du moment, les offres et les conseils d’achat.</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/82">
              Une dernière zone utile, très marketplace dans l’esprit : on rassure, on relance la découverte et on
              pousse un canal simple de conversion via WhatsApp ou navigation catalogue.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              href={`https://wa.me/${CONTACT.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-gold-cadran px-5 py-3 text-sm font-semibold text-midnight transition-colors hover:bg-[#e8c447]"
            >
              Parler à un conseiller
            </Link>
            <Link
              href="/catalogue"
              className="inline-flex items-center justify-center gap-2 border border-white/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-gold-cadran hover:text-gold-cadran"
            >
              Voir le catalogue
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
