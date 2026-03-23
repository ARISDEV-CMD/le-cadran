import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import ProductCard from '@/components/shop/ProductCard'
import { Heart, ArrowRight } from 'lucide-react'
import { getPreferredProductImageUrl } from '@/lib/utils'

export const metadata = { title: 'Mes favoris — Le Cadran' }

export default async function WishlistPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/connexion?callbackUrl=/shop/wishlist')

  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: {
          images: { orderBy: { position: 'asc' } },
          category: true,
          brand: true,
        },
      },
    },
  })

  const products = items.map((it) => it.product)
  const cards = products.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    slug: p.slug,
    price: p.price,
    comparePrice: p.comparePrice,
    image: getPreferredProductImageUrl(p.images) ?? null,
    brand: p.brand?.name ?? null,
    category: p.category.name,
    stock: p.stock,
    featured: p.isFeatured,
    gender: p.gender,
  }))

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="py-8">
          <p className="page-kicker mb-2">Mon compte</p>
          <h1 className="page-title">Mes favoris</h1>
          <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent mt-4" />
          {cards.length > 0 && (
            <p className="text-[#637089] text-sm mt-4">
              <span className="font-semibold text-[#0d1b3e]">{cards.length}</span> produit{cards.length > 1 ? 's' : ''} sauvegardé{cards.length > 1 ? 's' : ''}
            </p>
          )}
        </div>

        {cards.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-lg border border-[#e2e8f0]">
            <div className="w-20 h-20 bg-[#f8fafc] rounded-lg flex items-center justify-center mx-auto mb-5 border border-[#e2e8f0]">
              <Heart size={36} className="text-[#cbd5e1]" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-[#0d1b3e] mb-2">Aucun favori</h2>
            <p className="text-[#637089] mb-8">
              Ajoutez des produits à vos favoris pour les retrouver ici.
            </p>
            <Link href="/shop/products" className="btn-gold">
              Découvrir nos produits <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 md:gap-3.5">
            {cards.map((p) => <ProductCard key={p.id} {...p} flat />)}
          </div>
        )}
      </div>
    </div>
  )
}
