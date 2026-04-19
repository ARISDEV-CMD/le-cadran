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
    shell: string
    accent: string
    footer: string
    title: string
    subtitle: string
    glow: string
  }
> = {
  montres: {
    shell: 'bg-[linear-gradient(180deg,#0d1b3e_0%,#13295c_56%,#091227_100%)]',
    accent: 'bg-[#24bcb8] text-[#0d1b3e]',
    footer: 'bg-[#24bcb8] text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/82',
    glow: 'bg-[#24bcb8]/18',
  },
  bijoux: {
    shell: 'bg-[linear-gradient(180deg,#0d1b3e_0%,#1d2445_52%,#090d1b_100%)]',
    accent: 'bg-[#c9a84c] text-[#0d1b3e]',
    footer: 'bg-[#f0e6c8] text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/80',
    glow: 'bg-[#c9a84c]/18',
  },
  selection: {
    shell: 'bg-[linear-gradient(180deg,#091227_0%,#153365_52%,#0d1b3e_100%)]',
    accent: 'bg-white text-[#0d1b3e]',
    footer: 'bg-white text-[#0d1b3e]',
    title: 'text-white',
    subtitle: 'text-white/82',
    glow: 'bg-white/14',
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
  const theme = POSTER_THEMES[poster.theme]

  return (
    <Link
      href={poster.href}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden',
        compact ? 'min-h-[232px]' : matchCardHeight ? 'min-h-0' : 'min-h-[390px]',
        className
      )}
    >
      <div className={cn('absolute inset-0', theme.shell)} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08)_0%,transparent_32%,rgba(0,0,0,0.22)_100%)]" />
      <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:18px_18px]" />
      <div className={cn('absolute -right-10 top-[22%] h-32 w-32 rounded-full blur-3xl', theme.glow)} />
      <div className="absolute left-0 right-0 top-0 h-[3px] bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.18)_50%,transparent_100%)]" />

      <div
        className={cn(
          'relative z-10 flex flex-1 flex-col',
          compact
            ? 'px-2.5 pt-2.5'
            : matchCardHeight
              ? 'px-3 pt-3 xl:px-3.5 xl:pt-3.5'
              : 'px-3.5 pt-3.5 xl:px-4 xl:pt-4'
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className={cn(
              'inline-flex w-fit px-2 py-1 font-black uppercase tracking-[0.16em]',
              compact ? 'text-[8px]' : 'text-[9px]',
              theme.accent
            )}
          >
            {poster.eyebrow}
          </span>
          <ArrowUpRight
            size={compact ? 14 : 16}
            className="shrink-0 text-white/68 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </div>

        <div
          className={cn(
            'mt-3 max-w-[12rem]',
            compact
              ? 'max-w-[10rem]'
              : matchCardHeight
                ? 'max-w-[10.5rem] xl:max-w-[11.25rem]'
                : 'max-w-[11rem] xl:max-w-[12rem]'
          )}
        >
          <h3
            className={cn(
              'font-black uppercase leading-[0.92] tracking-[-0.03em]',
              compact ? 'text-[1rem]' : matchCardHeight ? 'text-[1.22rem] xl:text-[1.38rem]' : 'text-[1.45rem] xl:text-[1.65rem]',
              theme.title
            )}
          >
            {poster.title}
          </h3>
          <p
            className={cn(
              'mt-2 font-medium',
              compact
                ? 'text-[10px] leading-4'
                : matchCardHeight
                  ? 'line-clamp-2 text-[10px] leading-4'
                  : 'text-[11px] leading-[1.05rem]',
              theme.subtitle
            )}
          >
            {poster.subtitle}
          </p>
        </div>

        <div
          className={cn(
            'relative flex-1',
            compact
              ? 'mt-1 min-h-[154px] -mx-2'
              : matchCardHeight
                ? 'min-h-[198px] xl:min-h-[214px] -mx-3 xl:-mx-3.5 -mt-1'
                : 'mt-1 min-h-[264px] xl:min-h-[282px] -mx-1'
          )}
        >
          <Image
            src={poster.image}
            alt={poster.alt}
            fill
            className={cn(
              'object-contain object-bottom drop-shadow-[0_18px_34px_rgba(2,6,23,0.28)] transition-transform duration-700 group-hover:scale-[1.03]',
              compact
                ? 'scale-[1.12] p-0'
                : matchCardHeight
                  ? 'scale-[1.2] xl:scale-[1.24] p-0'
                  : 'scale-[1.08] p-1.5 xl:p-2'
            )}
            sizes={compact ? '(max-width: 640px) 50vw, 280px' : '(max-width: 1280px) 220px, 244px'}
          />
        </div>
      </div>

      <div
        className={cn(
          'relative z-10 flex items-center justify-between gap-2 px-3 py-2.5',
          theme.footer,
          compact ? 'min-h-[42px]' : matchCardHeight ? 'min-h-[44px] px-2.5 py-2' : 'min-h-[50px]'
        )}
      >
        <span className={cn('font-black uppercase tracking-[0.12em]', compact ? 'text-[8px]' : 'text-[9px]')}>
          {poster.footer}
        </span>
        <span className={cn('font-bold uppercase tracking-[0.14em]', compact ? 'text-[8px]' : 'text-[9px]')}>
          Voir
        </span>
      </div>
    </Link>
  )
}
