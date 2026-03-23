import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Props { currentPage: number; totalPages: number; filters: any }
export default function Pagination({ currentPage, totalPages, filters }: Props) {
  const makeHref = (page: number) => {
    const params = new URLSearchParams()
    Object.entries({ ...filters, page }).forEach(([k,v]) => v && params.set(k, String(v)))
    return `/shop/products?${params}`
  }
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1)
  return (
    <div className="flex items-center justify-center gap-2">
      {currentPage > 1 && (
        <Link href={makeHref(currentPage-1)} className="w-9 h-9 border border-dark-200 flex items-center justify-center text-silver-400 hover:border-gold-500/50 hover:text-gold-400 transition-colors text-sm">‹</Link>
      )}
      {pages.map(p => (
        <Link key={p} href={makeHref(p)}
          className={cn('w-9 h-9 flex items-center justify-center text-xs border transition-colors',
            p===currentPage ? 'bg-gold-500 text-dark-700 border-gold-500 font-medium' : 'border-dark-200 text-silver-400 hover:border-gold-500/50 hover:text-gold-400')}>
          {p}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link href={makeHref(currentPage+1)} className="w-9 h-9 border border-dark-200 flex items-center justify-center text-silver-400 hover:border-gold-500/50 hover:text-gold-400 transition-colors text-sm">›</Link>
      )}
    </div>
  )
}
