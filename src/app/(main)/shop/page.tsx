import Image from 'next/image'
import Link from 'next/link'
import {
  BadgePercent,
  ChevronRight,
  CreditCard,
  MessageCircleMore,
  ShieldCheck,
  Sparkles,
  Truck,
  Play,
} from 'lucide-react'
import HorizontalProductRow from '@/components/shop/HorizontalProductRow'
import BrandCarousel from '@/components/shop/BrandCarousel'
import MobileHeroCarousel from '@/components/shop/MobileHeroCarousel'
import { unstable_cache } from 'next/cache'

import { prisma } from '@/lib/prisma'
import { CONTACT } from '@/lib/contact'
import ProductCard from '@/components/shop/ProductCard'
import OffersProductCarousel from '@/components/shop/OffersProductCarousel'
import { cn, formatPrice, getDiscountPercent, getPreferredProductImageUrl } from '@/lib/utils'

export const revalidate = 300

type CategoryNode = {
  id: string
  name: string
  slug: string
  image?: string | null
  children?: CategoryNode[]
}

type ProductLite = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  comparePrice: number | null
  stock: number
  isFeatured: boolean
  gender: string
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

function searchHref(search: string) {
  return `/catalogue?search=${encodeURIComponent(search)}`
}

function mapProductCard(product: ProductLite) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    comparePrice: product.comparePrice,
    image: getPreferredProductImageUrl(product.images) ?? null,
    brand: product.brand?.name ?? null,
    category: product.category.name,
    stock: product.stock,
    featured: product.isFeatured,
    gender: product.gender,
    flat: true,
  }
}

function getProductTeaser(product: {
  description?: string | null
  brand?: { name: string } | string | null
  category: { name: string } | string
}) {
  const cleanedDescription = product.description?.replace(/\s+/g, ' ').trim()
  const brandName = typeof product.brand === 'string' ? product.brand : product.brand?.name ?? null
  const categoryName = typeof product.category === 'string' ? product.category : product.category.name

  if (cleanedDescription) return cleanedDescription

  if (brandName) {
    return `Découvrez cette sélection ${categoryName.toLowerCase()} signée ${brandName} et ouvrez la fiche pour la suite.`
  }

  return `Découvrez cette pièce ${categoryName.toLowerCase()} et cliquez pour continuer la découverte.`
}

function getCategoryTeaser(category: CategoryNode) {
  const childNames = (category.children || []).slice(0, 3).map((child) => child.name)

  if (childNames.length > 0) {
    return `${childNames.join(', ')}…`
  }

  return `Découvrez les références de ${category.name.toLowerCase()} et poursuivez la navigation dans l’univers complet.`
}

