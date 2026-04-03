'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'

type MobileHeroSlide = {
  src: string
  alt: string
  href: string
}

const slides: MobileHeroSlide[] = [
  {
    src: '/images/banair/main_banair.png',
    alt: 'Banniere principale Le Cadran',
    href: '/catalogue?featured=true',
  },
  {
    src: '/images/banair/im1.png',
    alt: 'Selection promotionnelle Le Cadran',
    href: '/catalogue?sort=newest',
  },
  {
    src: '/images/banair/scroll1.png',
    alt: 'Decouverte des nouveautes Le Cadran',
    href: '/catalogue',
  },
]

export default function MobileHeroCarousel() {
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
    }, 4500)

    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
      window.clearInterval(autoplay)
    }
  }, [emblaApi, onSelect])

  return (
    <div className="group relative overflow-hidden rounded-none bg-[#1a2440] shadow-lg">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((slide) => (
            <div key={slide.src} className="min-w-0 flex-[0_0_100%]">
              <Link href={slide.href} className="relative block aspect-[16/9] w-full">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="100vw"
                />
                <div className="absolute inset-0 bg-black/5" />
                <div className="absolute bottom-4 left-4 rounded-full bg-midnight/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d8ff2d] backdrop-blur-sm">
                  Le choix des passionnes
                </div>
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
            aria-label={`Aller a la banniere ${index + 1}`}
          />
        ))}
      </div>
    </div>
  )
}
