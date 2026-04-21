import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import HeartMotionIcon from '@/components/lottie/HeartMotionIcon'
import ProfileForm from '@/components/shop/ProfileForm'
import ProductCard from '@/components/shop/ProductCard'
import Dashboard02MotionIcon from '@/components/lottie/Dashboard02MotionIcon'
import PlusMotionIcon from '@/components/lottie/PlusMotionIcon'
import { formatPrice, getPreferredProductImageUrl } from '@/lib/utils'
import { ShoppingBag, ChevronRight } from 'lucide-react'

export const metadata = { title: 'Mon profil — Le Cadran' }
export const dynamic = 'force-dynamic'

function logProfilePageError(scope: string, error: unknown) {
  console.error(`[PROFILE_PAGE_${scope}]`, error)
}

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/connexion?callbackUrl=/shop/profile')

  const userId = session.user.id

  const [userResult, wishlistCountResult, recentOrdersResult, suggestionsResult] = await Promise.allSettled([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true },
    }),
    prisma.wishlistItem.count({ where: { userId } }),
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 4,
      include: {
        images: { orderBy: { position: 'asc' } },
        category: true,
        brand: true,
      },
    }),
  ])

  if (userResult.status === 'rejected') {
    logProfilePageError('USER_QUERY', userResult.reason)
  }
  if (wishlistCountResult.status === 'rejected') {
    logProfilePageError('WISHLIST_COUNT', wishlistCountResult.reason)
  }
  if (recentOrdersResult.status === 'rejected') {
    logProfilePageError('RECENT_ORDERS', recentOrdersResult.reason)
  }
  if (suggestionsResult.status === 'rejected') {
    logProfilePageError('SUGGESTIONS', suggestionsResult.reason)
  }

  const user =
    userResult.status === 'fulfilled' && userResult.value
      ? {
          ...userResult.value,
          role: session.user.role ?? 'CUSTOMER',
        }
      : {
          id: userId,
          name: session.user.name ?? '',
          email: session.user.email ?? '',
          phone: '',
          role: session.user.role ?? 'CUSTOMER',
        }

  const wishlistCount = wishlistCountResult.status === 'fulfilled' ? wishlistCountResult.value : 0
  const recentOrders = recentOrdersResult.status === 'fulfilled' ? recentOrdersResult.value : []
  const suggestions = suggestionsResult.status === 'fulfilled' ? suggestionsResult.value : []

  if (!user.email) redirect('/auth/connexion?callbackUrl=/shop/profile')

  const cardProducts = suggestions.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    slug: p.slug,
    price: p.price,
    comparePrice: p.comparePrice,
    image: getPreferredProductImageUrl(p.images) ?? null,
    images: p.images.map((item) => item.url),
    brand: p.brand?.name ?? null,
    category: p.category.name,
    stock: p.stock,
    featured: p.isFeatured,
    gender: p.gender,
  }))

  const STATUS_PILL: Record<string, string> = {
    PENDING: 'bg-[#fff7ed] text-[#c2410c]',
    CONFIRMED: 'bg-[#eef2ff] text-[#4338ca]',
    PROCESSING: 'bg-[#eef2ff] text-[#4338ca]',
    SHIPPED: 'bg-[#ecfeff] text-[#0f766e]',
    DELIVERED: 'bg-[#ecfdf5] text-[#047857]',
    CANCELLED: 'bg-[#fef2f2] text-[#b91c1c]',
    REFUNDED: 'bg-[#f8fafc] text-[#64748b]',
  }
  const STATUS_LABELS: Record<string, string> = {
    PENDING: 'Paiement en attente', CONFIRMED: 'En préparation', PROCESSING: 'En préparation',
    SHIPPED: 'Expédiée', DELIVERED: 'Livrée', CANCELLED: 'Annulée', REFUNDED: 'Remboursée',
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      <div className="max-w-5xl mx-auto px-4 md:px-8">
        <div className="py-8">
          <p className="page-kicker mb-2">Mon compte</p>
          <h1 className="page-title">Mon profil</h1>
          <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent mt-4" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">

            {/* Informations */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-6">
              <h2 className="text-base font-bold text-[#0d1b3e] mb-5">Mes informations</h2>
              <ProfileForm
                initialName={user.name ?? ''}
                initialPhone={user.phone ?? ''}
                email={user.email}
              />
            </div>

            {/* Commandes récentes */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="text-base font-bold text-[#0d1b3e]">Mes commandes</h2>
                <Link href="/shop/orders" className="text-xs font-bold tracking-widest uppercase text-[#24bcb8] hover:text-[#0d1b3e] transition-colors flex items-center gap-1">
                  Voir tout <PlusMotionIcon className="h-3 w-3" size={12} />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="text-sm text-[#637089]">Aucune commande pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((o) => (
                    <Link
                      key={o.id}
                      href={`/shop/orders/${o.id}`}
                      className="group flex items-center justify-between rounded-[14px] border border-[#e2e8f0] bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#cbd6e2] hover:bg-[#fcfdff]"
                    >
                      <div>
                        <p className="text-xs font-mono font-bold text-[#0f8f85]">{o.orderNumber}</p>
                        <p className="text-[11px] text-[#637089] mt-0.5">
                          {new Date(o.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </p>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-widest mt-1 inline-block ${STATUS_PILL[o.status] ?? 'bg-gray-50 text-gray-600'}`}>
                          {STATUS_LABELS[o.status] ?? o.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-base font-bold text-[#0d1b3e]">{formatPrice(o.total)}</p>
                        <ChevronRight size={14} className="text-[#94a3b8] group-hover:text-[#0d1b3e] transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            {/* Raccourcis */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-5">
              <h2 className="text-sm font-bold text-[#0d1b3e] mb-4">Raccourcis</h2>
              <div className="space-y-1">
                <Link href="/shop/orders" className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[#f8fafc] text-sm text-[#374151] transition-colors">
                  <ShoppingBag size={15} className="text-[#24bcb8]" />
                  Historique des commandes
                </Link>
                <Link href="/shop/wishlist" className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[#f8fafc] text-sm text-[#374151] transition-colors">
                  <HeartMotionIcon className="h-[15px] w-[15px] text-[#24bcb8]" size={15} />
                  Favoris <span className="ml-auto text-xs text-[#94a3b8] font-medium">({wishlistCount})</span>
                </Link>
                {['ADMIN', 'SUPER_ADMIN'].includes(user.role) && (
                  <div className="pt-3 mt-2 border-t border-[#f1f5f9]">
                    <Link href="/admin/dashboard" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#0d1b3e] text-white text-sm font-semibold hover:bg-[#162654] transition-colors">
                      <Dashboard02MotionIcon className="h-[15px] w-[15px]" size={15} />
                      Dashboard de gestion
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Suggestions */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-[#0d1b3e]">Vous aimerez peut-être</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {cardProducts.map((p) => <ProductCard key={p.id} {...p} flat />)}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
