'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'

import { getProductDescriptionPlainText } from '@/lib/product-format'
import { cn, formatPrice, getDiscountPercent } from '@/lib/utils'
import StarRating, { getMockRating } from './StarRating'
import { useMemo } from 'react'

type OfferProduct = {
  id: string
  name: string
  slug: string
  description?: string | null
  price: number
  comparePrice?: number | null
  image?: string | null
  brand?: string | null
  category: string
  stock: number
}

type OfferLink = {
  label: string
  href: string
}

function OfferProductTile({
  product,
  compact = false,
}: {
  product: OfferProduct
  compact?: boolean
}) {
  const mockRating = useMemo(() => getMockRating(product.id), [product.id])
  const discount = getDiscountPercent(product.price, product.comparePrice ?? 0)
  const teaser =
    getProductDescriptionPlainText(product.description) ||
    (product.brand
      ? `Découvrez cette sélection ${product.category.toLowerCase()} signée ${product.brand}…`
      : `Découvrez cette pièce ${product.category.toLowerCase()} et ouvrez la fiche…`)

  return (
    <Link
      href={`/shop/products/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[12px] border-[#f2f5f9] bg-white transition-all hover:border-[#dbe3ec]"
    >
      <div className={cn('relative overflow-hidden bg-white', compact ? 'aspect-[1/1.1]' : 'aspect-square')}>
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className={cn('object-contain transition-transform duration-500 group-hover:scale-110', compact ? 'p-2.5 sm:p-3' : 'p-4 sm:p-5')}
            sizes={compact ? '(max-width: 768px) 50vw, 220px' : '(max-width: 1024px) 38vw, 230px'}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl text-slate-300">⌚</div>
        )}
      </div>

      <div className={cn('flex flex-1 flex-col', compact ? 'px-3 pb-3 pt-2.5' : 'px-4 pb-4 pt-3')}>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="inline-flex max-w-full truncate rounded-[4px] bg-[#0f8f85]/10 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.08em] text-[#0f8f85] sm:px-2 sm:py-1 sm:text-[10px]">
            {product.brand || product.category}
          </span>
          {product.stock > 0 ? (
            <span className="text-[10px] font-bold text-slate-600 sm:text-[11px]">{product.stock} dispo</span>
          ) : null}
        </div>

        <h4 className={cn('mt-2 font-semibold text-[#1a2440] transition-colors group-hover:text-[#0f8f85]', compact ? 'line-clamp-2 text-[0.88rem] leading-snug' : 'line-clamp-3 text-[0.98rem] leading-6')}>
          {product.name}
        </h4>
        <StarRating 
          rating={mockRating.rating} 
          reviewCount={mockRating.count} 
          size={10} 
          className="mt-1"
        />
        <p className={cn('mt-1.5 line-clamp-2 text-[#55627a]', compact ? 'text-[11px] leading-4.5' : 'text-[12px] leading-5')}>
          {teaser}
        </p>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-end gap-2">
            <p className={cn('font-extrabold text-[#ff3f2b]', compact ? 'text-[0.95rem]' : 'text-[1.02rem]')}>
              {formatPrice(product.price)}
            </p>
            {discount > 0 ? (
              <span className="rounded-[4px] bg-[#ff3f2b] px-1 py-0.5 text-[8px] font-extrabold text-white sm:px-1.5 sm:py-1 sm:text-[10px]">
                -{discount}%
              </span>
            ) : null}
          </div>
          {product.comparePrice && product.comparePrice > product.price ? (
            <p className="mt-1 text-sm text-slate-500 line-through">{formatPrice(product.comparePrice)}</p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">{product.category}</p>
          )}
        </div>
      </div>
    </Link>
  )
}

export default function OffersProductCarousel({
  products,
  quickLinks,
  adviceHref,
}: {
  products: OfferProduct[]
  quickLinks: OfferLink[]
  adviceHref: string
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: false,
  })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const featuredProduct = products[0]
  const promoTitle =
    featuredProduct?.category?.toLowerCase().includes('bijou')
      ? 'Cap sur les bijoux'
      : featuredProduct?.category?.toLowerCase().includes('accessoire')
        ? 'Cap sur les accessoires'
        : 'Cap sur les montres'

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)

    const autoplay = window.setInterval(() => {
      if (!emblaApi.canScrollNext()) {
        emblaApi.scrollTo(0)
        return
      }

      emblaApi.scrollNext()
    }, 5200)

    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
      window.clearInterval(autoplay)
    }
  }, [emblaApi, onSelect])

  return (
    <div className="grid items-stretch gap-3 md:gap-4 lg:grid-cols-[280px,minmax(0,1fr)] xl:grid-cols-[330px,minmax(0,1fr)]">
      <div className="relative h-full overflow-hidden rounded-[14px] bg-[linear-gradient(135deg,#1134ff_0%,#173dff_45%,#0a27be_100%)]">
        <div className="pointer-events-none absolute -right-10 top-0 h-48 w-48 rounded-full bg-white/12 blur-3xl" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[40%] bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18)_0%,transparent_68%)]" />

        {featuredProduct?.image ? (
          <div className="pointer-events-none absolute bottom-20 right-3 z-0 h-[170px] w-[170px] sm:bottom-24 sm:right-4 sm:h-[215px] sm:w-[215px]">
            <Image
              src="/images/Montres/watch-showcase-cutout.png"
              alt={featuredProduct.name}
              fill
              className="object-contain drop-shadow-[0_20px_40px_rgba(4,10,54,0.45)]"
              sizes="220px"
            />
          </div>
        ) : null}

        <div className="relative z-10 flex h-full min-h-[260px] flex-col p-4 pt-5 text-white sm:min-h-[300px] sm:p-5 sm:pt-6 lg:min-h-[320px] lg:pt-6 xl:min-h-[360px] xl:p-6 xl:pt-7">
          <span className="inline-flex w-fit rounded-full bg-[#d8ff2d] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0d1b3e]">
            Offre de la semaine
          </span>
          <h3 className="mt-4 max-w-[9.5rem] text-[2rem] font-black leading-[0.9] tracking-[-0.05em] text-white sm:mt-5 sm:max-w-[10rem] sm:text-[2.5rem] lg:max-w-[9rem] lg:text-[2.35rem] xl:max-w-[11rem] xl:text-[3.2rem]">
            {promoTitle}
          </h3>
          <p className="mt-2.5 max-w-[11rem] text-[11px] font-medium leading-4.5 text-white/90 sm:mt-3 sm:max-w-[10.5rem] sm:text-[12px] sm:leading-5 lg:max-w-[9rem] xl:max-w-[11rem]">
            Promotions visibles, sélections fortes et achat plus rapide.
          </p>

          <div className="mt-auto hidden flex-wrap gap-2 sm:flex">
            {quickLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex rounded-full bg-white/14 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <a
              href={adviceHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex text-[11px] font-bold uppercase tracking-[0.14em] text-white/94 transition-colors hover:text-white"
            >
              Demander un conseil
            </a>
            {featuredProduct?.brand ? (
              <span className="text-[11px] font-semibold text-white/86">{featuredProduct.brand}</span>
            ) : null}
          </div>

          <Link
            href="/shop/products"
            className="mt-4 inline-flex w-full min-h-[44px] items-center justify-center rounded-[8px] bg-white px-5 text-[0.98rem] font-bold text-[#0d1b3e] shadow-[0_10px_18px_rgba(8,18,73,0.18)] transition-transform hover:-translate-y-0.5 sm:min-h-[48px] sm:text-[1.05rem]"
          >
            Voir tous les produits
          </Link>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-[repeating-linear-gradient(-55deg,#d8ff2d_0_18px,transparent_18px_28px)] opacity-95" />
      </div>

      <div className="min-w-0 flex h-full flex-col bg-white">
        <div ref={emblaRef} className="mt-3 min-w-0 overflow-hidden">
          <div className="flex gap-1.5 sm:gap-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="min-w-0 flex-[0_0_calc((100%-0.625rem)/2)] md:flex-[0_0_calc((100%-1.5rem)/3)] xl:flex-[0_0_calc((100%-2.25rem)/4)]"
              >
                <OfferProductTile product={product} compact />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-3 px-1 sm:px-2">
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            disabled={!canPrev}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full border transition-colors sm:h-11 sm:w-11',
              canPrev
                ? 'border-[#e4e8ef] bg-[#eef1f7] text-[#62708a] hover:border-[#cfd7e3] hover:bg-[#e4e9f2]'
                : 'cursor-not-allowed border-[#eef1f7] bg-[#f7f8fb] text-[#c0c8d6]'
            )}
            aria-label="Précédent"
          >
            <ChevronLeftMotionIcon className="h-[18px] w-[18px]" size={18} />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            disabled={!canNext}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full border transition-colors sm:h-11 sm:w-11',
              canNext
                ? 'border-[#d9e2ff] bg-white text-[#0d1b3e] hover:border-[#b4c5ff] hover:bg-[#f6f8ff]'
                : 'cursor-not-allowed border-[#eef1f7] bg-[#f7f8fb] text-[#c0c8d6]'
            )}
            aria-label="Suivant"
          >
            <ChevronRightMotionIcon className="h-[18px] w-[18px]" size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
