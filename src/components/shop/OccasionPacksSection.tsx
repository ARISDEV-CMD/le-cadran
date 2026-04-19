import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Gift } from 'lucide-react'

import { cn, formatPrice } from '@/lib/utils'

export type OccasionPackProduct = {
  id: string
  name: string
  slug: string
  image?: string | null
  price: number
}

export type OccasionPack = {
  eyebrow: string
  title: string
  subtitle: string
  href: string
  cta: string
  note: string
  theme: 'celebration' | 'union' | 'romance' | 'prestige'
  products: OccasionPackProduct[]
}

const PACK_THEMES: Record<
  OccasionPack['theme'],
  {
    shell: string
    topLine: string
    badge: string
    chip: string
    cta: string
    glow: string
  }
> = {
  celebration: {
    shell: 'bg-[linear-gradient(160deg,#0d1b3e_0%,#173a72_100%)]',
    topLine: 'from-[#24bcb8] via-[#d4af37] to-[#24bcb8]',
    badge: 'bg-[#24bcb8] text-[#0d1b3e]',
    chip: 'bg-white/10 text-white',
    cta: 'bg-white text-[#0d1b3e]',
    glow: 'bg-[#24bcb8]/20',
  },
  union: {
    shell: 'bg-[linear-gradient(160deg,#151b33_0%,#293153_100%)]',
    topLine: 'from-[#f0e6c8] via-[#d4af37] to-[#f0e6c8]',
    badge: 'bg-[#f0e6c8] text-[#0d1b3e]',
    chip: 'bg-white/10 text-white',
    cta: 'bg-[#f0e6c8] text-[#0d1b3e]',
    glow: 'bg-[#d4af37]/18',
  },
  romance: {
    shell: 'bg-[linear-gradient(160deg,#0d1b3e_0%,#40285a_100%)]',
    topLine: 'from-[#24bcb8] via-[#ffffff] to-[#24bcb8]',
    badge: 'bg-white text-[#0d1b3e]',
    chip: 'bg-white/10 text-white',
    cta: 'bg-[#24bcb8] text-[#0d1b3e]',
    glow: 'bg-[#ffffff]/14',
  },
  prestige: {
    shell: 'bg-[linear-gradient(160deg,#0a1226_0%,#0d1b3e_55%,#224b85_100%)]',
    topLine: 'from-[#d4af37] via-[#24bcb8] to-[#d4af37]',
    badge: 'bg-[#d4af37] text-[#0d1b3e]',
    chip: 'bg-white/10 text-white',
    cta: 'bg-white text-[#0d1b3e]',
    glow: 'bg-[#24bcb8]/16',
  },
}

export default function OccasionPacksSection({
  packs,
}: {
  packs: OccasionPack[]
}) {
  return (
    <div className="min-w-0">
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0 xl:gap-2.5">
        {packs.map((pack) => {
          const theme = PACK_THEMES[pack.theme]
          const leadProduct = pack.products[0]
          const supportingProducts = pack.products.slice(1, 3)
          const startingPrice = Math.min(...pack.products.map((product) => product.price))

          return (
            <Link
              key={pack.title}
              href={pack.href}
              className={cn(
                'group relative min-w-[238px] flex-[0_0_238px] overflow-hidden sm:min-w-[266px] sm:flex-[0_0_266px] lg:min-w-0 lg:flex-auto',
                theme.shell
              )}
            >
              <div className={cn('absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r', theme.topLine)} />
              <div className="absolute inset-0 opacity-[0.11] [background-image:linear-gradient(to_right,rgba(255,255,255,0.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.55)_1px,transparent_1px)] [background-size:20px_20px]" />
              <div className={cn('absolute -right-10 top-10 h-28 w-28 rounded-full blur-3xl', theme.glow)} />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08)_0%,transparent_35%,rgba(0,0,0,0.26)_100%)]" />

              <div className="relative z-10 flex h-full min-h-[320px] flex-col px-3.5 pb-3.5 pt-3.5 lg:min-h-[340px]">
                <div className="flex items-start justify-between gap-2">
                  <span className={cn('inline-flex px-2 py-1 text-[8px] font-black uppercase tracking-[0.18em]', theme.badge)}>
                    {pack.eyebrow}
                  </span>
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-white/72 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </div>

                <div className="mt-3">
                  <h3 className="max-w-[13rem] text-[1.2rem] font-black uppercase leading-[0.92] tracking-[-0.03em] text-white">
                    {pack.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 max-w-[14rem] text-[10.5px] leading-4 text-white/80">
                    {pack.subtitle}
                  </p>
                </div>

                <div className="relative mt-3 flex-1">
                  {leadProduct?.image ? (
                    <div className="occasion-pack-float relative mx-auto h-[150px] w-[150px] lg:h-[162px] lg:w-[162px]">
                      <Image
                        src={leadProduct.image}
                        alt={leadProduct.name}
                        fill
                        className="object-contain drop-shadow-[0_16px_30px_rgba(2,6,23,0.36)] transition-transform duration-700 group-hover:scale-[1.05]"
                        sizes="180px"
                      />
                    </div>
                  ) : null}

                  {supportingProducts.map((product, index) => (
                    <div
                      key={product.id}
                      className={cn(
                        'absolute h-[72px] w-[72px] overflow-hidden bg-white/10 backdrop-blur-[2px]',
                        index === 0
                          ? 'occasion-pack-float-alt left-0 top-2'
                          : 'occasion-pack-float-delayed bottom-0 right-1'
                      )}
                    >
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-contain p-2"
                          sizes="72px"
                        />
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={cn('inline-flex items-center gap-1 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.15em]', theme.chip)}>
                    <Gift size={10} />
                    {pack.note}
                  </span>
                  <span className={cn('inline-flex px-2 py-1 text-[8px] font-bold uppercase tracking-[0.15em]', theme.chip)}>
                    A partir de {formatPrice(startingPrice)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/72">
                    {pack.products.length} idees
                  </span>
                  <span className={cn('inline-flex items-center justify-center px-3 py-2 text-[9px] font-black uppercase tracking-[0.16em]', theme.cta)}>
                    {pack.cta}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
