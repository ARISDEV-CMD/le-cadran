import { Category } from '@/types'
import { motion } from 'framer-motion'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Watch } from 'lucide-react'

interface Props { category: Category & { _count?: { products: number } } }

function getCategoryTeaser(category: Category & { children?: Category[] }) {
  const childNames = (category.children || []).slice(0, 3).map((child) => child.name)

  if (childNames.length > 0) {
    return `${childNames.join(', ')}…`
  }

  return `Découvrez les références de ${category.name.toLowerCase()} et poursuivez la navigation.`
}

export default function CategoryCard({ category }: Props) {
  const [imageLoaded, setImageLoaded] = useState(false)
  return (
    <Link href={`/shop/products?category=${category.slug}`}
      className="card-luxury group relative overflow-hidden aspect-[4/3] flex items-end p-4">
      {category.image ? (
        <div className="absolute inset-0 bg-[#0f172a]">
          <div
            aria-hidden="true"
            className={cn(
              'absolute inset-0 z-10 pointer-events-none bg-dark-600/50 flex items-center justify-center transition-opacity duration-500',
              imageLoaded ? 'opacity-0' : 'opacity-100'
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-dark-400/20 to-transparent bg-[length:200%_100%] animate-shimmer" />
            <Watch className="text-gold-500/10 animate-pulse" size={64} />
          </div>
          <Image
            src={category.image}
            alt={category.name}
            fill
            className={cn(
              "object-contain",
              !imageLoaded && "opacity-0"
            )}
            onLoadingComplete={() => setImageLoaded(true)}
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark-700 via-dark-700/20 to-transparent" />
        </div>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-dark-500 to-dark-600 flex items-center justify-center">
          <Watch size={48} className="text-dark-300 opacity-20" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-dark-700 via-dark-700/20 to-transparent" />
      <div className="relative z-10">
        <h3 className="text-base font-display text-white group-hover:text-gold-300 transition-colors">{category.name}</h3>
        {category._count && <p className="text-[10px] tracking-widest uppercase text-silver-500 mt-0.5">{category._count.products} pièces</p>}
        <p className="mt-2 line-clamp-2 max-w-[16rem] text-[12px] leading-5 text-white/78">
          {getCategoryTeaser(category)}
        </p>
      </div>
    </Link>
  )
}
