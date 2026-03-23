'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ShoppingCart, Heart, Share2, Shield, Truck, RefreshCw } from 'lucide-react'
import { Product } from '@/types'
import { formatPrice, discountPercent, cn } from '@/lib/utils'
import { useCart } from '@/hooks/useCart'

export default function ProductInfo({ product, isVipLocked = false, minVipLevel = 'NONE' }: { product: Product, isVipLocked?: boolean, minVipLevel?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const { addItem, isLoading } = useCart()
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({})
  const [quantity, setQuantity] = useState(1)
  const [wishlist, setWishlist] = useState(false)

  const variantGroups = product.variants.reduce((acc, v) => {
    if (!acc[v.name]) acc[v.name] = []
    acc[v.name].push(v)
    return acc
  }, {} as Record<string, typeof product.variants>)

  const discount = discountPercent(product.price, product.comparePrice ?? 0)
  const selectedVariant = product.variants.find(v =>
    Object.entries(selectedVariants).every(([n, val]) => v.name === n && v.value === val)
  )
  const effectivePrice = selectedVariant?.price ?? product.price
  const effectiveStock = selectedVariant?.stock ?? product.stock
  const isOutOfStock = effectiveStock === 0

  const handleAddToCart = async () => {
    if (isOutOfStock) return
    const variantKeys = Object.keys(variantGroups)
    if (variantKeys.length > 0 && variantKeys.some(k => !selectedVariants[k])) {
      toast.error('Veuillez sélectionner toutes les options'); return
    }
    try {
      await addItem(product.id, selectedVariant?.id, quantity, {
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          stock: product.stock,
          brand: product.brand ? { name: product.brand.name, slug: product.brand.slug } : null,
          images: (product.images ?? []).map((img) => ({
            url: img.url,
            isPrimary: img.isPrimary,
            position: img.position,
          })),
        },
        variant: selectedVariant
          ? {
            id: selectedVariant.id,
            name: selectedVariant.name,
            value: selectedVariant.value,
            price: selectedVariant.price ?? null,
            stock: selectedVariant.stock,
          }
          : null,
      })
      toast.success(`${product.name} ajouté au panier`)
    } catch (err: any) {
      toast.error(err?.message ?? 'Impossible d’ajouter au panier')
    }
  }

  const toggleWishlist = async () => {
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      })
      const data = await res.json().catch(() => null)
      if (res.status === 401) {
        router.push(`/auth/connexion?callbackUrl=${encodeURIComponent(pathname)}`)
        return
      }
      if (!res.ok) throw new Error(data?.error || 'Erreur favoris')
      const added = Boolean(data?.added)
      setWishlist(added)
      toast.success(added ? 'Ajouté aux favoris' : 'Retiré des favoris')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur favoris')
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {product.brand && (
          <Link href={`/shop/products?brand=${product.brand.slug}`} className="text-[10px] tracking-[0.25em] uppercase text-[#0f8f85] hover:text-[#0d1b3e]">{product.brand.name}</Link>
        )}
        <span className="text-[#c7d2e3]">·</span>
        <Link href={`/shop/products?category=${product.category.slug}`} className="text-[10px] tracking-[0.25em] uppercase text-[#7b849b] hover:text-[#0d1b3e]">{product.category.name}</Link>
      </div>
      <h1 className="text-[1.75rem] font-display leading-tight text-[#0d1b3e] sm:text-3xl md:text-4xl">{product.name}</h1>
      <div className="flex flex-wrap items-end gap-2.5 sm:gap-4">
        <span className="text-[1.7rem] font-display text-[#0d1b3e] sm:text-3xl">{formatPrice(effectivePrice)}</span>
        {product.comparePrice && product.comparePrice > product.price && (
          <><span className="text-base text-[#7b849b] line-through sm:text-lg">{formatPrice(product.comparePrice)}</span>
            <span className="rounded-full bg-[#fff1ef] px-2 py-1 text-[11px] font-bold text-[#ff3f2b]">-{discount}%</span></>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className={cn('w-1.5 h-1.5 rounded-full', effectiveStock > 5 ? 'bg-green-400' : effectiveStock > 0 ? 'bg-orange-400' : 'bg-red-400')} />
        <span className={cn('text-xs', effectiveStock > 5 ? 'text-green-600' : effectiveStock > 0 ? 'text-orange-500' : 'text-red-500')}>
          {effectiveStock === 0 ? 'Épuisé' : effectiveStock <= 5 ? `Plus que ${effectiveStock} en stock` : 'En stock'}
        </span>
      </div>
      {Object.entries(variantGroups).map(([groupName, variants]) => (
        <div key={groupName}>
          <p className="mb-3 text-xs uppercase tracking-[0.18em] text-[#6a768f]">
            {groupName}{selectedVariants[groupName] && <span className="ml-2 text-[#0f8f85]">: {selectedVariants[groupName]}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map(v => (
              <button key={v.id} onClick={() => setSelectedVariants(p => ({ ...p, [groupName]: v.value }))} disabled={v.stock === 0}
                className={cn('rounded-md px-3 py-2 text-[11px] transition-all sm:px-4 sm:text-xs',
                  selectedVariants[groupName] === v.value ? 'bg-[#effdfc] text-[#0f8f85] ring-2 ring-[#0f8f85]'
                    : v.stock === 0 ? 'bg-slate-50 text-[#94a3b8] opacity-50 cursor-not-allowed line-through'
                      : 'bg-[#fcfdff] text-[#45556f] hover:bg-[#f5f7fb]')}>
                {v.value}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-11 items-center justify-center rounded-md bg-[#fcfdff] sm:h-12 sm:justify-start">
          <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="flex h-full w-12 items-center justify-center text-[#7582a5] transition-colors hover:text-[#0d1b3e]">-</button>
          <span className="w-12 text-center text-sm font-medium text-[#0d1b3e]">{quantity}</span>
          <button onClick={() => setQuantity(q => Math.min(effectiveStock, q + 1))} className="flex h-full w-12 items-center justify-center text-[#7582a5] transition-colors hover:text-[#0d1b3e]">+</button>
        </div>
        <div className="flex flex-1 gap-3">
          {isVipLocked ? (
            <div className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#fff8eb] px-3 text-[10px] font-medium uppercase tracking-widest text-[#b08030] sm:h-12">
              <Shield size={14} className="text-[#c6902f]" />
              <span>Niveau VIP {minVipLevel} Requis</span>
            </div>
          ) : (
            <button onClick={handleAddToCart} disabled={isOutOfStock || isLoading}
              className={cn('flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden whitespace-nowrap px-4 text-[10px] font-medium uppercase tracking-wider transition-all sm:h-12 sm:px-6 sm:text-xs sm:tracking-[0.2em]',
                isOutOfStock ? 'cursor-not-allowed rounded-md bg-[#f8fafc] text-[#94a3b8]' : 'btn-gold rounded-md')}>
              {isLoading ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <ShoppingCart size={14} className="flex-shrink-0" />}
              <span className="truncate">{isOutOfStock ? 'Épuisé' : 'Ajouter au panier'}</span>
            </button>
          )}
          <button onClick={toggleWishlist}
            className={cn('flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md transition-all sm:h-12 sm:w-12',
              wishlist ? 'bg-[#effdfc] text-[#0f8f85]' : 'bg-[#fcfdff] text-[#7582a5] hover:bg-[#f5f7fb]')}>
            <Heart size={16} className={wishlist ? 'fill-[#0f8f85]' : ''} />
          </button>
        </div>
      </div>
      <div className="mt-5 pt-3 sm:mt-6 sm:pt-4">
        <p className="text-[14px] leading-6 text-[#5f6d88] sm:leading-relaxed">{product.description}</p>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2.5 pt-3 sm:mt-6 sm:gap-3 sm:pt-4">
        {[[Shield, 'Authenticité garantie'], [Truck, 'Livraison à Douala'], [RefreshCw, 'Retour 7 jours']].map(([Icon, label]: any) => (
          <div key={label} className="flex flex-col items-center gap-1.5 rounded-lg bg-[#fcfdff] p-2.5 text-center sm:gap-2 sm:p-3">
            <Icon size={16} className="text-[#0f8f85]" /><span className="text-[9px] leading-tight text-[#6a768f] sm:text-[10px]">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
