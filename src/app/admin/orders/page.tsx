import { prisma } from '@/lib/prisma'
import { formatPrice, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, PAYMENT_METHOD_LABELS } from '@/lib/utils'
import Link from 'next/link'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import { cn } from '@/lib/utils'
import { Truck, Store, Clock, CheckCircle2, XCircle } from 'lucide-react'
import LivePageRefresh from '@/components/live/LivePageRefresh'

export const metadata = { title: 'Commandes' }

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string; page?: string; q?: string }>
}) {
  const resolved = (await searchParams) ?? {}
  const page = Number(resolved.page ?? 1)
  const pageSize = 20
  const status = resolved.status
  const q = resolved.q

  const where: any = {}
  if (status) where.status = status
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: 'insensitive' } },
      { user: { name: { contains: q, mode: 'insensitive' } } },
      { user: { email: { contains: q, mode: 'insensitive' } } },
    ]
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { name: true, email: true } },
        address: true,
        items: { take: 2, include: { product: { include: { images: { take: 1 } } } } },
        _count: { select: { items: true } },
      },
    }),
  ])

  const statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

  return (
    <div className="space-y-6 animate-fade-in">
      <LivePageRefresh resource="order" intervalMs={7000} />

      <div>
        <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Gestion</p>
        <h1 className="text-2xl font-display text-white">Commandes</h1>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/orders"
          className={cn(
            'px-3 py-1.5 text-[10px] tracking-widest uppercase border transition-colors',
            !status ? 'bg-gold-500 text-dark-700 border-gold-500' : 'border-dark-200 text-silver-400 hover:border-gold-500/50'
          )}
        >
          Toutes ({total})
        </Link>
        {statuses.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={cn(
              'px-3 py-1.5 text-[10px] tracking-widest uppercase border transition-colors',
              status === s ? 'bg-gold-500 text-dark-700 border-gold-500' : 'border-dark-200 text-silver-400 hover:border-gold-500/50'
            )}
          >
            {ORDER_STATUS_LABELS[s]}
          </Link>
        ))}
      </div>

      {/* Table */}
      <div className="bg-dark-500 border border-dark-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-200">
              {['N° commande', 'Client', 'Articles', 'Livraison', 'Paiement', 'Total', 'Statut', 'Date', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-12 text-silver-500 font-body">
                  Aucune commande
                </td>
              </tr>
            )}
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-gold-400">{order.orderNumber}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-white text-xs">{order.user?.name ?? '-'}</p>
                  <p className="text-[10px] text-silver-500">{order.user?.email}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-white text-xs">{order._count.items} article{order._count.items > 1 ? 's' : ''}</p>
                </td>
                <td className="px-4 py-3">
                  {order.address ? (
                    <span className="text-[10px] text-silver-300 flex items-center gap-1.5 font-medium uppercase tracking-wider">
                      <Truck size={12} className="text-silver-500" />
                      Domicile
                    </span>
                  ) : (
                    <span className="text-[10px] text-gold-500 flex items-center gap-1.5 font-medium uppercase tracking-wider">
                      <Store size={12} className="text-gold-500" />
                      Boutique
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs text-silver-400">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
                  <div className={cn(
                    'text-[10px] uppercase tracking-wider flex items-center gap-1.5 font-medium',
                    order.paymentStatus === 'PAID' ? 'text-green-400' :
                      order.paymentStatus === 'FAILED' ? 'text-red-400' :
                        'text-yellow-400'
                  )}>
                    {order.paymentStatus === 'PAID' ? (
                      <><CheckCircle2 size={12} /> Payé</>
                    ) : order.paymentStatus === 'FAILED' ? (
                      <><XCircle size={12} /> Échoué</>
                    ) : (
                      <><Clock size={12} /> En attente</>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="font-display text-white">{formatPrice(order.total)}</span>
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge orderId={order.id} currentStatus={order.status} />
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-silver-500">
                    {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                      day: '2-digit', month: '2-digit', year: '2-digit'
                    })}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="text-xs text-gold-500 hover:text-gold-300 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    Détails →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
