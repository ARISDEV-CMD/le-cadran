'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import { cn } from '@/lib/utils'

const BRANDS = [
  { id: 'casio', name: 'CASIO', slug: 'casio', logoType: 'casio' },
  { id: 'orient', name: 'ORIENT', slug: 'orient', logoType: 'orient' },
  { id: 'rolex', name: 'ROLEX', slug: 'rolex', logoType: 'rolex' },
  { id: 'seiko', name: 'SEIKO', slug: 'seiko', logoType: 'seiko' },
  { id: 'tissot', name: 'TISSOT', slug: 'tissot', logoType: 'tissot' },
  { id: 'geneva', name: 'Geneva', slug: 'geneva', logoType: 'geneva' },
  { id: 'patek', name: 'Patek Philippe', slug: 'patek-philippe', logoType: 'patek' },
  { id: 'omega', name: 'OMEGA', slug: 'omega', logoType: 'omega' },
  { id: 'ap', name: 'Audemars Piguet', slug: 'audemars-piguet', logoType: 'ap' },
  { id: 'cartier', name: 'Cartier', slug: 'cartier', logoType: 'cartier' },
]

function BrandLogo({ type }: { type: string }) {
  switch (type) {
    case 'casio':
      return (
        <div className="font-sans text-[22px] font-[900] text-[#003087] tracking-[-1px] leading-none select-none">
          CASIO
        </div>
      )
    case 'orient':
      return (
        <div className="font-display text-[18px] font-semibold text-[#1a1a1a] tracking-[3px] border-y-[1.5px] border-[#1a1a1a] py-0.5 leading-none select-none">
          ORIENT
        </div>
      )
    case 'rolex':
      return (
        <div className="flex flex-col items-center select-none">
          <div className="font-serif text-[20px] font-bold text-[#006039] tracking-[2px] leading-tight">ROLEX</div>
          <small className="text-[7px] tracking-[1.5px] text-[#a07c3f] uppercase font-medium">Geneva · Est. 1905</small>
        </div>
      )
    case 'seiko':
      return (
        <div className="font-sans text-[24px] font-[900] text-[#c8102e] tracking-tight italic leading-none select-none">
          SEIKO
        </div>
      )
    case 'tissot':
      return (
        <div className="font-display text-[22px] font-semibold text-[#002f6c] tracking-[4px] leading-none select-none">
          TISSOT
        </div>
      )
    case 'geneva':
      return (
        <div className="font-serif text-[17px] font-normal text-[#4a4a4a] tracking-[3px] italic leading-none select-none">
          Geneva
        </div>
      )
    case 'patek':
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div className="font-serif text-[11px] font-bold text-[#1a1a1a] tracking-[1.5px] uppercase">
            Patek Philippe
          </div>
          <span className="text-[8px] tracking-[2px] text-[#7a6a50] font-normal italic mt-0.5">Genève</span>
        </div>
      )
    case 'omega':
      return (
        <div className="flex items-center gap-1.5 select-none">
          <span className="text-[30px] text-[#1a1a1a] leading-none">Ω</span>
          <span className="font-display text-[17px] tracking-[2px] text-[#1a1a1a] font-semibold">OMEGA</span>
        </div>
      )
    case 'ap':
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div className="font-serif text-[10px] font-bold text-[#1a1a1a] tracking-[1px] uppercase">
            Audemars Piguet
          </div>
          <span className="text-[8px] tracking-[2px] text-[#9a7c50] font-normal italic mt-0.5">Le Brassus · 1875</span>
        </div>
      )
    case 'cartier':
      return (
        <div className="font-serif text-[20px] font-normal text-[#8b0000] tracking-[3px] italic leading-none select-none">
          Cartier
        </div>
      )
    default:
      return null
  }
}

export default function BrandCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: false,
  })
  const [canGoPrev, setCanGoPrev] = useState(false)
  const [canGoNext, setCanGoNext] = useState(false)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanGoPrev(emblaApi.canScrollPrev())
    setCanGoNext(emblaApi.canScrollNext())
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
    <div className="mb-6 rounded-[4px] py-3 sm:mb-8 sm:py-7 md:py-8">
      <div className="mb-4 sm:mb-6">
        <h1 className="font-serif text-2xl font-bold uppercase tracking-[0.08em] text-[#1a1a1a] sm:text-[30px]">
          Nos grandes marques
        </h1>
      </div>

      <div className="grid grid-cols-3 gap-2.5 md:hidden">
        {BRANDS.slice(0, 6).map((brand) => (
          <Link
            key={brand.id}
            href={`/shop/products?brand=${brand.slug}`}
            className="group flex h-[74px] items-center justify-center rounded-[8px] border border-[#e8e4dc] bg-white p-3 transition-all hover:border-[#c8b89a]"
          >
            <BrandLogo type={brand.logoType} />
          </Link>
        ))}
      </div>

      <div className="relative hidden md:block">
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex gap-3">
            {BRANDS.map((brand) => (
              <Link
                key={brand.id}
                href={`/shop/products?brand=${brand.slug}`}
                className="group flex h-[76px] w-[130px] flex-[0_0_130px] items-center justify-center rounded-[3px] border border-[#e8e4dc] bg-white p-3 transition-all hover:border-[#c8b89a] hover:shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:-translate-y-[1px]"
              >
                <BrandLogo type={brand.logoType} />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 hidden justify-end gap-2 md:flex">
        <button
          type="button"
          onClick={() => emblaApi?.scrollPrev()}
          disabled={!canGoPrev}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full border border-[#ddd8d0] bg-white text-[#555] transition-all",
            canGoPrev ? "hover:bg-[#1a1a1a] hover:border-[#1a1a1a] hover:text-white cursor-pointer" : "opacity-35 cursor-default"
          )}
          aria-label="Précédent"
        >
          <ChevronLeftMotionIcon className="h-4 w-4" size={16} />
        </button>
        <button
          type="button"
          onClick={() => emblaApi?.scrollNext()}
          disabled={!canGoNext}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full border border-[#ddd8d0] bg-white text-[#555] transition-all",
            canGoNext ? "hover:bg-[#1a1a1a] hover:border-[#1a1a1a] hover:text-white cursor-pointer" : "opacity-35 cursor-default"
          )}
          aria-label="Suivant"
        >
          <ChevronRightMotionIcon className="h-4 w-4" size={16} />
        </button>
      </div>
    </div>
  )
}
