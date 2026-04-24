import { prisma } from '@/lib/prisma'
import { formatPrice, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  CheckCircle2,
  Watch,
  Star,
  BadgePercent,
  Layers3,
  Megaphone,
  Trophy,
  Clock3,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import {
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  STOREFRONT_PLACEMENT_DEFINITIONS,
  type StorefrontPlacementKey,
} from '@/lib/home-sections'

const TOP_SELLER_ORDER_STATUSES = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const

const STOREFRONT_PLACEMENT_ICONS: Record<StorefrontPlacementKey, typeof Star> = {
  featured: Star,
  promo: BadgePercent,
  selection: Layers3,
  spotlight: Megaphone,
  topSelling: Trophy,
  latest: Clock3,
}

async function getDashboardData() {
  const now = new Date()
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  const [
    totalOrders, totalCustomers, totalProducts,
    thisMonthOrders, lastMonthOrders,
    recentOrders, lowStockProducts,
    featuredPlacementCount, promoPlacementCount, selectionPlacementCount, spotlightPlacementCount,
    topSellingProductIds,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID' },
      _sum: { total: true },
      _count: { id: true },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.aggregate({
      where: { createdAt: { gte: thisMonth }, paymentStatus: 'PAID' },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: lastMonth, lte: lastMonthEnd }, paymentStatus: 'PAID' },
      _sum: { total: true },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        items: { take: 1 },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true, stock: { lte: 3 } },
      take: 5,
      orderBy: { stock: 'asc' },
      include: { images: { take: 1, orderBy: { position: 'asc' } } },
    }),
    prisma.product.count({
      where: { isActive: true, isFeatured: true },
    }),
    prisma.product.count({
      where: { isActive: true, comparePrice: { not: null } },
    }),
    prisma.product.count({
      where: { isActive: true, tags: { some: { tag: HOME_SELECTION_TAG } } },
    }),
    prisma.product.count({
      where: { isActive: true, tags: { some: { tag: HOME_SPOTLIGHT_TAG } } },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          status: { in: [...TOP_SELLER_ORDER_STATUSES] },
        },
      },
      distinct: ['productId'],
      select: { productId: true },
    }),
  ])

  const revenueGrowth = lastMonthOrders._sum.total
    ? ((thisMonthOrders._sum.total ?? 0) - lastMonthOrders._sum.total) / lastMonthOrders._sum.total * 100
    : 0

  return {
    totalRevenue: totalOrders._sum.total ?? 0,
    totalOrderCount: totalOrders._count.id ?? 0,
    totalCustomers,
    totalProducts,
    thisMonthRevenue: thisMonthOrders._sum.total ?? 0,
    revenueGrowth,
    recentOrders,
    lowStockProducts,
    storefrontCounts: {
      featured: featuredPlacementCount,
      promo: promoPlacementCount,
      selection: selectionPlacementCount,
      spotlight: spotlightPlacementCount,
      topSelling: topSellingProductIds.length,
      latest: totalProducts,
    } satisfies Record<StorefrontPlacementKey, number>,
  }
}

export const metadata = { title: 'Dashboard' }

