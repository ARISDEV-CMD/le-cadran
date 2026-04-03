'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import useEmblaCarousel from 'embla-carousel-react'
import { cn } from '@/lib/utils'
import ProductCard from './ProductCard'
import ScrollTranslateIn from '@/components/motion/ScrollTranslateIn'

interface HorizontalProductRowProps {
  title?: string
  products: any[]
}

export default function HorizontalProductRow({ title = '', products }: HorizontalProductRowProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: false,
  })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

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

  return (
    <div className="mb-8">
      <div className={cn('mb-3 hidden items-center justify-between md:flex', !title && 'justify-end')}>
        {title ? <h2 className="font-playfair text-xl font-bold text-midnight sm:text-2xl">{title}</h2> : <div />}
        <div className="flex gap-2">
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
          >
            <ChevronLeft size={20} />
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
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:hidden">
        {products.map((product, index) => (
          <ScrollTranslateIn key={product.id} index={index}>
            <ProductCard {...product} flat />
          </ScrollTranslateIn>
        ))}
      </div>

      <div ref={emblaRef} className="hidden overflow-hidden lg:block">
        <div className="flex gap-2.5 pb-2">
          {products.map((product, index) => (
            <ScrollTranslateIn
              key={product.id}
              index={index}
              className="min-w-[188px] flex-[0_0_188px] xl:min-w-[calc(20%-10px)] xl:flex-[0_0_calc(20%-10px)]"
            >
              <ProductCard {...product} flat />
            </ScrollTranslateIn>
          ))}
        </div>
      </div>
    </div>
  )
}