function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  cta = 'Voir tout',
}: {
  eyebrow: string
  title: string
  description: string
  href?: string
  cta?: string
}) {
  return (
    <div className="mb-2 flex flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald">{eyebrow}</p>
          <h2 className="mt-2 font-playfair text-2xl font-bold text-midnight sm:text-4xl">{title}</h2>
          <p className="mt-3 hidden text-sm leading-6 text-[#546179] sm:block">{description}</p>
        </div>

        {href ? (
          <Link
            href={href}
            className="hidden items-center gap-2 self-start border border-border-cadran bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal transition-colors hover:border-emerald hover:text-emerald lg:inline-flex"
          >
            {cta}
          </Link>
        ) : null}
      </div>

      {/* Mobile-only compact header style (Iziway) */}
      {href ? (
        <div className="flex items-center justify-between rounded-md bg-[#f0f2f5] px-4 py-3 lg:hidden">
          <span className="text-sm font-bold uppercase tracking-wider text-midnight">{title}</span>
          <Link href={href} className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest text-[#24bcb8]">
            {cta}
            <ChevronRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="rounded-md bg-[#f0f2f5] px-4 py-3 lg:hidden">
           <span className="text-sm font-bold uppercase tracking-wider text-midnight">{title}</span>
        </div>
      )}
    </div>
  )
}

const getFeaturedProducts = unstable_cache(async () => {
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

const getPromoProducts = unstable_cache(async () => {
  return prisma.product.findMany({
    where: { isActive: true, comparePrice: { not: null } },
    take: 4,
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

const getLatestProducts = unstable_cache(async () => {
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

const getCategories = unstable_cache(async () => {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
      children: {
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
          children: {
            orderBy: [{ order: 'asc' }, { name: 'asc' }],
            select: { id: true, name: true, slug: true, image: true },
          },
        },
      },
    },
  })
}, ['shop-home-categories'], { revalidate: 3600, tags: ['categories'] })

const getBrands = unstable_cache(async () => {
  return prisma.brand.findMany({
    orderBy: { name: 'asc' },
    take: 8,
    select: { id: true, name: true, slug: true },
  })
}, ['shop-home-brands'], { revalidate: 3600, tags: ['brands'] })

export default async function ShopHomePage() {
  const [featuredProducts, promoProducts, latestProducts, categories, brands] = await Promise.all([
    getFeaturedProducts(),
    getPromoProducts(),
    getLatestProducts(),
    getCategories(),
    getBrands(),
  ])

  const featuredCards = featuredProducts.map(mapProductCard)
  const promoCards = promoProducts.map(mapProductCard)
  const latestCards = latestProducts.map(mapProductCard)
  const carouselProducts = Array.from(
    new Map([...promoCards, ...latestCards, ...featuredCards].map((product) => [product.id, product])).values()
  ).slice(0, 6)
  const heroProduct = latestCards[0] ?? featuredCards[0] ?? promoCards[0] ?? null
  const sideProducts = [promoCards[0], promoCards[1] ?? latestCards[1]].filter(
    (product): product is ReturnType<typeof mapProductCard> => Boolean(product)
  )
  const rootCategories = categories.slice(0, 3)

  const editorialCards = [
    {
      title: 'Comment choisir une montre automatique au quotidien ?',
      description: 'Nos repères pour trouver le bon diamètre, le bon style et le bon niveau de réserve de marche.',
      href: searchHref('montre automatique'),
      image: heroProduct?.image ?? '/promo-watch.png',
      label: 'Conseil d’achat',
    },
    {
      title: 'Offrir un bijou : 3 pistes simples selon l’occasion',
      description: 'Anniversaire, fiançailles ou cadeau signature : orientez-vous plus vite avec nos sélections.',
      href: categoryHref('bijoux'),
      image: '/images/Montres/chaine1.jpeg',
      label: 'Idée cadeau',
    },
    {
      title: 'Bracelets, coffrets, entretien : les essentiels à ne pas oublier',
      description: 'Les accessoires qui prolongent la durée de vie et le plaisir de porter une belle pièce.',
      href: categoryHref('accessoires'),
      image: '/images/Montres/chaine.jpeg',
      label: 'Guide pratique',
    },
  ]

  const heroHighlights = [
    { label: 'Livraison', value: '24h à Douala', icon: Truck, className: 'col-span-1 sm:col-span-2' },
    { label: 'Paiement', value: 'MoMo & carte', icon: CreditCard, className: 'col-span-1 sm:col-span-2' },
    { label: 'Conseil', value: 'WhatsApp rapide', icon: MessageCircleMore, className: 'col-span-1 sm:col-span-3' },
    { label: 'Sélection', value: 'Pièces authentifiées', icon: ShieldCheck, className: 'col-span-1 sm:col-span-3' },
  ]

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

  const montresMaison = [
    { id: 'm1', name: 'Geneva Luxury Gold', slug: 'geneva-luxury-gold', price: 45000, comparePrice: 65000, image: '/images/Montres/GENEVA Luxury Gold Mens Stainless Steel Three Eyes Automatic Quartz Business Wristwatch Men Watch Relo for Men.jpeg', category: 'Montres', stock: 10 },
    { id: 'm2', name: 'Relógio Geneva Luxo', slug: 'relogio-geneva-luxo', price: 38000, comparePrice: 50000, image: '/images/Montres/Relógio Geneva Luxo Masculino – Elegância Atemporal em Cada Detalhe.jpeg', category: 'Montres', stock: 5 },
    { id: 'm3', name: 'Casio Standard Business', slug: 'casio-standard-business', price: 25000, comparePrice: 35000, image: '/images/Montres/Casio montres pour hommes série STANDARD affaires décontractées, mouvement à quartz bracelet en.jpeg', category: 'Montres', stock: 15 },
    { id: 'm4', name: 'Lacoste 12_12 Classic', slug: 'lacoste-12-12-classic', price: 55000, comparePrice: 75000, image: '/images/Montres/Lacoste 12_12 Men\'s Classic Water Resistant Quartz Watch.jpeg', category: 'Montres', stock: 8 },
    { id: 'm5', name: 'Tommy Hilfiger Rose Gold', slug: 'tommy-hilfiger-rose-gold', price: 85000, comparePrice: 110000, image: '/images/Montres/Tommy Hilfiger Rose Gold Chronograph Watch for Women _ Luxury Stainless Steel Ladies Watch.jpeg', category: 'Montres', stock: 3 },
    { id: 'm6', name: 'SKMEI Rose Gold Bracelet', slug: 'skmei-rose-gold', price: 22000, comparePrice: 30000, image: '/images/Montres/SKMEI Rose Gold Bracelet Watch for Women _ Diamond Dial Elegant Ladies Analog Watch.jpeg', category: 'Montres', stock: 12 },
  ]

  const topVentes = [
    { id: 't1', name: 'OLEVS Gold Business', slug: 'olevs-gold-business', price: 42000, comparePrice: 58000, image: '/images/Montres/OLEVS Hommes Montre en Cuir Brun BoîTier en Or Analogique Quartz Mode Casual Business Dress Montre - Bracelet Date Night Light ImperméAble.jpeg', category: 'Montres', stock: 20 },
    { id: 't2', name: 'Titan Raga Showstopper', slug: 'titan-raga', price: 65000, comparePrice: 85000, image: '/images/Montres/Titan Raga Showstopper Rose Gold Watch for Women _ Crystal Bezel Bracelet Ladies Watch.jpeg', category: 'Montres', stock: 7 },
    { id: 't3', name: 'CIVO Women Luxury', slug: 'civo-women-luxury', price: 28000, comparePrice: 40000, image: '/images/Montres/CIVO Montre Femme Acier Inoxydable Bracelets de Etanche Luxe Analogique Quartz Mode Décontractée Cadeaux.jpeg', category: 'Montres', stock: 15 },
    { id: 't4', name: 'Quartz Sport Calendar', slug: 'quartz-sport-calendar', price: 18000, comparePrice: 25000, image: '/images/Montres/Alloy Steel Band Men\'s Sports Casual Watch With Calendar, Suitable For Daily Life.jpeg', category: 'Montres', stock: 30 },
  ]

  const alaune = [
    { id: 'a1', name: 'Smartwatch Connectée', slug: 'smartwatch-connectee', price: 35000, comparePrice: 45000, image: '/images/Montres/connecté.jpeg', category: 'Montres', stock: 10 },
    { id: 'a2', name: 'Alloy Steel Sport', slug: 'alloy-steel-sport', price: 20000, comparePrice: 28000, image: '/images/Montres/1772969016676.png', category: 'Montres', stock: 25 },
    { id: 'a3', name: 'Luxury Business Watch', slug: 'luxury-business-watch', price: 48000, comparePrice: 70000, image: '/images/Montres/1772968991107.png', category: 'Montres', stock: 12 },
  ]

  return (
    <div className="bg-white text-charcoal" style={{ fontFamily: 'var(--font-dm)' }}>
      <section className="bg-[#f0f2f5]">
        <div className="mx-auto grid max-w-[1320px] gap-3 px-3 py-4 sm:gap-4 sm:px-6 sm:py-5 md:grid-cols-[minmax(0,1.22fr)_290px] xl:grid-cols-[minmax(0,1.45fr)_390px]">
          <div className="-mx-3 -mt-4 md:hidden">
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

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-1 md:gap-3 lg:gap-4">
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

                  <div className="absolute inset-y-0 right-0 w-[36%] overflow-hidden">
                    {product.image ? (
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-contain"
                        sizes="300px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-5xl text-white/35">⌚</div>
                    )}
                    <div className={cn('absolute inset-0 bg-gradient-to-l', theme.imageOverlay)} />
                  </div>

                  <div className="relative z-10 flex h-full max-w-[62%] flex-col justify-between">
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
        <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <Link href="/catalogue?featured=true" className="group relative aspect-[2.35/1] overflow-hidden rounded-[10px] bg-slate-100 sm:aspect-[2.4/1] sm:rounded-[12px]">
              <Image
                src="/images/banair/seconde_banair.png"
                alt="Promotion 1"
                fill
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-black/5 transition-colors group-hover:bg-black/0" />
            </Link>
            <Link href="/catalogue?sort=newest" className="group relative aspect-[2.35/1] overflow-hidden rounded-[10px] bg-slate-100 sm:aspect-[2.4/1] sm:rounded-[12px]">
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

      <section className="bg-white py-6 sm:py-10">
        <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <OffersProductCarousel
            products={carouselProducts}
            quickLinks={[
              { label: 'Montres automatiques', href: searchHref('montre automatique') },
              { label: 'Bijoux signature', href: categoryHref('bijoux') },
              { label: 'Accessoires de montre', href: categoryHref('accessoires') },
            ]}
            adviceHref={`https://wa.me/${CONTACT.whatsappDigits}`}
          />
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

      <section className="bg-white py-8 sm:py-12">
        <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <SectionHeader
            eyebrow="Shopping"
            title="Notre sélection maison"
            description="Le meilleur de l'horlogerie sélectionné par nos experts."
            href="/catalogue"
          />
          <HorizontalProductRow title="" products={montresMaison} />

          <section className="bg-white pt-2 pb-8 sm:pt-3 sm:pb-12">
            <div className="mx-auto max-w-[1320px] px-0 sm:px-0">
              <SectionHeader
                eyebrow="Incontournables"
                title="Les produits vedettes"
                description="Les références fortes de la boutique, mises en avant comme sur une homepage de marketplace marchande."
                href="/catalogue"
                cta="Voir tout"
              />

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-4 xl:gap-3">
                {featuredCards.map((product) => (
                  <ProductCard key={product.id} {...product} flat />
                ))}
              </div>

              <div className="mt-6 sm:mt-8">
                <SectionHeader
                  eyebrow="Tendance"
                  title="Nos offres du moment"
                  description="Profitez de nos sélections exclusives et promotions limitées."
                />
              </div>

              <div className="mb-10 mt-4 grid grid-cols-1 gap-3 md:mb-14 md:grid-cols-3 md:gap-4">
                <Link href="/catalogue?featured=true" className="group relative aspect-[2.3/1] overflow-hidden rounded-[10px] bg-slate-100 md:aspect-[16/10] md:rounded-xl">
                  <Image
                    src="/images/banair/im1.png"
                    alt="Offre 1"
                    fill
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </Link>
                <Link href="/catalogue?status=second-life" className="group relative aspect-[2.3/1] overflow-hidden rounded-[10px] bg-slate-100 md:aspect-[16/10] md:rounded-xl">
                  <Image
                    src="/images/banair/im2.png"
                    alt="Offre 2"
                    fill
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </Link>
                <Link href="/catalogue?promo=true" className="group relative aspect-[2.3/1] overflow-hidden rounded-[10px] bg-slate-100 md:aspect-[16/10] md:rounded-xl">
                  <Image
                    src="/images/banair/im3.png"
                    alt="Offre 3"
                    fill
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </Link>
              </div>
            </div>
          </section>

          <SectionHeader
            eyebrow="Tendance"
            title="Nos top ventes"
            description="Les modèles qui font vibrer la communauté Le Cadran."
            href="/catalogue?sort=popular"
          />
          <HorizontalProductRow title="" products={topVentes} />

          <SectionHeader
            eyebrow="Exclusif"
            title="À la une"
            description="Découvrez les pièces maîtresses de notre collection actuelle."
            href="/catalogue?featured=true"
          />
          <HorizontalProductRow title="" products={alaune} />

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
