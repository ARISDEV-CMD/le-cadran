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
import {
  buildProductHrefWithStorefrontBlock,
  type StorefrontPlacementKey,
} from '@/lib/home-sections'
import { getProductDescriptionPlainText } from '@/lib/product-format'
import { cn, formatPrice, getDiscountPercent } from '@/lib/utils'
import { motion } from 'framer-motion'
import ImageLightbox, { ZoomIcon } from './ImageLightbox'
import StarRating, { getMockRating } from './StarRating'
import { ShoppingCartIcon } from '../lottie/EcommerceBuyHoverLottieIcon'
import TapHintOverlay from '../ui/TapHintOverlay'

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
  storefrontBlock?: StorefrontPlacementKey | null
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
  storefrontBlock,
  flat = false,
  tone = 'default',
}: ProductCardProps & { flat?: boolean }) {
  const productHref = buildProductHrefWithStorefrontBlock(slug, storefrontBlock ?? null)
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
  const hintTimeoutRef = useRef<number | null>(null)
  const autoKickoffTimeoutRef = useRef<number | null>(null)
  const autoPreviewPlayedRef = useRef(false)

  const discount = getDiscountPercent(price, comparePrice ?? 0)
  const isOutOfStock = stock === 0
  const isLowStock = stock > 0 && stock <= 5
  const isNeutral = tone === 'neutral'
  const flatBadgeLabel = (brand?.trim() || category || 'Le Cadran').trim()
  const metaLabel = (brand?.trim() || category || '').trim()

  // État pour le hint
  const [showHint, setShowHint] = useState(false)
  const [isCardInView, setIsCardInView] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  // Intersection Observer - joue une seule fois a l entree dans le viewport
  useEffect(() => {
    const node = cardRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowHint(true)
          if (hintTimeoutRef.current) {
            window.clearTimeout(hintTimeoutRef.current)
          }
          hintTimeoutRef.current = window.setTimeout(() => setShowHint(false), 1800)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      if (hintTimeoutRef.current) {
        window.clearTimeout(hintTimeoutRef.current)
      }
      if (autoKickoffTimeoutRef.current) {
        window.clearTimeout(autoKickoffTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const node = cardRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsCardInView(entry.isIntersecting)
      },
      { threshold: 0.3 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const teaser =
    getProductDescriptionPlainText(description) ||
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
    if (!hasMultipleImages || isNavigating || !isCardInView) return

    if (!autoPreviewPlayedRef.current) {
      autoPreviewPlayedRef.current = true
      autoKickoffTimeoutRef.current = window.setTimeout(() => {
        setCurrentImageIndex((current) =>
          current === availableImageUrls.length - 1 ? 0 : current + 1
        )
      }, 450)
    }

    const intervalId = window.setInterval(() => {
      setCurrentImageIndex((current) =>
        current === availableImageUrls.length - 1 ? 0 : current + 1
      )
    }, 3200)

    return () => {
      window.clearInterval(intervalId)
      if (autoKickoffTimeoutRef.current) {
        window.clearTimeout(autoKickoffTimeoutRef.current)
        autoKickoffTimeoutRef.current = null
      }
    }
  }, [availableImageUrls.length, hasMultipleImages, isNavigating, isCardInView])

  useEffect(() => {
    return () => {
      if (navigationResetRef.current) {
        window.clearTimeout(navigationResetRef.current)
      }

      if (cartFeedbackResetRef.current) {
        window.clearTimeout(cartFeedbackResetRef.current)
      }

      if (autoKickoffTimeoutRef.current) {
        window.clearTimeout(autoKickoffTimeoutRef.current)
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
      ref={cardRef}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10px' }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn(
        'bg-white relative flex flex-col overflow-hidden cursor-pointer group transform-gpu transition-all duration-300 ease-out',
        isNavigating && 'scale-[0.99] opacity-90',
        flat
          ? 'border-0 shadow-none'
          : isNeutral
            ? 'rounded-lg border border-[#e2e8f0] shadow-none hover:-translate-y-0.5 hover:border-[#cbd6e2]'
            : 'ring-1 ring-black/[0.06] shadow-[0_4px_20px_rgba(0,0,0,0.09)] hover:-translate-y-1 hover:ring-black/[0.08] hover:shadow-[0_8px_28px_rgba(0,0,0,0.13)]',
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
        <TapHintOverlay visible={showHint} />
      </div>

      {/* Removed absolute badges from image top-left */}

      <div className={cn('flex flex-1 flex-col p-2 sm:p-2.5', flat ? 'pt-1' : '')}>
        <h3 className="text-sm font-semibold text-gray-900 mt-2 leading-snug line-clamp-2">
          {name}
        </h3>

        {/* Stars + badge % sur la même ligne */}
        <div className="flex items-center gap-2 mt-1 justify-between">
          <StarRating
            rating={mockRating.rating}
            reviewCount={mockRating.count}
            size={12}
          />
          {discount > 0 && (
            <span className="text-[10px] font-semibold rounded-[5px] text-white bg-red-500 px-1.5 py-0.5">
              -{discount}%
            </span>
          )}
        </div>

        {/* Prix + prix barré uniquement */}
        <div className="flex items-baseline gap-2 mt-3 justify-between">
          <span className="text-base sm:text-lg font-bold text-gray-900 whitespace-nowrap">
            {formatPrice(price)}
          </span>
          {comparePrice && comparePrice > price && (
            <span className="text-base sm:text-lg text-gray-500 line-through whitespace-nowrap">
              {formatPrice(comparePrice)}
            </span>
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

      {/* Hover Overlay Button */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isOutOfStock}
        title={isOutOfStock ? 'Epuisé' : 'Ajouter au panier'}
        onMouseEnter={() => setIsCartHovered(true)}
        onMouseLeave={() => setIsCartHovered(false)}
        className="absolute inset-x-0 bottom-0 z-50 translate-y-[101%] group-hover:translate-y-0 transition-transform duration-300 bg-[#0d1b3e] hover:bg-[#24bcb8] text-white text-[11px] sm:text-xs font-bold tracking-[0.15em] uppercase text-center py-3 sm:py-3.5 flex items-center justify-center gap-2"
      >
        <ShoppingCartIcon
          className={cn('shrink-0 transition-colors', isOutOfStock ? 'text-white/60' : 'text-white')}
          active={showCartFeedback || isCartHovered}
          playToken={cartFeedbackKey}
          tone="light"
          size={16}
        />
        {isOutOfStock ? 'Epuisé' : showCartFeedback ? 'Ajouté' : 'Ajouter au panier'}
      </button>
    </motion.div>
  )
}