export default async function AdminDashboard() {
  const data = await getDashboardData()

  const stats = [
    {
      label: 'Chiffre d\'affaires',
      value: formatPrice(data.totalRevenue),
      sub: `${data.revenueGrowth >= 0 ? '+' : ''}${data.revenueGrowth.toFixed(1)}% ce mois`,
      icon: TrendingUp,
      positive: data.revenueGrowth >= 0,
    },
    {
      label: 'Commandes',
      value: String(data.totalOrderCount),
      sub: 'Total des commandes payées',
      icon: ShoppingBag,
      positive: true,
    },
    {
      label: 'Clients',
      value: String(data.totalCustomers),
      sub: 'Comptes enregistrés',
      icon: Users,
      positive: true,
    },
    {
      label: 'Produits actifs',
      value: String(data.totalProducts),
      sub: 'Dans le catalogue',
      icon: Package,
      positive: true,
    },
  ]

  const storefrontPlacements = STOREFRONT_PLACEMENT_DEFINITIONS.map((definition) => ({
    ...definition,
    count: data.storefrontCounts[definition.key],
    icon: STOREFRONT_PLACEMENT_ICONS[definition.key],
  }))

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Tableau de bord</p>
        <h1 className="text-2xl font-display text-white">Vue d'ensemble</h1>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-dark-500 border border-dark-200 p-5">
            <div className="flex items-start justify-between mb-4">
              <p className="text-xs tracking-widest uppercase text-silver-500 font-sans">{stat.label}</p>
              <stat.icon size={16} className="text-gold-500 flex-shrink-0" />
            </div>
            <p className="text-2xl font-display text-white mb-1">{stat.value}</p>
            <p className={cn('text-xs', stat.positive ? 'text-green-400' : 'text-red-400')}>
              {stat.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Recent orders ── */}
        <div className="xl:col-span-2 bg-dark-500 border border-dark-200 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-display text-white">Dernières commandes</h2>
            <Link href="/admin/orders" className="text-xs tracking-widest uppercase text-gold-500 hover:text-gold-400 transition-colors">
              Voir tout
            </Link>
          </div>

          <div className="space-y-1">
            {data.recentOrders.length === 0 && (
              <p className="text-sm text-silver-500 py-4 font-body">Aucune commande pour l'instant</p>
            )}
            {data.recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="flex items-center justify-between py-3 px-2 hover:bg-dark-400 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-dark-600 border border-dark-200 flex items-center justify-center flex-shrink-0">
                    <span className="text-[10px] font-mono text-silver-400">
                      {order.orderNumber.slice(-4)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">
                      {order.user?.name ?? order.user?.email}
                    </p>
                    <p className="text-xs text-silver-500 font-body">
                      {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 ml-4">
                  <span className={cn(
                    'text-[10px] px-2 py-0.5 tracking-widest uppercase',
                    ORDER_STATUS_COLORS[order.status]
                  )}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                  <span className="text-sm font-display text-white flex-shrink-0">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Low stock ── */}
        <div className="bg-dark-500 border border-dark-200 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-display text-white">Stock faible</h2>
            <Link href="/admin/products" className="text-xs tracking-widest uppercase text-gold-500 hover:text-gold-400 transition-colors">
              Gérer
            </Link>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-silver-500 font-body flex items-center gap-2">
              Tous les stocks sont OK <CheckCircle2 size={16} className="text-green-500" />
            </p>
          ) : (
            <div className="space-y-3">
              {data.lowStockProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/admin/products/${product.slug}`}
                  className="flex items-center gap-3 p-2 hover:bg-dark-400 transition-colors"
                >
                  <div className="w-10 h-10 bg-dark-600 flex-shrink-0 overflow-hidden">
                    {product.images[0] ? (
                      <img src={product.images[0].url} alt="" className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-dark-500 text-silver-500">
                        <Watch size={20} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white truncate">{product.name}</p>
                    <p className={cn(
                      'text-xs font-mono',
                      product.stock === 0 ? 'text-red-400' : 'text-orange-400'
                    )}>
                      {product.stock === 0 ? 'Épuisé' : `${product.stock} restant${product.stock > 1 ? 's' : ''}`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Support (Stream Chat) ── */}
      <div className="bg-dark-500 border border-dark-200 p-6">
        <div className="flex flex-col gap-3 border-b border-dark-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-500">Pilotage homepage</p>
            <h2 className="mt-1 text-base font-display text-white">Ou chaque produit peut apparaitre</h2>
            <p className="mt-2 max-w-3xl text-[12px] leading-6 text-silver-400">
              Les blocs ci-dessous reprennent les regles exactes de la page d&apos;accueil. Les placements editoriaux se
              cochent dans la fiche produit, les autres se declenchent automatiquement.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/products" className="btn-outline-gold !px-4 !py-2 !text-[10px]">
              Gerer les produits
            </Link>
            <Link href="/admin/products/new" className="btn-gold !px-4 !py-2 !text-[10px]">
              Nouveau produit
            </Link>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {storefrontPlacements.map((placement) => {
            const Icon = placement.icon

            return (
              <div
                key={placement.key}
                className="rounded-[18px] border border-dark-200 bg-dark-600/30 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dark-200 bg-dark-500 text-gold-500">
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.2em] text-silver-500">
                        {placement.mode === 'manual' ? 'Placement manuel' : 'Placement automatique'}
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-white">{placement.title}</h3>
                    </div>
                  </div>
                  <span className="rounded-full border border-dark-200 bg-dark-500 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9ee7e2]">
                    {placement.count} produit{placement.count > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-[12px] leading-6 text-silver-300">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-silver-500">Regle d&apos;entree</p>
                    <p className="mt-1">{placement.rule}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-silver-500">Source exacte</p>
                    <p className="mt-1">{placement.details}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="bg-dark-500 border border-dark-200 p-6 flex items-center justify-between">
        <div>
          <h2 className="text-base font-display text-white">Support en direct (Stream)</h2>
          <p className="text-xs text-silver-500 font-body max-w-sm mt-1">Gérez vos conversations clients en temps réel via l'interface Stream Chat.</p>
        </div>
        <Link href="/admin/support" className="inline-flex items-center gap-2 rounded-full bg-[#1ecfc4] px-4 py-2 text-[13px] font-extrabold text-[#0d1b3e] transition-opacity hover:opacity-90">
          Ouvrir la messagerie
        </Link>
      </div>
    </div>
  )
}
