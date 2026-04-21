'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ImageOff,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'

import EcommerceCartHoverLottieIcon from '@/components/lottie/EcommerceCartHoverLottieIcon'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useCart } from '@/hooks/useCart'
import { cn, formatPrice, getDiscountPercent } from '@/lib/utils'
import { motion } from 'framer-motion'
import ImageLightbox, { ZoomIcon } from './ImageLightbox'
import StarRating, { getMockRating } from './StarRating'

interface ProductCardProps {
  id: string
  name: string
  slug: string
  description?: string | null
  price: number
  comparePrice?: number | null
  image?: string | null
  images?: string[] | null
  brand?: string | null
  category: string
  stock: number
  featured?: boolean
  gender?: string
  flat?: boolean
  tone?: 'default' | 'neutral'
}

export default function ProductCard({
  id,
  name,
  slug,
  description,
  price,
  comparePrice,
  image,
  images,
  brand,
  stock,
  featured,
  category,
  flat = false,
  tone = 'default',
}: ProductCardProps & { flat?: boolean }) {
  const productHref = `/shop/products/${slug}`
  const router = useRouter()
  const { addItem } = useCart()

  const [loadedImageUrls, setLoadedImageUrls] = useState<string[]>([])
  const mockRating = useMemo(() => getMockRating(id), [id])
  const [isNavigating, setIsNavigating] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [failedImageUrls, setFailedImageUrls] = useState<string[]>([])
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)

  const hasPrefetchedRef = useRef(false)
  const navigationResetRef = useRef<number | null>(null)
  const cartFeedbackResetRef = useRef<number | null>(null)

  const discount = getDiscountPercent(price, comparePrice ?? 0)
  const isOutOfStock = stock === 0
  const isLowStock = stock > 0 && stock <= 5
  const isNeutral = tone === 'neutral'
  const flatBadgeLabel = (brand?.trim() || category || 'Le Cadran').trim()
  const metaLabel = (brand?.trim() || category || '').trim()

  const teaser =
    description?.replace(/\s+/g, ' ').trim() ||
    (brand
      ? `Decouvrez cette selection ${category.toLowerCase()} signee ${brand} et ouvrez la fiche pour la suite.`
      : `Decouvrez cette piece ${category.toLowerCase()} et cliquez pour continuer la lecture.`)

  const imageUrls = useMemo(() => {
    const candidates = [...(images ?? []), image ?? '']
    const seen = new Set<string>()

    return candidates.filter((value): value is string => {
      if (typeof value !== 'string') return false
      const normalized = value.trim()
      if (!normalized || seen.has(normalized)) return false
      seen.add(normalized)
      return true
    })
  }, [image, images])

  const availableImageUrls = useMemo(
    () => imageUrls.filter((value) => !failedImageUrls.includes(value)),
    [failedImageUrls, imageUrls]
  )

  const activeImageUrl = availableImageUrls[currentImageIndex] ?? availableImageUrls[0] ?? null
  const hasMultipleImages = availableImageUrls.length > 1
  const imageSignature = useMemo(() => imageUrls.join('|'), [imageUrls])

  useEffect(() => {
    setLoadedImageUrls([])
    setCurrentImageIndex(0)
    setFailedImageUrls([])
  }, [imageSignature])

  useEffect(() => {
    if (availableImageUrls.length === 0) {
      setCurrentImageIndex(0)
      return
    }

    if (currentImageIndex > availableImageUrls.length - 1) {
      setCurrentImageIndex(0)
    }
  }, [availableImageUrls.length, currentImageIndex])

  useEffect(() => {
    if (!hasMultipleImages || isNavigating) return

    const intervalId = window.setInterval(() => {
      setCurrentImageIndex((current) =>
        current === availableImageUrls.length - 1 ? 0 : current + 1
      )
    }, 3200)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [availableImageUrls.length, hasMultipleImages, isNavigating])

  useEffect(() => {
    return () => {
      if (navigationResetRef.current) {
        window.clearTimeout(navigationResetRef.current)
      }

      if (cartFeedbackResetRef.current) {
        window.clearTimeout(cartFeedbackResetRef.current)
      }
    }
  }, [])

  const handlePrefetch = useCallback(() => {
    if (hasPrefetchedRef.current) return
    hasPrefetchedRef.current = true
    router.prefetch(productHref)
  }, [productHref, router])

  const handleNavigate = useCallback((event?: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      !event ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    handlePrefetch()
    setIsNavigating(true)

    if (navigationResetRef.current) {
      window.clearTimeout(navigationResetRef.current)
    }

    navigationResetRef.current = window.setTimeout(() => {
      setIsNavigating(false)
    }, 5000)
  }, [handlePrefetch])

  const [showCartFeedback, setShowCartFeedback] = useState(false)
  const [cartFeedbackKey, setCartFeedbackKey] = useState(0)
  const [isCartHovered, setIsCartHovered] = useState(false)
  const flatCartLabel = isOutOfStock ? 'Epuise' : showCartFeedback ? 'Ajoute' : 'Ajouter'

  const triggerCartFeedback = useCallback(() => {
    setShowCartFeedback(true)
    setCartFeedbackKey((current) => current + 1)

    if (cartFeedbackResetRef.current) {
      window.clearTimeout(cartFeedbackResetRef.current)
    }

    cartFeedbackResetRef.current = window.setTimeout(() => {
      setShowCartFeedback(false)
    }, 1150)
  }, [])

  const handleAddToCart = async (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (isOutOfStock) return

    try {
      await addItem(id, null, 1, {
        product: {
          id,
          name,
          slug,
          price,
          stock,
          images: imageUrls.map((url, index) => ({
            url,
            isPrimary: index === 0,
            position: index,
          })),
        },
      })
      triggerCartFeedback()
      toast.success('Ajoute au panier')
    } catch (error: any) {
      toast.error(error?.message ?? "Impossible d'ajouter au panier")
    }
  }

  const handleChangeImage = useCallback((
    event: React.MouseEvent,
    direction: 'prev' | 'next'
  ) => {
    event.preventDefault()
    event.stopPropagation()

    if (availableImageUrls.length <= 1) return

    setCurrentImageIndex((current) => {
      if (direction === 'prev') {
        return current === 0 ? availableImageUrls.length - 1 : current - 1
      }

      return current === availableImageUrls.length - 1 ? 0 : current + 1
    })
  }, [availableImageUrls.length])

  const handleImageError = useCallback((failedUrl: string) => {
    setFailedImageUrls((current) => {
      if (current.includes(failedUrl)) return current
      return [...current, failedUrl]
    })

    setLoadedImageUrls((current) => current.filter((value) => value !== failedUrl))
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10px' }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn(
        'bg-white relative flex flex-col overflow-hidden cursor-pointer group transform-gpu transition-all duration-300 ease-out',
        isNavigating && 'scale-[0.99] opacity-90',
        flat
          ? 'bg-white border-0 shadow-none'
          : isNeutral
            ? 'rounded-lg border border-[#e2e8f0] shadow-none hover:-translate-y-0.5 hover:border-[#cbd6e2]'
            : 'rounded-lg bg-white border border-border-cadran shadow-sm hover:shadow-md hover:-translate-y-1',
        featured && !flat && (isNeutral ? 'ring-1 ring-[#24bcb8]/15' : 'ring-1 ring-gold-cadran/20')
      )}
      style={{ fontFamily: 'var(--font-dm)' }}
      onMouseEnter={handlePrefetch}
      onFocusCapture={handlePrefetch}
      onTouchStart={handlePrefetch}
    >
      <Link
        href={productHref}
        aria-label={`Voir ${name}`}
        aria-busy={isNavigating}
        onClick={handleNavigate}
        className={cn(
          'absolute inset-0 z-20',
          !flat && 'rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24bcb8] focus-visible:ring-offset-2'
        )}
      />

      <div className="relative m-0 block aspect-[1/1.15] overflow-hidden rounded-t-[8px] bg-white sm:m-1.5 sm:rounded-[10px] sm:aspect-square">
        {activeImageUrl ? (
          <>
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 z-10 pointer-events-none bg-white flex items-center justify-center transition-opacity duration-500',
                loadedImageUrls.length > 0 ? 'opacity-0' : 'opacity-100'
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(36,188,184,0.06),transparent_62%)]" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-border-cadran/20 to-transparent bg-[length:200%_100%] animate-shimmer" />
              <div className="relative h-[40%] w-[40%] max-h-24 max-w-24">
                <div className="absolute inset-0 rounded-full bg-[#24bcb8]/8 blur-2xl" />
                <Image
                  src="/logo/default-monochrome.svg"
                  alt=""
                  fill
                  aria-hidden="true"
                  className={cn(
                    'object-contain scale-[1.05] blur-[12px]',
                    isNeutral ? 'opacity-[0.06]' : 'opacity-[0.09]'
                  )}
                  sizes="120px"
                />
                <Image
                  src="/logo/default-monochrome.svg"
                  alt=""
                  fill
                  aria-hidden="true"
                  className={cn(
                    'object-contain',
                    isNeutral ? 'opacity-[0.11]' : 'opacity-[0.14]'
                  )}
                  sizes="120px"
                />
                <div
                  className="absolute left-[10%] right-[10%] top-[88%] h-[58%] overflow-hidden opacity-[0.1]"
                  style={{
                    transform: 'scaleY(-1)',
                    maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.35), transparent)',
                    WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.35), transparent)',
                  }}
                >
                  <Image
                    src="/logo/default-monochrome.svg"
                    alt=""
                    fill
                    aria-hidden="true"
                    className="object-contain blur-[9px]"
                    sizes="120px"
                  />
                </div>
              </div>
            </div>
            {availableImageUrls.map((url, index) => (
              <Image
                key={url}
                src={url}
                alt={name}
                fill
                className={cn(
                  'object-contain transform-gpu transition-[opacity,transform] duration-700 ease-out',
                  currentImageIndex === index && loadedImageUrls.includes(url)
                    ? 'opacity-100 group-hover:scale-[1.04]'
                    : 'opacity-0 scale-[1.01]'
                )}
                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                onLoadingComplete={() =>
                  setLoadedImageUrls((current) =>
                    current.includes(url) ? current : [...current, url]
                  )
                }
                onError={() => handleImageError(url)}
              />
            ))}
            <div
              className={cn(
                'pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/55 backdrop-blur-[1px] transition-opacity duration-150',
                isNavigating ? 'opacity-100' : 'opacity-0'
              )}
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0d1b3e] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                <Loading01MotionIcon active className="h-[14px] w-[14px] text-white" size={14} />
              </span>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-white">
            <ImageOff size={40} className="text-grey/40" />
            <span className="text-[10px] tracking-widest uppercase text-grey/50">Image indisponible</span>
          </div>
        )}

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={(event) => handleChangeImage(event, 'prev')}
              aria-label={`Voir l'image precedente de ${name}`}
              className="absolute left-2 top-1/2 z-40 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-[#0d1b3e] shadow-[0_8px_18px_rgba(15,23,42,0.16)] transition-all hover:scale-[1.03] hover:bg-white sm:left-3 sm:h-10 sm:w-10"
            >
              <ChevronLeftMotionIcon className="h-[18px] w-[18px]" size={18} />
            </button>
            <button
              type="button"
              onClick={(event) => handleChangeImage(event, 'next')}
              aria-label={`Voir l'image suivante de ${name}`}
              className="absolute right-2 top-1/2 z-40 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-[#0d1b3e] shadow-[0_8px_18px_rgba(15,23,42,0.16)] transition-all hover:scale-[1.03] hover:bg-white sm:right-3 sm:h-10 sm:w-10"
            >
              <ChevronRightMotionIcon className="h-[18px] w-[18px]" size={18} />
            </button>
            <div className="pointer-events-none absolute bottom-2 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0d1b3e]/34 px-2 py-1 backdrop-blur-sm">
              {availableImageUrls.map((_, index) => (
                <span
                  key={`${id}-image-dot-${index}`}
                  className={cn(
                    'block h-1.5 rounded-full transition-all',
                    currentImageIndex === index ? 'w-4 bg-white' : 'w-1.5 bg-white/58'
                  )}
                />
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsLightboxOpen(true); }} className="absolute right-2 top-2 z-40 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#0d1b3e] shadow-[0_4px_12px_rgba(15,23,42,0.12)] transition-all hover:scale-[1.1] hover:bg-white active:scale-95 sm:h-10 sm:w-10" aria-label="Agrandir l`'image"><ZoomIcon className="h-4 w-4" /></button>
      </div>

      <div className="absolute left-2 top-2 z-40 flex max-w-[42%] flex-col gap-1 sm:left-2.5 sm:top-2.5 sm:max-w-none">
        {discount > 0 && (
          <span className="w-fit rounded bg-ruby px-1 py-[2px] text-[8px] font-extrabold text-white sm:px-1.5 sm:py-[3px] sm:text-[10px]">
            -{discount}%
          </span>
        )}
        {isOutOfStock && (
          <span className="w-fit rounded bg-grey px-1 py-[2px] text-[8px] font-extrabold text-white sm:px-1.5 sm:py-[3px] sm:text-[10px]">
            Epuise
          </span>
        )}
        {isLowStock && !isOutOfStock && (
          <span className="w-fit rounded bg-amber px-1 py-[2px] text-[8px] font-extrabold text-midnight sm:px-1.5 sm:py-[3px] sm:text-[10px]">
            <span className="sm:hidden">Stock bas</span>
            <span className="hidden sm:inline">Dernieres pieces</span>
          </span>
        )}
      </div>

      <div className={cn('flex flex-1 flex-col p-2 sm:p-2.5', flat ? 'pt-1' : '')}>
        {flat && (
          <div className="mb-1 flex flex-nowrap items-center justify-between gap-2">
            <span
              className="max-w-[118px] flex-1 truncate whitespace-nowrap rounded bg-[#10214a] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
              title={flatBadgeLabel}
            >
              {flatBadgeLabel}
            </span>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              title={isOutOfStock ? 'Epuise' : 'Ajouter au panier'}
              onMouseEnter={() => setIsCartHovered(true)}
              onMouseLeave={() => setIsCartHovered(false)}
              onFocus={() => setIsCartHovered(true)}
              onBlur={() => setIsCartHovered(false)}
              className={cn(
                'relative z-30 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] transition-all duration-200',
                isOutOfStock
                  ? 'cursor-not-allowed border-[#d9e0ea] bg-[#f4f6fa] text-[#91a0b4]'
                  : 'border-[#d7e1ef] bg-[#f8fbff] text-[#10214a] hover:border-[#24bcb8]/45 hover:bg-[#eefcf9] hover:text-[#0d1b3e]'
              )}
            >
              <EcommerceCartHoverLottieIcon
                className="h-[13px] w-[13px] shrink-0 text-[#10214a]"
                active={showCartFeedback || isCartHovered}
                playToken={cartFeedbackKey}
                tone="light"
                size={13}
              />
              <span>{flatCartLabel}</span>
            </button>
          </div>
        )}

        {(metaLabel || featured) && !flat && (
          <div className="mb-1 flex flex-nowrap items-center justify-between gap-2">
            <p
              className={cn(
                'min-w-0 flex-1 truncate whitespace-nowrap text-[10px] font-bold tracking-[1.5px] uppercase',
                isNeutral ? 'text-[#0f8f85]' : 'text-gold-cadran'
              )}
              title={metaLabel || undefined}
            >
              {metaLabel}
            </p>

            {featured && (
              <span className="shrink-0 whitespace-nowrap rounded bg-emerald px-1.5 py-[3px] text-[10px] font-extrabold text-white">
                Nouveau
              </span>
            )}
          </div>
        )}

        <h3
          className={cn(
            'mb-1.5 line-clamp-2 leading-snug transition-colors',
            isNeutral ? 'hover:text-[#0f8f85]' : 'hover:text-gold-cadran',
            flat ? 'text-[13px] font-medium text-[#333] sm:text-sm' : 'text-sm font-bold text-midnight'
          )}
        >
          {name}
        </h3>

        <StarRating 
          rating={mockRating.rating} 
          reviewCount={mockRating.count} 
          size={12} 
          className="mb-2"
        />

        {flat ? (
          <p className="mb-1 min-h-[1rem] overflow-hidden break-words text-[10px] leading-[1.3] text-[#55627a] line-clamp-1 sm:mb-1.5 sm:min-h-[2.6rem] sm:text-[10.5px] sm:line-clamp-2">
            {teaser}
          </p>
        ) : (
          <p className="line-clamp-2 break-words text-[11.5px] leading-[1.35rem] text-[#55627a]">
            {teaser}
          </p>
        )}

        <div className="mt-auto pt-1 flex flex-col">
          <div className="flex items-baseline gap-2">
            <p className={cn('text-midnight', flat ? 'text-[1rem] font-black sm:text-xl' : 'font-playfair text-lg font-extrabold')}>
              {formatPrice(price)}
            </p>
            {comparePrice && comparePrice > price && (
              <p className="text-[10px] text-[#74819a] line-through sm:text-xs">{formatPrice(comparePrice)}</p>
            )}
          </div>

          {flat ? (
            <div className="mt-1.5 hidden flex-col gap-1 text-[11px] text-[#55627a] sm:flex">
              <p className="font-medium text-[12px]">
                MOQ: 1 piece <span className="ml-1 text-[#7e889d] font-normal">{Math.floor(Math.random() * 450) + 50} vendus</span>
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                {/* <span className="flex items-center gap-0.5 text-[#00a650] font-bold">
                  <ShieldCheck size={12} fill="#00a650" className="text-white" />
                  Verified
                </span>
                <span className="text-[#7e889d]">. {Math.floor(Math.random() * 8) + 1} an . CN</span> */}
              </div>
            </div>
          ) : (
            <div className="mt-2.5">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                title={isOutOfStock ? 'Epuise' : 'Ajouter au panier'}
                onMouseEnter={() => setIsCartHovered(true)}
                onMouseLeave={() => setIsCartHovered(false)}
                onFocus={() => setIsCartHovered(true)}
                onBlur={() => setIsCartHovered(false)}
                className={cn(
                  'relative z-30 w-full flex shrink-0 items-center justify-center gap-1.5 overflow-hidden border px-2.5 py-2 text-[11px] font-bold rounded-cadran-sm transition-all duration-200',
                  isOutOfStock
                    ? 'border-[#d9e0ea] bg-grey-light text-grey cursor-not-allowed'
                    : isNeutral
                      ? 'border-[#314675] bg-[#0d1b3e] text-white hover:border-[#466092] hover:bg-[#162654] hover:scale-[1.02]'
                      : 'border-[#314675] bg-midnight text-gold-cadran hover:border-[#4c6da5] hover:bg-midnight-light hover:scale-[1.04]'
                )}
              >
                <EcommerceCartHoverLottieIcon
                  className="relative z-10 h-4 w-4 shrink-0"
                  active={showCartFeedback || isCartHovered}
                  playToken={cartFeedbackKey}
                  tone={isNeutral ? 'light' : 'gold'}
                />
                <span className="relative z-10 hidden sm:inline lg:hidden xl:inline">
                  {isOutOfStock ? 'Epuise' : showCartFeedback ? 'Ajoute' : '+ Panier'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ImageLightbox
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={availableImageUrls}
        initialIndex={currentImageIndex}
        productName={name}
      />
    </motion.div>
  )
}
