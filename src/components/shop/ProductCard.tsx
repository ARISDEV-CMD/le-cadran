'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Heart, ShoppingCart, Eye, Watch, ImageOff, ShieldCheck } from 'lucide-react'
import { formatPrice, getDiscountPercent } from '@/lib/utils'
import { useCart } from '@/hooks/useCart'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import { useEffect, useState } from 'react'

interface ProductCardProps {
  id: string
  name: string
  slug: string
  description?: string | null
  price: number
  comparePrice?: number | null
  image?: string | null
  brand?: string | null
  category: string
  stock: number
  featured?: boolean
  gender?: string
  flat?: boolean
}

export default function ProductCard({
  id, name, slug, description, price, comparePrice, image, brand, stock, featured, category, flat = false
}: ProductCardProps & { flat?: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const productHref = `/shop/products/${slug}`
  const { addItem } = useCart()
  const [wish, setWish] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  const discount = getDiscountPercent(price, comparePrice ?? 0)
  const isOutOfStock = stock === 0
  const isLowStock = stock > 0 && stock <= 5
  const teaser =
    description?.replace(/\s+/g, ' ').trim() ||
    (brand
      ? `Découvrez cette sélection ${category.toLowerCase()} signée ${brand} et ouvrez la fiche pour la suite.`
      : `Découvrez cette pièce ${category.toLowerCase()} et cliquez pour continuer la lecture.`)

  useEffect(() => {
    setImageLoaded(false)
    setImageError(false)
  }, [image])

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) return
    try {
      await addItem(id, null, 1, {
        product: {
          id,
          name,
          slug,
          price,
          stock,
          images: image ? [{ url: image, isPrimary: true, position: 0 }] : [],
        },
      })
      toast.success('Ajouté au panier')
    } catch (err: any) {
      toast.error(err?.message ?? 'Impossible d\'ajouter au panier')
    }
  }

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await fetch('/api/wishlist', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ productId: id }),
      })
      const data = await res.json().catch(() => null)
      if (res.status === 401) {
        router.push(`/auth/connexion?callbackUrl=${encodeURIComponent(pathname)}`)
        return
      }
      if (!res.ok) throw new Error(data?.error || 'Erreur favoris')
      const added = Boolean(data?.added)
      setWish(added)
      toast.success(added ? 'Ajouté aux favoris' : 'Retiré des favoris')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur favoris')
    }
  }

  return (
    <div className={cn(
      'bg-white relative flex flex-col overflow-hidden transition-all cursor-pointer group',
      flat
        ? 'bg-white border-0 shadow-none'
        : 'rounded-lg bg-white border border-border-cadran shadow-sm hover:shadow-md hover:-translate-y-1',
      featured && !flat && 'ring-1 ring-gold-cadran/20'
    )} style={{ fontFamily: 'var(--font-dm)' }}>
      <Link
        href={productHref}
        aria-label={`Voir ${name}`}
        className={cn(
          'absolute inset-0 z-20',
          !flat && 'rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24bcb8] focus-visible:ring-offset-2'
        )}
      />

      {/* Image */}
      <div className="relative m-1 mb-0 block aspect-[4/3] overflow-hidden rounded-[8px] border border-[#eef2f7] bg-white sm:m-1.5 sm:rounded-[10px] sm:aspect-square">
        {image && !imageError ? (
          <>
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 z-10 pointer-events-none bg-white flex items-center justify-center transition-opacity duration-500',
                imageLoaded ? 'opacity-0' : 'opacity-100'
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-border-cadran/30 to-transparent bg-[length:200%_100%] animate-shimmer" />
              <Watch className="text-gold-cadran/20 animate-pulse" size={48} />
            </div>
            <Image
              src={image}
              alt={name}
              fill
              className={cn(
                'object-contain transition-opacity duration-500',
                !imageLoaded && 'opacity-0'
              )}
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
              onLoadingComplete={() => setImageLoaded(true)}
              onError={() => {
                setImageError(true)
                setImageLoaded(true)
              }}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-white">
            <ImageOff size={40} className="text-grey/40" />
            <span className="text-[10px] tracking-widest uppercase text-grey/50">Image indisponible</span>
          </div>
        )}
        {/* Hover overlay - centered on image */}
        <div className={cn(
          'absolute inset-0 z-30 flex items-center justify-center gap-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          flat ? 'bg-transparent' : 'bg-midnight/45'
        )}>
          <Link
            href={productHref}
            aria-label={`Voir ${name}`}
            className="relative z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-midnight shadow-sm transition-colors hover:text-gold-cadran"
          >
            <Eye size={16} />
          </Link>
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full bg-white/92 transition-colors shadow-sm',
              isOutOfStock
                ? 'cursor-not-allowed text-grey'
                : 'text-midnight hover:text-gold-cadran'
            )}
          >
            <ShoppingCart size={16} />
          </button>
          <button
            onClick={toggleWishlist}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full bg-white/92 transition-colors shadow-sm',
              wish ? 'text-ruby' : 'text-midnight hover:text-ruby'
            )}
            aria-label={wish ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            title={wish ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          >
            <Heart size={16} className={wish ? 'fill-ruby' : ''} />
          </button>
        </div>
      </div>

      {/* Favorite button (always visible) */}
      <button
        onClick={toggleWishlist}
        className={cn(
          'absolute top-2.5 right-2.5 z-40 w-[30px] h-[30px] rounded-full bg-white flex items-center justify-center text-sm transition-all shadow-sm',
          wish ? 'text-ruby bg-red-50' : 'hover:text-ruby hover:bg-red-50'
        )}
      >
        <Heart size={14} className={wish ? 'fill-ruby' : ''} />
      </button>

      {/* Badges */}
      <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-40">
        {discount > 0 && (
          <span className="bg-ruby text-white text-[10px] font-extrabold px-1.5 py-[3px] rounded">-{discount}%</span>
        )}
        {featured && (
          <span className="bg-emerald text-white text-[10px] font-extrabold px-1.5 py-[3px] rounded">Nouveau</span>
        )}
        {isOutOfStock && (
          <span className="bg-grey text-white text-[10px] font-extrabold px-1.5 py-[3px] rounded">Épuisé</span>
        )}
        {isLowStock && !isOutOfStock && (
          <span className="bg-amber text-midnight text-[10px] font-extrabold px-1.5 py-[3px] rounded">
            Dernières pièces
          </span>
        )}
      </div>

      {/* Info */}
      <div className={cn("flex flex-1 flex-col p-2 sm:p-2.5", flat ? "pt-1" : "")}>
        {flat && (
          <div className="mb-1 flex items-center gap-1">
            <span className="bg-[#f2f3f7] text-[#666] text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Marché</span>
          </div>
        )}

        {brand && !flat && (
          <p className="mb-1 text-[10px] font-bold tracking-[1.5px] uppercase text-gold-cadran">
            {brand}
          </p>
        )}

        <h3 className={cn(
          "mb-1.5 line-clamp-2 leading-snug transition-colors hover:text-gold-cadran",
          flat ? "text-[13px] font-medium text-[#333] sm:text-sm" : "text-sm font-bold text-midnight"
        )}>
          {name}
        </h3>

        {flat ? (
          <p className="mb-1 min-h-[1rem] overflow-hidden break-words text-[10px] leading-[1.3] text-[#55627a] line-clamp-1 sm:mb-1.5 sm:min-h-[2.6rem] sm:text-[10.5px] sm:line-clamp-2">
            {teaser}
          </p>
        ) : (
          <p className="line-clamp-2 break-words text-[11.5px] leading-[1.35rem] text-[#55627a]">
            {teaser}
          </p>
        )}

        <div className="mt-auto pt-1 flex flex-col">
          <div className="flex items-baseline gap-2">
            <p className={cn("text-midnight", flat ? "text-[1rem] font-black sm:text-xl" : "font-playfair text-lg font-extrabold")}>
              {formatPrice(price)}
            </p>
            {comparePrice && comparePrice > price && (
              <p className="text-[10px] text-[#74819a] line-through sm:text-xs">{formatPrice(comparePrice)}</p>
            )}
          </div>

          {flat ? (
            <div className="mt-1.5 hidden flex-col gap-1 text-[11px] text-[#55627a] sm:flex">
              <p className="font-medium text-[12px]">MOQ: 1 pièce <span className="ml-1 text-[#7e889d] font-normal">{Math.floor(Math.random() * 450) + 50} vendus</span></p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="flex items-center gap-0.5 text-[#00a650] font-bold">
                  <ShieldCheck size={12} fill="#00a650" className="text-white" />
                  Verified
                </span>
                <span className="text-[#7e889d]">· {Math.floor(Math.random() * 8) + 1} an · CN</span>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-2.5">
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  title={isOutOfStock ? 'Épuisé' : 'Ajouter au panier'}
                  className={cn(
                    'w-full flex shrink-0 items-center justify-center gap-1.5 text-[11px] font-bold px-2.5 py-2 rounded-cadran-sm transition-all duration-200',
                    isOutOfStock
                      ? 'bg-grey-light text-grey cursor-not-allowed'
                      : 'bg-midnight text-gold-cadran hover:bg-midnight-light hover:scale-[1.04]'
                  )}
                >
                  <ShoppingCart size={13} className="shrink-0" />
                  <span className="hidden sm:inline lg:hidden xl:inline">{isOutOfStock ? 'Épuisé' : '+ Panier'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
