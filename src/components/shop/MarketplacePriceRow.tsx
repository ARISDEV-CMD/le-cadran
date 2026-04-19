import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { formatPrice, getDiscountPercent } from '@/lib/utils'

type MarketplacePriceProduct = {
  id: string
  name: string
  slug: string
  price: number
  comparePrice?: number | null
  image?: string | null
  brand?: string | null
  category: string
}

export default function MarketplacePriceRow({
  products,
}: {
  products: MarketplacePriceProduct[]
}) {
  return (
    <div className="min-w-0">
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0 xl:grid-cols-4 xl:gap-2.5">
        {products.map((product, index) => {
          const discount = getDiscountPercent(product.price, product.comparePrice ?? 0)

          return (
            <Link
              key={product.id}
              href={`/shop/products/${product.slug}`}
              className="group relative min-w-[168px] flex-[0_0_168px] overflow-hidden bg-[linear-gradient(180deg,#0d1b3e_0%,#13295c_100%)] sm:min-w-[182px] sm:flex-[0_0_182px] lg:min-w-0 lg:flex-auto"
            >
              <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(to_right,rgba(255,255,255,0.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.55)_1px,transparent_1px)] [background-size:20px_20px]" />
              <div className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,#24bcb8_0%,#c9a84c_100%)]" />
              <div className="absolute right-2 top-2 rounded-full bg-white/10 p-1 text-white/70 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                <ArrowUpRight size={12} />
              </div>
              <div className="absolute inset-x-0 top-0 h-16 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.12)_0%,transparent_72%)]" />

              <div className="relative z-10 flex h-full min-h-[288px] flex-col px-3 pb-3 pt-3 lg:min-h-[312px] xl:min-h-[324px]">
                <div>
                  <span className="inline-flex bg-[#24bcb8] px-2 py-1 text-[8px] font-black uppercase tracking-[0.18em] text-[#0d1b3e]">
                    {index === 0 ? 'Prix fort' : index === 1 ? 'Top choix' : index === 2 ? 'Bon plan' : 'Selection'}
                  </span>
                  <h3 className="mt-2 line-clamp-2 min-h-[2.8rem] text-[1rem] font-black uppercase leading-[0.92] tracking-[-0.03em] text-white sm:text-[1.08rem]">
                    {product.name}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/72">
                    {product.brand || product.category}
                  </p>
                </div>

                <div className="relative mt-2 flex-1">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-contain object-center p-1 transition-transform duration-700 group-hover:scale-[1.06]"
                      sizes="(max-width: 1024px) 182px, 260px"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-white/25">⌚</div>
                  )}
                </div>

                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <div className="bg-[#c9a84c] px-2.5 py-2 text-[#0d1b3e]">
                    <p className="text-[1rem] font-black leading-none sm:text-[1.08rem]">
                      {formatPrice(product.price)}
                    </p>
                  </div>

                  {discount > 0 ? (
                    <span className="shrink-0 bg-[#ff5b3d] px-1.5 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-white">
                      -{discount}%
                    </span>
                  ) : null}
                </div>

                {product.comparePrice && product.comparePrice > product.price ? (
                  <p className="mt-1 text-[11px] font-medium text-white/58 line-through">
                    {formatPrice(product.comparePrice)}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] font-medium text-white/58">
                    Le Cadran
                  </p>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
