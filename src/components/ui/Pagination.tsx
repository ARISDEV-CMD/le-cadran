import Link from 'next/link'

import { cn } from '@/lib/utils'

interface Props {
  currentPage: number
  totalPages: number
  filters: object
}

export default function Pagination({ currentPage, totalPages, filters }: Props) {
  const maxVisiblePages = 5

  const makeHref = (page: number) => {
    const params = new URLSearchParams()
    const entries = Object.entries({ ...(filters as Record<string, unknown>), page })

    entries.forEach(([key, value]) => {
      if (!value || key === 'pageSize') return
      if (key === 'sortBy' && String(value) === 'newest') return
      params.set(key, String(value))
    })

    return `/shop/products?${params}`
  }

  const visiblePages = Math.min(totalPages, maxVisiblePages)
  const halfWindow = Math.floor(maxVisiblePages / 2)
  const startPage = Math.max(1, Math.min(currentPage - halfWindow, totalPages - visiblePages + 1))
  const pages = Array.from({ length: visiblePages }, (_, index) => startPage + index)

  return (
    <div className="flex max-w-full items-center justify-center overflow-x-hidden">
      <div className="inline-flex max-w-full items-center gap-1.5 rounded-xl border-[#dbe4ef] bg-white p-1.5 sm:gap-2 sm:p-2">
        {currentPage > 1 ? (
          <Link
            href={makeHref(currentPage - 1)}
            aria-label="Page precedente"
            className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#d9e2ee] text-sm font-semibold text-[#6c7891] transition-colors hover:border-[#24bcb8]/50 hover:bg-[#ecfffc] hover:text-[#0d1b3e]"
          >
            ‹
          </Link>
        ) : null}

        {pages.map((page) => (
          <Link
            key={page}
            href={makeHref(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={cn(
              'flex h-10 min-w-10 items-center justify-center rounded-[12px] border px-3 text-sm font-semibold transition-all',
              page === currentPage
                ? 'border-[#0d1b3e] bg-[#0d1b3e] text-white shadow-[0_12px_24px_rgba(13,27,62,0.2)]'
                : 'border-[#d9e2ee] text-[#6c7891] hover:border-[#24bcb8]/50 hover:bg-[#ecfffc] hover:text-[#0d1b3e]'
            )}
          >
            {page}
          </Link>
        ))}

        {currentPage < totalPages ? (
          <Link
            href={makeHref(currentPage + 1)}
            aria-label="Page suivante"
            className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#d9e2ee] text-sm font-semibold text-[#6c7891] transition-colors hover:border-[#24bcb8]/50 hover:bg-[#ecfffc] hover:text-[#0d1b3e]"
          >
            ›
          </Link>
        ) : null}
      </div>
    </div>
  )
}
