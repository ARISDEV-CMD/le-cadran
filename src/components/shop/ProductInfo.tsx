'use client'

import { useEffect, useMemo, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import HeartMotionIcon from '@/components/lottie/HeartMotionIcon'
import { Shield, Truck, RefreshCw, PlusCircle } from 'lucide-react'

import EcommerceCartHoverLottieIcon from '@/components/lottie/EcommerceCartHoverLottieIcon'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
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
  const { addItem, addItems, isLoading } = useCart()
  
  const hasVariants = product.variants.length > 0
  const defaultVariant = product.variants?.[0] || null

  // NEW STATES
  // Initialiser la première variante à 1 par défaut
  const [variantQuantities, setVariantQuantities] = useState<Record<string, number>>(() => {
    if (hasVariants && defaultVariant) {
      return { [defaultVariant.id]: 1 }
    }
    return {}
  })
  
  const [baseQuantity, setBaseQuantity] = useState(1) // For products without variants
  const [isAddingInBulk, setIsAddingInBulk] = useState(false)
  
  // UX STATE: Hide the Alibaba wholesale UI until the user clicks to pick options
  const [showVariants, setShowVariants] = useState(false)
  
  const [isExpanded, setIsExpanded] = useState(false)
  const [shouldShowButton, setShouldShowButton] = useState(false)
  const descriptionRef = useRef<HTMLDivElement>(null)
  const cartFeedbackResetRef = useRef<number | null>(null)
  const wishlistFeedbackResetRef = useRef<number | null>(null)
  const { itemIds, toggleProduct } = useWishlist()
  const [showCartFeedback, setShowCartFeedback] = useState(false)
  const [cartFeedbackKey, setCartFeedbackKey] = useState(0)
  const [isCartHovered, setIsCartHovered] = useState(false)
  const [showWishlistFeedback, setShowWishlistFeedback] = useState(false)
  const [wishlistFeedbackKey, setWishlistFeedbackKey] = useState(0)
  const [isWishlistHovered, setIsWishlistHovered] = useState(false)
  
  const hasAnyVariantInStock = product.variants.some((variant) => variant.stock > 0)

  const descriptionBlocks = useMemo(
    () => parseProductDescriptionBlocks(product.description),
    [product.description]
  )

  const discount = discountPercent(product.price, product.comparePrice ?? 0)
  const isOutOfStock = hasVariants && showVariants ? !hasAnyVariantInStock : (hasVariants && !showVariants ? defaultVariant?.stock === 0 : product.stock === 0)
  const wishlist = itemIds.has(product.id)
  
  const totalVariantsSelected = Object.values(variantQuantities).reduce((acc, qty) => acc + qty, 0)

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

  useEffect(() => {
    return () => {
      if (cartFeedbackResetRef.current) {
        window.clearTimeout(cartFeedbackResetRef.current)
      }

      if (wishlistFeedbackResetRef.current) {
        window.clearTimeout(wishlistFeedbackResetRef.current)
      }
    }
  }, [])

  const triggerCartFeedback = () => {
    setShowCartFeedback(true)
    setCartFeedbackKey((current) => current + 1)

    if (cartFeedbackResetRef.current) {
      window.clearTimeout(cartFeedbackResetRef.current)
    }

    cartFeedbackResetRef.current = window.setTimeout(() => {
      setShowCartFeedback(false)
    }, 1150)
  }

  const triggerWishlistFeedback = () => {
    setShowWishlistFeedback(true)
    setWishlistFeedbackKey((current) => current + 1)

    if (wishlistFeedbackResetRef.current) {
      window.clearTimeout(wishlistFeedbackResetRef.current)
    }

    wishlistFeedbackResetRef.current = window.setTimeout(() => {
      setShowWishlistFeedback(false)
    }, 1150)
  }

  // Logique métier : empêcher de descendre à 0 le total, et gérer dynamiquement les boutons + / -
  const decrementVariant = (variantId: string) => {
    setVariantQuantities((prev) => {
      const currentVal = prev[variantId] || 0
      if (currentVal <= 0) return prev
      
      const total = Object.values(prev).reduce((acc, val) => acc + val, 0)
      if (total <= 1) return prev // Ne jamais tomber à 0 total
      
      return { ...prev, [variantId]: currentVal - 1 }
    })
  }

  const incrementVariant = (variantId: string, maxStock: number) => {
    setVariantQuantities((prev) => {
      const currentVal = prev[variantId] || 0
      if (currentVal >= maxStock) return prev
      return { ...prev, [variantId]: currentVal + 1 }
    })
  }

  const decrementBase = () => setBaseQuantity((c) => Math.max(1, c - 1))
  const incrementBase = () => setBaseQuantity((c) => Math.min(product.stock, c + 1))

  const handleAddToCart = async () => {
    if (isOutOfStock) return

    setIsAddingInBulk(true)
    try {
      if (hasVariants) {
        // Bulk "Alibaba" logic AND Default single-variant logic are unified here!
        const selectedVariantIds = Object.keys(variantQuantities).filter(id => variantQuantities[id] > 0)
        
        if (selectedVariantIds.length === 0) {
          toast.error('Veuillez sélectionner au moins une option')
          return
        }

        const itemsToAdd = selectedVariantIds.map(vId => {
          const variant = product.variants.find(v => v.id === vId)
          return {
            productId: product.id,
            variantId: vId,
            quantity: variantQuantities[vId],
            optimistic: {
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
              variant: variant ? {
                id: variant.id,
                name: variant.name,
                value: variant.value,
                price: variant.price ?? null,
                stock: variant.stock,
              } : null
            }
          }
        })

        await addItems(itemsToAdd)
        
        const addedVariantNames = selectedVariantIds.map(id => product.variants.find(v => v.id === id)?.value || product.variants.find(v => v.id === id)?.name)
        if (selectedVariantIds.length === 1) {
           toast.success(`${addedVariantNames[0]} ajouté au panier`)
        } else {
           toast.success(`${totalVariantsSelected} article(s) ajouté(s) au panier`)
        }
        triggerCartFeedback()
        
        // Reset quantities to default state
        if (defaultVariant) {
          setVariantQuantities({ [defaultVariant.id]: 1 })
        } else {
          setVariantQuantities({})
        }
        setShowVariants(false) // Hide logic after adding to cart
      } else {
        // No variation logic
        await addItem(product.id, null, baseQuantity, {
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
          variant: null,
        })
        toast.success(`${product.name} ajouté au panier`)
        triggerCartFeedback()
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
      triggerWishlistFeedback()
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
      
  const isOnlyDefaultSelected = hasVariants && totalVariantsSelected === (variantQuantities[defaultVariant?.id ?? ''] || 0)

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
            Ajouter différentes options
          </button>
        </div>
      )}

      {/* Logique Alibaba détaillée */}
      {hasVariants && (
        <div
          className={cn(
            'grid overflow-hidden transition-[grid-template-rows,opacity,margin] duration-300 ease-out',
            showVariants ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          )}
          aria-hidden={!showVariants}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className={cn(
                'relative space-y-3 rounded-xl bg-[#fff] p-4 shadow-sm transition-[transform,opacity] duration-300 ease-out sm:p-5',
                showVariants ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
              )}
            >
          <button 
            onClick={() => setShowVariants(false)} 
            className="absolute top-1 right-4 text-[10px] text-[#94a3b8] hover:text-[#0f8f85] font-bold uppercase tracking-widest"
            tabIndex={showVariants ? 0 : -1}
          >
            Masquer
          </button>
          
          <div className="flex items-center justify-between pb-1 mt-2 sm:mt-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#0d1b3e]">
              Variantes du produit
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
                    'flex items-center justify-between rounded-xl p-3 transition-all duration-200',
                    // isSelected
                    //   ? 'border-[#0f8f85] bg-[#effdfc] shadow-sm'
                    //   : variant.stock === 0
                    //     ? 'border-[#f1f5f9] bg-[#f8fafc] opacity-50 grayscale'
                    //     : 'border-[#f1f5f9] bg-white hover:border-[#cbd5e1]'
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
                        onClick={() => decrementVariant(variant.id)}
                        className={cn("flex h-full w-8 items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] transition-colors", qty <= 0 ? "opacity-50 cursor-not-allowed" : "")}
                        disabled={qty <= 0}
                        tabIndex={showVariants ? 0 : -1}
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-[12px] font-bold text-[#0d1b3e] bg-[#f8fafc] h-full flex items-center justify-center border-x border-[#e2e8f0]">
                        {qty}
                      </span>
                      <button
                        onClick={() => incrementVariant(variant.id, variant.stock)}
                        className={cn("flex h-full w-8 items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] transition-colors", qty >= variant.stock ? "opacity-50 cursor-not-allowed" : "")}
                        disabled={qty >= variant.stock}
                        tabIndex={showVariants ? 0 : -1}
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
          {(!hasVariants || (!showVariants && isOnlyDefaultSelected)) && (
            <div className={cn('flex h-11 items-center justify-center rounded-md bg-[#fcfdff] sm:h-12 sm:justify-start border border-[#e2e8f0]')}>
              <button
                onClick={() => hasVariants && defaultVariant ? decrementVariant(defaultVariant.id) : decrementBase()}
                className="flex h-full w-12 items-center justify-center text-[#7582a5] hover:text-[#0d1b3e]"
              >
                -
              </button>
              <span className="w-12 text-center text-sm font-bold text-[#0d1b3e] bg-[#f8fafc] h-full flex items-center justify-center border-x border-[#e2e8f0]">
                {hasVariants && defaultVariant ? (variantQuantities[defaultVariant.id] || 0) : baseQuantity}
              </span>
              <button
                onClick={() => hasVariants && defaultVariant ? incrementVariant(defaultVariant.id, defaultVariant.stock) : incrementBase()}
                disabled={hasVariants && defaultVariant ? (variantQuantities[defaultVariant.id] || 0) >= defaultVariant.stock : baseQuantity >= product.stock}
                className="flex h-full w-12 items-center justify-center text-[#7582a5] hover:text-[#0d1b3e] disabled:opacity-50"
              >
                +
              </button>
            </div>
          )}
          
          {hasVariants && !showVariants && !isOnlyDefaultSelected && (
            <div className="flex items-center justify-center px-4 rounded-md bg-[#fcfdff] sm:justify-start border border-[#e2e8f0] h-11 sm:h-12 min-w-[120px]">
               <span className="text-xs font-bold text-[#0d1b3e]">{totalVariantsSelected} articles</span>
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
                onMouseEnter={() => setIsCartHovered(true)}
                onMouseLeave={() => setIsCartHovered(false)}
                onFocus={() => setIsCartHovered(true)}
                onBlur={() => setIsCartHovered(false)}
                disabled={isOutOfStock || isLoading || isAddingInBulk || (hasVariants && totalVariantsSelected === 0)}
                className={cn(
                  'relative flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden whitespace-nowrap border-[1.5px] px-4 text-[10px] font-medium uppercase tracking-wider transition-all sm:h-12 sm:px-6 sm:text-xs sm:tracking-[0.2em]',
                  isOutOfStock || (hasVariants && totalVariantsSelected === 0)
                    ? 'cursor-not-allowed rounded-md border-[#e2e8f0] bg-[#f8fafc] text-[#94a3b8]' 
                    : 'btn-gold rounded-md border-[#314675] hover:border-[#496286]'
                )}
              >
                {isLoading || isAddingInBulk ? (
                  <Loading01MotionIcon active className="relative z-10 h-4 w-4 text-white" size={16} />
                ) : (
                  <EcommerceCartHoverLottieIcon
                    className="relative z-10 h-4 w-4 flex-shrink-0"
                    active={showCartFeedback || isCartHovered}
                    playToken={cartFeedbackKey}
                    tone="light"
                  />
                )}
                <span className="relative z-10 truncate">
                  {isOutOfStock ? 'Épuisé' : hasVariants && totalVariantsSelected === 0 ? 'Sélectionner des options' : showCartFeedback ? 'Ajoute au panier' : 'Ajouter au panier'}
                </span>
              </button>
            )}

            <button
              onClick={toggleWishlist}
              onMouseEnter={() => setIsWishlistHovered(true)}
              onMouseLeave={() => setIsWishlistHovered(false)}
              onFocus={() => setIsWishlistHovered(true)}
              onBlur={() => setIsWishlistHovered(false)}
              className={cn(
                'relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-md transition-all sm:h-12 sm:w-12',
                wishlist ? 'bg-[#effdfc] text-[#0f8f85]' : 'bg-[#fcfdff] text-[#7582a5] hover:bg-[#f5f7fb] border border-[#e2e8f0]'
              )}
            >
              <HeartMotionIcon
                className="relative z-10 h-4 w-4"
                size={16}
                filled={wishlist}
                active={showWishlistFeedback || isWishlistHovered}
                playToken={wishlistFeedbackKey}
              />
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
                <ul key={`product-description-list-${index}`} className="mt-3 space-y-2.5">
                  {block.items.map((item, itemIndex) => (
                    <li
                      key={`product-description-item-${index}-${itemIndex}`}
                      className="flex items-start gap-3 rounded-xl bg-white/70 px-3 py-2"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d9e2ef] bg-[#f7fafc]"
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#24d5d1] via-[#0f8f85] to-[#c9a84c]" />
                      </span>
                      <span className="flex-1 leading-7 text-[#526179]">{item}</span>
                    </li>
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
