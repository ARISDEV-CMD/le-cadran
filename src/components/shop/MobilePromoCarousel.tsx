'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'

type MobilePromoSlide = {
  src: string
  alt: string
  href: string
}

const slides: MobilePromoSlide[] = [
  {
    src: '/images/banair/seconde_banair.png',
    alt: 'Promotion Le Cadran',
    href: '/catalogue?featured=true',
  },
  {
    src: '/images/banair/car_banair.png',
    alt: 'Nouveautes Le Cadran',
    href: '/catalogue?sort=newest',
  },
  {
    src: '/images/banair/im2.png',
    alt: 'Selection montres Le Cadran',
    href: '/catalogue?categorie=montres',
  },
  {
    src: '/images/banair/im3.png',
    alt: 'Selection premium Le Cadran',
    href: '/catalogue?featured=true',
  },
]

export default function MobilePromoCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    loop: true,
    dragFree: false,
  })
  const [selectedIndex, setSelectedIndex] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)

    const autoplay = window.setInterval(() => {
      emblaApi.scrollNext()
    }, 4800)

    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
      window.clearInterval(autoplay)
    }
  }, [emblaApi, onSelect])

  return (
    <div className="group relative overflow-hidden rounded-none bg-slate-100 sm:rounded-[12px]">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((slide) => (
            <div key={slide.src} className="min-w-0 flex-[0_0_100%]">
              <Link href={slide.href} className="relative block aspect-[2.35/1] w-full">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  className="object-cover object-center"
                  sizes="100vw"
                />
                <div className="absolute inset-0 bg-black/5" />
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5">
        {slides.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => emblaApi?.scrollTo(index)}
            className={`h-2 rounded-full transition-all ${selectedIndex === index ? 'w-5 bg-white' : 'w-2 bg-white/55'}`}
            aria-label={`Aller a la promo ${index + 1}`}
          />
        ))}
      </div>
    </div>
  )
}
