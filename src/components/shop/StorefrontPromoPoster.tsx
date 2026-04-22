import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { cn } from '@/lib/utils'

export type StorefrontPromoPosterTheme = 'montres' | 'bijoux' | 'selection'

export interface StorefrontPromoPosterConfig {
  image: string
  alt: string
  href: string
  eyebrow: string
  title: string
  subtitle: string
  footer: string
  theme: StorefrontPromoPosterTheme
}

const POSTER_THEMES: Record<
  StorefrontPromoPosterTheme,
  {
    // shell: string
    accent: string
    footer: string
    title: string
    subtitle: string
  }
> = {
  montres: {
    // shell: 'bg-[linear-gradient(180deg,#0d1b3e_0%,#13295c_56%,#091227_100%)]',
    accent: 'bg-[#24bcb8] text-[#0d1b3e]',
    footer: 'bg-[#24bcb8] text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/82',
  },
  bijoux: {
    // shell: 'bg-[linear-gradient(180deg,#0d1b3e_0%,#1d2445_52%,#090d1b_100%)]',
    accent: 'bg-[#c9a84c] text-[#0d1b3e]',
    footer: 'bg-[#f0e6c8] text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/80',
  },
  selection: {
    // shell: 'bg-[linear-gradient(180deg,#091227_0%,#153365_52%,#0d1b3e_100%)]',
    accent: 'bg-white text-[#0d1b3e]',
    footer: 'bg-white text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/82',
  },
}

export default function StorefrontPromoPoster({
  poster,
  compact = false,
  matchCardHeight = false,
  className,
}: {
  poster: StorefrontPromoPosterConfig
  compact?: boolean
  matchCardHeight?: boolean
  className?: string
}) {
  // const theme = POSTER_THEMES[poster.theme]

  return (
    <Link
      href={poster.href}
      className={cn(
        'group relative flex h-full w-full flex-col overflow-hidden rounded-[8px] sm:rounded-[10px]',
        compact ? 'min-h-[232px]' : matchCardHeight ? 'min-h-[100%]' : 'min-h-[390px]',
        className
      )}
    >
      <Image
        src={poster.image}
        alt={poster.alt}
        fill
        className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
        sizes={compact ? '(max-width: 640px) 50vw, 280px' : '(max-width: 1280px) 220px, 244px'}
      />
    </Link>
  )
}
