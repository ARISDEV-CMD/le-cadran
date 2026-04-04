'use client'

import { useEffect, useMemo, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { ShoppingCart, Heart, Shield, Truck, RefreshCw, PlusCircle } from 'lucide-react'

import { Product } from '@/types'
import { formatPrice, discountPercent, cn } from '@/lib/utils'
import { useCart } from '@/hooks/useCart'
import { useWishlist } from '@/hooks/useWishlist'
import { parseProductDescriptionBlocks } from '@/lib/product-format'
import StarRating, { getMockRating } from './StarRating'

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
  
  // NEW STATES
  const [variantQuantities, setVariantQuantities] = useState<Record<string, number>>({})
  const [baseQuantity, setBaseQuantity] = useState(1) // For products without variants OR default choice
  const [isAddingInBulk, setIsAddingInBulk] = useState(false)
  
  // UX STATE: Hide the Alibaba wholesale UI until the user clicks to pick options
  const [showVariants, setShowVariants] = useState(false)
  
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
  const hasVariants = product.variants.length > 0
  const hasAnyVariantInStock = product.variants.some((variant) => variant.stock > 0)
  const defaultVariant = product.variants?.[0] || null

  const descriptionBlocks = useMemo(
    () => parseProductDescriptionBlocks(product.description),
    [product.description]
  )

  const discount = discountPercent(product.price, product.comparePrice ?? 0)
  const isOutOfStock = hasVariants && showVariants ? !hasAnyVariantInStock : (hasVariants && !showVariants ? defaultVariant?.stock === 0 : product.stock === 0)
  const wishlist = itemIds.has(product.id)
  
  const totalVariantsSelected = Object.values(variantQuantities).reduce((acc, qty) => acc + qty, 0)
  const totalVariantsPrice = product.variants.reduce((acc, v) => acc + ((variantQuantities[v.id] || 0) * (v.price ?? product.price)), 0)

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
    if (descriptionRef.current) {
      const hasOverflow = descriptionRef.current.scrollHeight > 168
      setShouldShowButton(hasOverflow)
    }
  }, [product.description])

  const handleAddToCart = async () => {
    if (isOutOfStock) return

    setIsAddingInBulk(true)
    try {
      if (hasVariants && showVariants) {
        // Bulk "Alibaba" logic
        const selectedVariantIds = Object.keys(variantQuantities).filter(id => variantQuantities[id] > 0)
        
        if (selectedVariantIds.length === 0) {
          toast.error('Veuillez sélectionner au moins une option')
          return
        }

        for (const vId of selectedVariantIds) {
          const qty = variantQuantities[vId]
          const variant = product.variants.find(v => v.id === vId)
          if (variant) {
            await addItem(product.id, variant.id, qty, {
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
              variant: {
                id: variant.id,
                name: variant.name,
                value: variant.value,
                price: variant.price ?? null,
                stock: variant.stock,
              }
            })
          }
        }
        
        toast.success(`${totalVariantsSelected} article(s) ajouté(s) au panier`)
        setVariantQuantities({})
        setShowVariants(false) // Hide logic after adding to cart to restore clean view
      } else {
        // Standard "single variation" or "no variation" logic
        const targetVariant = hasVariants ? defaultVariant : null
        
        await addItem(product.id, targetVariant?.id || null, baseQuantity, {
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
          variant: targetVariant ? {
            id: targetVariant.id,
            name: targetVariant.name,
            value: targetVariant.value,
            price: targetVariant.price ?? null,
            stock: targetVariant.stock,
          } : null,
        })
        
        // Show success exactly defining what was added (especially if default variant was picked)
        if (hasVariants && targetVariant) {
          toast.success(`${targetVariant.value || targetVariant.name} ajouté au panier`)
        } else {
          toast.success(`${product.name} ajouté au panier`)
        }
        setBaseQuantity(1)
      }
    } catch (err: any) {
      toast.error(err?.message ?? 'Impossible d’ajouter au panier')
    } finally {
      setIsAddingInBulk(false)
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

  const stockBadge = hasVariants 
    ? {
        dot: hasAnyVariantInStock ? 'bg-[#24bcb8]' : 'bg-red-400',
        text: hasAnyVariantInStock ? 'En stock' : 'Toutes les options sont épuisées',
        textClass: hasAnyVariantInStock ? 'text-[#0f8f85]' : 'text-red-500',
      }
    : {
        dot: product.stock > 5 ? 'bg-green-400' : product.stock > 0 ? 'bg-orange-400' : 'bg-red-400',
        text: product.stock === 0 ? 'Épuisé' : product.stock <= 5 ? `Plus que ${product.stock} en stock` : 'En stock',
        textClass: product.stock > 5 ? 'text-green-600' : product.stock > 0 ? 'text-orange-500' : 'text-red-500',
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

        {product.tags && product.tags.length > 0 && (
          <>
            <span className="text-[#c7d2e3]">·</span>
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((t) => (
                <span 
                  key={t.id} 
                  className="rounded-full bg-[#f0f9ff] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0369a1] border border-[#e0f2fe]"
                >
                  {t.tag}
                </span>
              ))}
            </div>
          </>
        )}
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
        {hasVariants && showVariants && product.variants.some(v => v.price != null && v.price !== product.price) ? (
           <div className="flex flex-col">
             <span className="text-[12px] font-medium text-[#7b849b] uppercase tracking-wider pb-1">Prix de base</span>
             <span className="text-[1.7rem] font-display text-[#0d1b3e] sm:text-3xl">{formatPrice(product.price)}</span>
           </div>
        ) : (
          <span className="text-[1.7rem] font-display text-[#0d1b3e] sm:text-3xl">{formatPrice(hasVariants && !showVariants && defaultVariant?.price ? defaultVariant.price : product.price)}</span>
        )}
        
        {product.comparePrice && product.comparePrice > product.price && (
          <div className="flex items-center gap-2 pb-1.5">
            <span className="text-base text-[#7b849b] line-through sm:text-lg">{formatPrice(product.comparePrice)}</span>
            <span className="rounded-full bg-[#fff1ef] px-2 py-1 text-[11px] font-bold text-[#ff3f2b]">-{discount}%</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className={cn('h-1.5 w-1.5 rounded-full', stockBadge.dot)} />
        <span className={cn('text-xs font-medium', stockBadge.textClass)}>{stockBadge.text}</span>
      </div>

      {/* Bouton subtil pour révéler la logique Alibaba si la variante est cachée */}
      {hasVariants && !showVariants && (
        <div className="flex justify-start">
          <button
            onClick={() => setShowVariants(true)}
            className="flex items-center gap-1.5 text-[11px] font-bold text-[#637089] border border-[#e2e8f0] px-3.5 py-2.5 rounded-lg hover:bg-[#f8fafc] hover:border-[#cbd5e1] transition-all bg-white"
          >
            <PlusCircle size={15} className="text-[#0f8f85]"/>
            Ajouter différentes options ou couleurs
          </button>
        </div>
      )}

      {/* Logique Alibaba détaillée */}
      {hasVariants && showVariants && (
        <div className="space-y-3 rounded-xl bg-[#fff] p-4 sm:p-5 relative animate-fade-in shadow-sm">
          <button 
            onClick={() => setShowVariants(false)} 
            className="absolute top-1 right-4 text-[10px] text-[#94a3b8] hover:text-[#0f8f85] font-bold uppercase tracking-widest"
          >
            Masquer
          </button>
          
          <div className="flex items-center justify-between pb-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#0d1b3e]">
              Options & Quantités
            </p>
            {totalVariantsSelected > 0 && (
              <span className="text-[10px] font-bold text-[#0f8f85] bg-[#effdfc] px-2.5 py-1 rounded-full border border-[#0f8f85]/20">
                {totalVariantsSelected} Sélectionné(s)
              </span>
            )}
          </div>
          
          <div className="flex flex-col gap-2 mt-2">
            {product.variants.map((variant) => {
              const qty = variantQuantities[variant.id] || 0
              const isSelected = qty > 0

              return (
                <div
                  key={variant.id}
                  className={cn(
                    'flex items-center justify-between rounded-xl border-2 p-3 transition-all duration-200',
                    isSelected
                      ? 'border-[#0f8f85] bg-[#effdfc] shadow-sm'
                      : variant.stock === 0
                        ? 'border-[#f1f5f9] bg-[#f8fafc] opacity-50 grayscale'
                        : 'border-[#f1f5f9] bg-white hover:border-[#cbd5e1]'
                  )}
                >
                  <div className="flex flex-col">
                    <span className={cn("text-xs font-bold sm:text-[13px]", isSelected ? "text-[#0f8f85]" : "text-[#45556f]")}>
                      {variant.value || variant.name}
                    </span>
                    {variant.price != null && variant.price !== product.price && (
                      <span className="mt-0.5 text-[10px] font-medium text-[#7b849b]">{formatPrice(variant.price)}</span>
                    )}
                    {variant.stock <= 5 && variant.stock > 0 && (
                      <span className="mt-1 text-[9px] font-bold text-orange-500 uppercase">Stock bas ({variant.stock})</span>
                    )}
                  </div>

                  {variant.stock > 0 ? (
                    <div className="flex items-center h-8 bg-white rounded-md border border-[#e2e8f0] shadow-sm overflow-hidden">
                      <button
                        onClick={() => setVariantQuantities(prev => ({ ...prev, [variant.id]: Math.max(0, (prev[variant.id] || 0) - 1) }))}
                        className="flex h-full w-8 items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] transition-colors"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-[12px] font-bold text-[#0d1b3e] bg-[#f8fafc] h-full flex items-center justify-center border-x border-[#e2e8f0]">
                        {qty}
                      </span>
                      <button
                        onClick={() => setVariantQuantities(prev => ({ ...prev, [variant.id]: Math.min(variant.stock, (prev[variant.id] || 0) + 1) }))}
                        className="flex h-full w-8 items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] transition-colors"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <div className="px-2.5 py-1 bg-[#f1f5f9] text-[#94a3b8] text-[10px] rounded-md font-bold uppercase tracking-wider">
                      Épuisé
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {/* {hasVariants && showVariants && totalVariantsSelected > 0 && (
          <div className="flex items-center justify-between rounded-[14px] bg-[#0d1b3e] p-4 text-white shadow-lg animate-fade-in">
            <span className="text-[12px] font-medium opacity-90 uppercase tracking-[0.1em]">Total Sélection</span>
            <span className="text-xl font-display">{formatPrice(totalVariantsPrice)}</span>
          </div>
        )} */}

        <div className="flex flex-col gap-3 sm:flex-row mt-1">
          {(!hasVariants || !showVariants) && (
            <div className={cn('flex h-11 items-center justify-center rounded-md bg-[#fcfdff] sm:h-12 sm:justify-start border border-[#e2e8f0]')}>
              <button
                onClick={() => setBaseQuantity((current) => Math.max(1, current - 1))}
                className="flex h-full w-12 items-center justify-center text-[#7582a5] hover:text-[#0d1b3e]"
              >
                -
              </button>
              <span className="w-12 text-center text-sm font-bold text-[#0d1b3e] bg-[#f8fafc] h-full flex items-center justify-center border-x border-[#e2e8f0]">{baseQuantity}</span>
              <button
                onClick={() => setBaseQuantity((current) => Math.min((hasVariants ? defaultVariant?.stock : product.stock) || 1, current + 1))}
                disabled={baseQuantity >= ((hasVariants ? defaultVariant?.stock : product.stock) || 1)}
                className="flex h-full w-12 items-center justify-center text-[#7582a5] hover:text-[#0d1b3e] disabled:opacity-50"
              >
                +
              </button>
            </div>
          )}

          <div className="flex flex-1 gap-3">
            {isVipLocked ? (
              <div className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#fff8eb] px-3 text-[10px] font-medium uppercase tracking-widest text-[#b08030] sm:h-12">
                <Shield size={14} className="text-[#c6902f]" />
                <span>Niveau VIP {minVipLevel} Requis</span>
              </div>
            ) : (
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || isLoading || isAddingInBulk || (hasVariants && showVariants && totalVariantsSelected === 0)}
                className={cn(
                  'flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden whitespace-nowrap px-4 text-[10px] font-medium uppercase tracking-wider transition-all sm:h-12 sm:px-6 sm:text-xs sm:tracking-[0.2em]',
                  isOutOfStock || (hasVariants && showVariants && totalVariantsSelected === 0)
                    ? 'cursor-not-allowed rounded-md bg-[#f8fafc] text-[#94a3b8]' 
                    : 'btn-gold rounded-md'
                )}
              >
                {isLoading || isAddingInBulk ? (
                  <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <ShoppingCart size={14} className="flex-shrink-0" />
                )}
                <span className="truncate">
                  {isOutOfStock ? 'Épuisé' : hasVariants && showVariants && totalVariantsSelected === 0 ? 'Sélectionner des options' : 'Ajouter au panier'}
                </span>
              </button>
            )}

            <button
              onClick={toggleWishlist}
              className={cn(
                'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md transition-all sm:h-12 sm:w-12',
                wishlist ? 'bg-[#effdfc] text-[#0f8f85]' : 'bg-[#fcfdff] text-[#7582a5] hover:bg-[#f5f7fb] border border-[#e2e8f0]'
              )}
            >
              <Heart size={16} className={wishlist ? 'fill-[#0f8f85]' : ''} />
            </button>
          </div>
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
          <div key={label} className="flex flex-col items-center gap-1.5 rounded-lg bg-[#f8fafc] border border-[#f1f5f9] p-2.5 text-center sm:gap-2 sm:p-3">
            <Icon size={16} className="text-[#0f8f85]" />
            <span className="text-[9px] leading-tight text-[#6a768f] sm:text-[10px]">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
