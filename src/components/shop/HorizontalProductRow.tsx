'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import { useCallback, useEffect, useRef, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { cn } from '@/lib/utils'
import ProductCard from './ProductCard'
import StorefrontPromoPoster, { type StorefrontPromoPosterConfig } from './StorefrontPromoPoster'

interface HorizontalProductRowProps {
  title?: string
  products: any[]
  desktopLead?: StorefrontPromoPosterConfig
  autoScrollOnView?: boolean
  autoScrollIntervalMs?: number
  mobileLimit?: number
}

export default function HorizontalProductRow({
  title: _title = '',
  products,
  desktopLead,
  autoScrollOnView = false,
  autoScrollIntervalMs = 3200,
  mobileLimit,
}: HorizontalProductRowProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: false,
  })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [isDesktopViewport, setIsDesktopViewport] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const autoScrollDirectionRef = useRef<1 | -1>(1)
  const mobileProducts = mobileLimit ? products.slice(0, mobileLimit) : products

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
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi, onSelect])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    const handleChange = () => setIsDesktopViewport(mediaQuery.matches)

    handleChange()
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }

    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }, [])

  useEffect(() => {
    if (!autoScrollOnView || !isDesktopViewport) {
      setIsInView(false)
      return
    }

    const node = rootRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting && entry.intersectionRatio >= 0.35)
      },
      { threshold: [0.2, 0.35, 0.6] }
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [autoScrollOnView, isDesktopViewport])

  useEffect(() => {
    if (!emblaApi || !autoScrollOnView || !isDesktopViewport || !isInView) return

    const autoplay = window.setInterval(() => {
      if (!emblaApi.canScrollNext() && !emblaApi.canScrollPrev()) return

      if (autoScrollDirectionRef.current === 1) {
        if (emblaApi.canScrollNext()) {
          emblaApi.scrollNext()
          return
        }

        autoScrollDirectionRef.current = -1
        emblaApi.scrollPrev()
        return
      }

      if (emblaApi.canScrollPrev()) {
        emblaApi.scrollPrev()
        return
      }

      autoScrollDirectionRef.current = 1
      emblaApi.scrollNext()
    }, autoScrollIntervalMs)

    return () => window.clearInterval(autoplay)
  }, [autoScrollIntervalMs, autoScrollOnView, emblaApi, isDesktopViewport, isInView])

  return (
    <div ref={rootRef} className="min-w-0">
      {/* {title ? <h2 className="mb-3 hidden font-playfair text-xl font-bold text-midnight lg:block sm:text-2xl">{title}</h2> : null} */}

      <div className="grid grid-cols-2 gap-0.5 sm:grid-cols-3 sm:gap-3 lg:hidden">
        {mobileProducts.map((product) => (
          <ProductCard key={product.id} {...product} flat />
        ))}
      </div>

      {desktopLead ? (
        <div className="hidden min-w-0 items-stretch gap-2 lg:grid lg:grid-cols-[216px,minmax(0,1fr)] xl:grid-cols-[242px,minmax(0,1fr)]">
          <StorefrontPromoPoster poster={desktopLead} matchCardHeight className="h-full self-stretch" />

          <div ref={emblaRef} className="min-w-0 overflow-hidden">
            <div className="flex items-stretch gap-2 pb-2">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="min-w-[220px] flex-[0_0_220px] xl:min-w-[calc(25%-6px)] xl:flex-[0_0_calc(25%-6px)]"
                >
                  <ProductCard {...product} flat />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div ref={emblaRef} className="hidden min-w-0 overflow-hidden lg:block">
          <div className="flex gap-2 pb-2">
            {products.map((product) => (
              <div
                key={product.id}
                className="min-w-[220px] flex-[0_0_220px] xl:min-w-[calc(25%-6px)] xl:flex-[0_0_calc(25%-6px)]"
              >
                <ProductCard {...product} flat />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 hidden justify-end gap-2 lg:flex">
        <button
          type="button"
          onClick={() => emblaApi?.scrollPrev()}
          disabled={!canPrev}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full border transition-colors',
            canPrev
              ? 'border-border-cadran bg-white text-midnight hover:bg-[#24bcb8] hover:text-white'
              : 'cursor-not-allowed border-[#e5e7eb] bg-[#f8fafc] text-[#c0c8d6]'
          )}
          aria-label="Precedent"
        >
          <ChevronLeftMotionIcon className="h-5 w-5" size={20} />
        </button>
        <button
          type="button"
          onClick={() => emblaApi?.scrollNext()}
          disabled={!canNext}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full border transition-colors',
            canNext
              ? 'border-border-cadran bg-white text-midnight hover:bg-[#24bcb8] hover:text-white'
              : 'cursor-not-allowed border-[#e5e7eb] bg-[#f8fafc] text-[#c0c8d6]'
          )}
          aria-label="Suivant"
        >
          <ChevronRightMotionIcon className="h-5 w-5" size={20} />
        </button>
      </div>
    </div>
  )
}
