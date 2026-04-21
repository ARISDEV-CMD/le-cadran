'use client'

export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import WatchLoader from '@/components/lottie/WatchLoader'
import ProductCard from '@/components/shop/ProductCard'
import { useWishlist } from '@/hooks/useWishlist'

export default function WishlistPage() {
  const { items, itemCount, hasLoaded, isLoading, isAuthenticated } = useWishlist()

  if (!hasLoaded || isLoading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
        <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-24 md:px-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <WatchLoader className="h-16 w-16" glow />
            <p className="text-sm text-[#637089]">Chargement des favoris...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="py-8">
          <p className="page-kicker mb-2">{isAuthenticated ? 'Mon compte' : 'Session invitee'}</p>
          <h1 className="page-title">Mes favoris</h1>
          <div className="mt-4 h-0.5 w-12 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent" />
          {itemCount > 0 && (
            <p className="mt-4 text-sm text-[#637089]">
              <span className="font-semibold text-[#0d1b3e]">{itemCount}</span> produit{itemCount > 1 ? 's' : ''} sauvegarde{itemCount > 1 ? 's' : ''}
            </p>
          )}
          {!isAuthenticated && (
            <p className="mt-3 max-w-2xl text-sm text-[#637089]">
              Vos favoris sont conserves sur cet appareil. Connectez-vous plus tard si vous souhaitez les retrouver partout.
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-[#e2e8f0] bg-white py-24 text-center">
            <div className="mx-auto mb-5 flex items-center justify-center">
              <WatchLoader className="h-16 w-16" glow />
            </div>
            <h2 className="mb-2 text-xl font-bold text-[#0d1b3e]">Aucun favori</h2>
            <p className="mb-8 text-[#637089]">
              Mettez de cote les pieces que vous souhaitez retrouver en un instant.
            </p>
            <Link href="/shop/products" className="btn-gold">
              Decouvrir nos produits <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} {...product} flat />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
