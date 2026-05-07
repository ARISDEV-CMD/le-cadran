'use client'

import Trash2MotionIcon from '@/components/lottie/Trash2MotionIcon'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Edit, Eye, TrendingDown } from 'lucide-react'
import { formatPrice, cn } from '@/lib/utils'
import {
  HOME_FEATURED_TAG,
  HOME_PROMO_TAG,
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  HOME_TOP_SELLING_TAG,
  hasHomeSectionTag,
} from '@/lib/home-sections'
import { Product } from '@/types'

interface Props {
  products: Array<Product & { images: any[]; category: any; brand: any; tags: Array<{ tag: string }> }>
  total: number
  page: number
  pageSize: number
}

export default function ProductAdminTable({ products, total, page, pageSize }: Props) {
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleDelete = async (slug: string, name: string) => {
    if (!confirm(`Archiver "${name}" ? Il ne sera plus visible en boutique.`)) return
    setDeleting(slug)
    try {
      const res = await fetch(`/api/products/${slug}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Produit archivé')
        window.location.reload()
      } else {
        toast.error('Erreur lors de l\'archivage')
      }
    } finally {
      setDeleting(null)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="bg-dark-500 border border-dark-200">
      {/* Stats bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-200">
        <p className="text-xs text-silver-500 font-sans">
          {total} produit{total > 1 ? 's' : ''} - Page {page}/{totalPages || 1}
        </p>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-200">
              {['Produit', 'Catégorie', 'Prix', 'Stock', 'Statut', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-silver-500 font-body">
                  Aucun produit trouvé
                </td>
              </tr>
            )}
            {products.map((product) => {
              const image = product.images[0]?.url
              const inHomeFeatured = hasHomeSectionTag(product.tags, HOME_FEATURED_TAG)
              const inHomePromo = hasHomeSectionTag(product.tags, HOME_PROMO_TAG)
              const inHomeSelection = hasHomeSectionTag(product.tags, HOME_SELECTION_TAG)
              const inHomeSpotlight = hasHomeSectionTag(product.tags, HOME_SPOTLIGHT_TAG)
              const inHomeTopSelling = hasHomeSectionTag(product.tags, HOME_TOP_SELLING_TAG)
              return (
                <tr key={product.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                  {/* Product */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-dark-600 flex-shrink-0 overflow-hidden">
                        {image ? (
                          <Image src={image} alt="" width={40} height={40} className="object-contain w-full h-full" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg">⌚</div>
                        )}
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm">{product.name}</p>
                        <p className="text-[10px] text-silver-500 font-mono">{product.sku || product.id.slice(-8)}</p>
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3">
                    <span className="text-xs text-silver-400">{product.category?.name}</span>
                    {product.brand && (
                      <span className="text-[10px] text-gold-500 block">{product.brand.name}</span>
                    )}
                  </td>

                  {/* Price */}
                  <td className="px-4 py-3">
                    <span className="text-white font-display text-sm">{formatPrice(product.price)}</span>
                    {product.comparePrice && (
                      <span className="text-xs text-silver-600 line-through block">
                        {formatPrice(product.comparePrice)}
                      </span>
                    )}
                  </td>

                  {/* Stock */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {product.stock <= 3 && <TrendingDown size={12} className={product.stock === 0 ? 'text-red-400' : 'text-orange-400'} />}
                      <span className={cn(
                        'text-sm font-mono',
                        product.stock === 0 ? 'text-red-400'
                          : product.stock <= 3 ? 'text-orange-400'
                            : 'text-green-400'
                      )}>
                        {product.stock}
                      </span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <span className={cn(
                      'text-[10px] px-2 py-0.5 uppercase tracking-widest',
                      product.isActive
                        ? 'bg-green-400/10 text-green-400'
                        : 'bg-red-400/10 text-red-400'
                    )}>
                      {product.isActive ? 'Actif' : 'Inactif'}
                    </span>
                    {product.isFeatured && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-gold-500/10 text-gold-400 block mt-1 w-fit">
                        Mis en avant
                      </span>
                    )}
                    {inHomeFeatured && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-amber-500/10 text-amber-300 block mt-1 w-fit">
                        Vedettes homepage
                      </span>
                    )}
                    {inHomePromo && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-rose-500/10 text-rose-300 block mt-1 w-fit">
                        Offres homepage
                      </span>
                    )}
                    {inHomeSelection && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-sky-500/10 text-sky-300 block mt-1 w-fit">
                        Sélection maison
                      </span>
                    )}
                    {inHomeSpotlight && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-emerald-500/10 text-emerald-300 block mt-1 w-fit">
                        À la une
                      </span>
                    )}
                    {inHomeTopSelling && (
                      <span className="text-[10px] px-2 py-0.5 uppercase tracking-widest bg-violet-500/10 text-violet-300 block mt-1 w-fit">
                        Top ventes homepage
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/shop/products/${product.slug}`}
                        target="_blank"
                        className="p-1.5 text-silver-500 hover:text-white transition-colors"
                        title="Voir en boutique"
                      >
                        <Eye size={14} />
                      </Link>
                      <Link
                        href={`/admin/products/${product.slug}`}
                        className="p-1.5 text-silver-500 hover:text-gold-400 transition-colors"
                        title="Modifier"
                      >
                        <Edit size={14} />
                      </Link>
                      <button
                        onClick={() => handleDelete(product.slug, product.name)}
                        disabled={deleting === product.slug}
                        className="p-1.5 text-silver-500 hover:text-red-400 transition-colors disabled:opacity-50"
                        title="Archiver"
                      >
                        <Trash2MotionIcon className="h-[14px] w-[14px]" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 p-4 border-t border-dark-200">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <a
              key={p}
              href={`?page=${p}`}
              className={cn(
                'w-8 h-8 flex items-center justify-center text-xs border transition-colors',
                p === page
                  ? 'bg-gold-500 text-dark-700 border-gold-500'
                  : 'border-dark-200 text-silver-400 hover:border-gold-500/50 hover:text-gold-400'
              )}
            >
              {p}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
