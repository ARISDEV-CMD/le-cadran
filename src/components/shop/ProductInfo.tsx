'use client'

import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { ShoppingCart, Heart, Shield, Truck, RefreshCw } from 'lucide-react'

import { Product } from '@/types'
import { formatPrice, discountPercent, cn } from '@/lib/utils'
import { useCart } from '@/hooks/useCart'
import { useWishlist } from '@/hooks/useWishlist'
import { parseProductDescriptionBlocks } from '@/lib/product-format'
import StarRating, { getMockRating } from './StarRating'
import { useRef } from 'react'

export default function ProductInfo({
  product,
  isVipLocked = false,
  minVipLevel = 'NONE',
}: {
  product: Product
  isVipLocked?: boolean
  minVipLevel?: string
}) {
  const { addItem, isLoading } = useCart()
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants.length === 1 ? product.variants[0].id : null
  )
  const [quantity, setQuantity] = useState(1)
  const [isExpanded, setIsExpanded] = useState(false)
  const [shouldShowButton, setShouldShowButton] = useState(false)
  const descriptionRef = useRef<HTMLDivElement>(null)
  const { itemIds, toggleProduct } = useWishlist()

  const variantNames = useMemo(
    () =>
      Array.from(
        new Set(
          product.variants
            .map((variant) => variant.name.trim())
            .filter(Boolean)
        )
      ),
    [product.variants]
  )
  const selectedVariant = product.variants.find((variant) => variant.id === selectedVariantId) ?? null
  const hasVariants = product.variants.length > 0
  const hasAnyVariantInStock = product.variants.some((variant) => variant.stock > 0)
  const descriptionBlocks = useMemo(
    () => parseProductDescriptionBlocks(product.description),
    [product.description]
  )

  const discount = discountPercent(product.price, product.comparePrice ?? 0)
  const effectivePrice = selectedVariant?.price ?? product.price
  const effectiveStock = selectedVariant?.stock ?? product.stock
  const isOutOfStock = hasVariants ? (selectedVariant ? selectedVariant.stock === 0 : !hasAnyVariantInStock) : product.stock === 0
  const wishlist = itemIds.has(product.id)
  const variantSectionLabel = variantNames.length === 1 ? variantNames[0] : 'Options'
  const maxSelectableQuantity = selectedVariant?.stock ?? (hasVariants ? 1 : product.stock)
  const wishlistProduct = useMemo(() => ({
    id: product.id,
    name: product.name,
    description: product.description,
    slug: product.slug,
    price: product.price,
    comparePrice: product.comparePrice,
    image: product.images?.[0]?.url ?? null,
    brand: product.brand?.name ?? null,
    category: product.category.name,
    stock: product.stock,
    featured: product.isFeatured,
    gender: product.gender,
  }), [product])

  const mockRating = useMemo(() => getMockRating(product.id), [product.id])

  useEffect(() => {
    setQuantity(1)
  }, [selectedVariantId])

  useEffect(() => {
    if (descriptionRef.current) {
      const hasOverflow = descriptionRef.current.scrollHeight > 168
      setShouldShowButton(hasOverflow)
    }
  }, [product.description])

  const getVariantLabel = (variant: Product['variants'][number]) => {
    const value = variant.value.trim()
    const name = variant.name.trim()

    if (variantNames.length <= 1 || !name || name === value) {
      return value || name || 'Option'
    }

    return `${name} : ${value || name}`
  }

  const handleAddToCart = async () => {
    if (hasVariants && !selectedVariant) {
      toast.error('Veuillez choisir une option')
      return
    }

    if (isOutOfStock) return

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
      const added = await toggleProduct(wishlistProduct)
      toast.success(added ? 'Ajouté aux favoris' : 'Retiré des favoris')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur favoris')
    }
  }

  const stockBadge = hasVariants && !selectedVariant
    ? {
        dot: hasAnyVariantInStock ? 'bg-[#24bcb8]' : 'bg-red-400',
        text: hasAnyVariantInStock ? 'Choisissez une option pour voir le stock exact' : 'Toutes les options sont épuisées',
        textClass: hasAnyVariantInStock ? 'text-[#0f8f85]' : 'text-red-500',
      }
    : {
        dot: effectiveStock > 5 ? 'bg-green-400' : effectiveStock > 0 ? 'bg-orange-400' : 'bg-red-400',
        text: effectiveStock === 0 ? 'Épuisé' : effectiveStock <= 5 ? `Plus que ${effectiveStock} en stock` : 'En stock',
        textClass: effectiveStock > 5 ? 'text-green-600' : effectiveStock > 0 ? 'text-orange-500' : 'text-red-500',
      }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {product.brand && (
          <Link href={`/shop/products?brand=${product.brand.slug}`} className="text-[10px] tracking-[0.25em] uppercase text-[#0f8f85] hover:text-[#0d1b3e]">
            {product.brand.name}
          </Link>
        )}
        <span className="text-[#c7d2e3]">·</span>
        <Link href={`/shop/products?category=${product.category.slug}`} className="text-[10px] tracking-[0.25em] uppercase text-[#7b849b] hover:text-[#0d1b3e]">
          {product.category.name}
        </Link>
      </div>

      <h1 className="text-[1.75rem] font-display leading-tight text-[#0d1b3e] sm:text-3xl md:text-4xl">{product.name}</h1>

      <StarRating 
        rating={mockRating.rating} 
        reviewCount={mockRating.count} 
        size={16} 
        showLabel
        className="mt-1"
      />

      <div className="flex flex-wrap items-end gap-2.5 sm:gap-4">
        <span className="text-[1.7rem] font-display text-[#0d1b3e] sm:text-3xl">{formatPrice(effectivePrice)}</span>
        {product.comparePrice && product.comparePrice > product.price && (
          <>
            <span className="text-base text-[#7b849b] line-through sm:text-lg">{formatPrice(product.comparePrice)}</span>
            <span className="rounded-full bg-[#fff1ef] px-2 py-1 text-[11px] font-bold text-[#ff3f2b]">-{discount}%</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className={cn('h-1.5 w-1.5 rounded-full', stockBadge.dot)} />
        <span className={cn('text-xs', stockBadge.textClass)}>{stockBadge.text}</span>
      </div>

      {hasVariants && (
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.18em] text-[#6a768f]">
            {variantSectionLabel}
            {selectedVariant ? <span className="ml-2 text-[#0f8f85]">: {getVariantLabel(selectedVariant)}</span> : null}
          </p>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => {
              const isSelected = selectedVariantId === variant.id
              const variantPriceLabel = variant.price != null ? formatPrice(variant.price) : 'Prix standard'

              return (
                <button
                  key={variant.id}
                  onClick={() => setSelectedVariantId(variant.id)}
                  disabled={variant.stock === 0}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-all sm:px-4',
                    isSelected
                      ? 'border-[#0f8f85] bg-[#effdfc] text-[#0f8f85] ring-2 ring-[#0f8f85]/30'
                      : variant.stock === 0
                        ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-[#94a3b8] opacity-60 line-through'
                        : 'border-[#e3e8f2] bg-[#fcfdff] text-[#45556f] hover:border-[#cad5e5] hover:bg-[#f5f7fb]'
                  )}
                >
                  <span className="block text-[11px] font-semibold sm:text-xs">{getVariantLabel(variant)}</span>
                  <span className="mt-1 block text-[10px] opacity-80">{variantPriceLabel}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className={cn('flex h-11 items-center justify-center rounded-md bg-[#fcfdff] sm:h-12 sm:justify-start', hasVariants && !selectedVariant && 'opacity-60')}>
          <button
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            disabled={hasVariants && !selectedVariant}
            className="flex h-full w-12 items-center justify-center text-[#7582a5] transition-colors hover:text-[#0d1b3e] disabled:cursor-not-allowed"
          >
            -
          </button>
          <span className="w-12 text-center text-sm font-medium text-[#0d1b3e]">{quantity}</span>
          <button
            onClick={() => setQuantity((current) => Math.min(maxSelectableQuantity, current + 1))}
            disabled={(hasVariants && !selectedVariant) || quantity >= maxSelectableQuantity}
            className="flex h-full w-12 items-center justify-center text-[#7582a5] transition-colors hover:text-[#0d1b3e] disabled:cursor-not-allowed disabled:text-[#c0c9d8]"
          >
            +
          </button>
        </div>

        <div className="flex flex-1 gap-3">
          {isVipLocked ? (
            <div className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#fff8eb] px-3 text-[10px] font-medium uppercase tracking-widest text-[#b08030] sm:h-12">
              <Shield size={14} className="text-[#c6902f]" />
              <span>Niveau VIP {minVipLevel} Requis</span>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock || isLoading}
              className={cn(
                'flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden whitespace-nowrap px-4 text-[10px] font-medium uppercase tracking-wider transition-all sm:h-12 sm:px-6 sm:text-xs sm:tracking-[0.2em]',
                isOutOfStock ? 'cursor-not-allowed rounded-md bg-[#f8fafc] text-[#94a3b8]' : 'btn-gold rounded-md'
              )}
            >
              {isLoading ? (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <ShoppingCart size={14} className="flex-shrink-0" />
              )}
              <span className="truncate">
                {isOutOfStock ? 'Épuisé' : hasVariants && !selectedVariant ? 'Choisir et ajouter' : 'Ajouter au panier'}
              </span>
            </button>
          )}

          <button
            onClick={toggleWishlist}
            className={cn(
              'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md transition-all sm:h-12 sm:w-12',
              wishlist ? 'bg-[#effdfc] text-[#0f8f85]' : 'bg-[#fcfdff] text-[#7582a5] hover:bg-[#f5f7fb]'
            )}
          >
            <Heart size={16} className={wishlist ? 'fill-[#0f8f85]' : ''} />
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-[18px] border-[#e5ebf4] bg-[#fcfdff] p-4 sm:mt-6 sm:p-5">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#7b849b]">Description</p>
        <div 
          ref={descriptionRef}
          className={cn(
            "mt-3 text-[14px] leading-7 text-[#5f6d88] sm:leading-relaxed transition-[max-height] duration-500 ease-in-out overflow-hidden relative",
            !isExpanded ? "max-h-[168px]" : "max-h-[2000px]"
          )}
        >
          {descriptionBlocks.length > 0 ? (
            descriptionBlocks.map((block, index) =>
              block.type === 'list' ? (
                <ul key={`product-description-list-${index}`} className="mt-3 list-disc space-y-2 pl-5 marker:text-[#0f8f85]">
                  {block.items.map((item, itemIndex) => (
                    <li key={`product-description-item-${index}-${itemIndex}`}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={`product-description-paragraph-${index}`} className="mt-3 first:mt-0">{block.text}</p>
              )
            )
          ) : (
            <p>Aucune description disponible.</p>
          )}

          {!isExpanded && shouldShowButton && (
            <div className="absolute bottom-0 left-0 h-12 w-full bg-gradient-to-t from-[#fcfdff] to-transparent pointer-events-none" />
          )}
        </div>
        
        {shouldShowButton && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-4 text-[11px] font-bold uppercase tracking-widest text-[#0f8f85] transition-colors hover:text-[#0d1b3e] flex items-center gap-1"
          >
            {isExpanded ? (
              <>Voir moins <span className="text-lg">↑</span></>
            ) : (
              <>Voir plus <span className="text-lg">↓</span></>
            )}
          </button>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2.5 pt-3 sm:mt-6 sm:gap-3 sm:pt-4">
        {[[Shield, 'Authenticité garantie'], [Truck, 'Livraison à Douala'], [RefreshCw, 'Retour 7 jours']].map(([Icon, label]: any) => (
          <div key={label} className="flex flex-col items-center gap-1.5 rounded-lg bg-[#fcfdff] p-2.5 text-center sm:gap-2 sm:p-3">
            <Icon size={16} className="text-[#0f8f85]" />
            <span className="text-[9px] leading-tight text-[#6a768f] sm:text-[10px]">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
