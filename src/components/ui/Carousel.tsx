'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import type { EmblaOptionsType } from 'embla-carousel'
import { cn } from '@/lib/utils'

export default function Carousel({
  children,
  options,
  className,
  viewportClassName,
  containerClassName,
  showArrows = true,
}: {
  children: React.ReactNode
  options?: EmblaOptionsType
  className?: string
  viewportClassName?: string
  containerClassName?: string
  showArrows?: boolean
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
    ...options,
  })

  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanScrollPrev(emblaApi.canScrollPrev())
    setCanScrollNext(emblaApi.canScrollNext())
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

  return (
    <div className={cn('relative', className)}>
      <div ref={emblaRef} className={cn('overflow-hidden', viewportClassName)}>
        <div className={cn('flex', containerClassName)}>{children}</div>
      </div>

      {showArrows && (
        <div className="hidden md:flex items-center justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            disabled={!canScrollPrev}
            className={cn(
              'w-9 h-9 border border-dark-200 bg-dark-500 text-silver-300 flex items-center justify-center transition-colors',
              canScrollPrev ? 'hover:border-gold-500/50 hover:text-gold-400' : 'opacity-40 cursor-not-allowed'
            )}
            aria-label="Précédent"
            title="Précédent"
          >
            <ChevronLeftMotionIcon className="h-4 w-4" size={16} />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            disabled={!canScrollNext}
            className={cn(
              'w-9 h-9 border border-dark-200 bg-dark-500 text-silver-300 flex items-center justify-center transition-colors',
              canScrollNext ? 'hover:border-gold-500/50 hover:text-gold-400' : 'opacity-40 cursor-not-allowed'
            )}
            aria-label="Suivant"
            title="Suivant"
          >
            <ChevronRightMotionIcon className="h-4 w-4" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
