'use client'
import { useRouter, useSearchParams } from 'next/navigation'

export const PRODUCT_SORT_OPTIONS = [
  { value: 'newest',     label: 'Nouveautés' },
  { value: 'featured',   label: 'Mis en avant' },
  { value: 'price_asc',  label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
]

export default function ProductSort({ currentSort }: { currentSort?: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sortBy', value)
    params.delete('page')
    router.push(`/shop/products?${params}`)
  }

  return (
    <select
      value={currentSort ?? 'newest'}
      onChange={e => handleChange(e.target.value)}
      className="input-luxury w-auto text-xs tracking-wider cursor-pointer"
    >
      {PRODUCT_SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}
