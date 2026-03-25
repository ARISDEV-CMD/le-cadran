import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  formatPrice, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS,
  PAYMENT_METHOD_LABELS, cn,
} from '@/lib/utils'
import OrderStatusBadge from '@/components/admin/OrderStatusBadge'
import AdminOrderActions from '@/components/admin/AdminOrderActions'
import OrderLiveRefresh from '@/components/orders/OrderLiveRefresh'
import { Package } from 'lucide-react'

export default async function AdminOrderDetailPage({
  params,
}: {
  params?: Promise<{ orderId: string }>
}) {
  const resolvedParams = await params
  if (!resolvedParams?.orderId) notFound()

  const order = await prisma.order.findUnique({
    where: { id: resolvedParams.orderId },
    include: {
      user: true,
      address: true,
      items: {
        include: {
          product: { include: { images: { take: 1, orderBy: { position: 'asc' } } } },
          variant: true,
        },
      },
    },
  })
  if (!order) notFound()

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <OrderLiveRefresh
        orderId={order.id}
        initialStatus={order.status}
        initialPaymentStatus={order.paymentStatus}
        refreshMs={3500}
      />

      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/orders" className="text-xs text-silver-500 hover:text-gold-400 transition-colors tracking-widest uppercase">
            ← Commandes
          </Link>
          <h1 className="text-2xl font-display text-white mt-2">{order.orderNumber}</h1>
          <p className="text-silver-500 text-xs font-sans mt-1">
            {new Date(order.createdAt).toLocaleDateString('fr-FR', {
              day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
            })}
          </p>
        </div>
        <OrderStatusBadge orderId={order.id} currentStatus={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">

          {/* Items */}
          <div className="bg-dark-500 border border-dark-200 p-6">
            <h2 className="text-sm font-display text-white mb-4">Articles</h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4 pb-4 border-b border-dark-200 last:pb-0 last:border-0">
                  <div className="w-14 h-14 bg-dark-600 flex-shrink-0 overflow-hidden">
                    {item.product.images[0] ? (
                      <Image
                        src={item.product.images[0].url}
                        alt={item.name}
                        width={56} height={56}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">⌚</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <div>
                        <p className="text-sm text-white font-medium">{item.name}</p>
                        {item.variant && (
                          <p className="text-xs text-silver-500">{item.variant.name}: {item.variant.value}</p>
                        )}
                        <p className="text-xs text-silver-600 mt-0.5 font-mono">SKU: {item.product.sku ?? '-'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-display text-white">{formatPrice(item.price * item.quantity)}</p>
                        <p className="text-xs text-silver-500">{formatPrice(item.price)} × {item.quantity}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 pt-4 border-t border-dark-200 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-silver-400">Sous-total</span>
                <span className="text-white">{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-silver-400">Livraison</span>
                <span className="text-white">{order.shippingCost > 0 ? formatPrice(order.shippingCost) : 'Gratuit'}</span>
              </div>
              <div className="flex justify-between text-base font-display pt-2 border-t border-dark-200">
                <span className="text-white">Total</span>
                <span className="text-gold-400">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div className="bg-dark-500 border border-dark-200 p-5">
              <h2 className="text-sm font-display text-white mb-2">Notes client</h2>
              <p className="text-sm text-silver-400 font-body">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Customer */}
          <div className="bg-dark-500 border border-dark-200 p-5">
            <h2 className="text-sm font-display text-white mb-3">Client</h2>
            <p className="text-sm text-white">{order.user.name ?? '-'}</p>
            <p className="text-xs text-gold-400 mt-1">{order.user.email}</p>
            {order.user.phone && <p className="text-xs text-silver-400 mt-1">{order.user.phone}</p>}
            <Link
              href={`/admin/customers/${order.userId}`}
              className="text-[10px] tracking-widest uppercase text-silver-500 hover:text-gold-400 transition-colors mt-3 inline-block"
            >
              Voir le profil →
            </Link>
          </div>

          {/* Payment */}
          <div className="bg-dark-500 border border-dark-200 p-5">
            <h2 className="text-sm font-display text-white mb-3">Paiement</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-silver-500">Méthode</span>
                <span className="text-white">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-silver-500">Statut</span>
                <span className={cn(
                  'uppercase tracking-wider',
                  order.paymentStatus === 'PAID' ? 'text-green-400' :
                    order.paymentStatus === 'FAILED' ? 'text-red-400' : 'text-yellow-400'
                )}>
                  {order.paymentStatus === 'PAID' ? 'Payé' :
                    order.paymentStatus === 'FAILED' ? 'Échoué' : 'En attente'}
                </span>
              </div>
              {order.mobileMoneyRef && (
                <div className="flex justify-between">
                  <span className="text-silver-500">Référence</span>
                  <span className="text-white font-mono text-[10px]">{order.mobileMoneyRef}</span>
                </div>
              )}
              {order.mobileMoneyPhone && (
                <div className="flex justify-between">
                  <span className="text-silver-500">Téléphone</span>
                  <span className="text-white">{order.mobileMoneyPhone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Address / Pickup */}
          <div className="bg-dark-500 border border-dark-200 p-5">
            <h2 className="text-sm font-display text-white mb-3">
              {order.address ? 'Livraison' : 'Obtention'}
            </h2>
            {order.address ? (
              <div className="text-xs text-silver-400 space-y-1 font-body leading-relaxed">
                <p className="text-white font-medium">{order.address.fullName}</p>
                <p>{order.address.street}</p>
                {order.address.district && <p>{order.address.district}</p>}
                <p>{order.address.city}</p>
                <p className="text-gold-400 mt-2">{order.address.phone}</p>
              </div>
            ) : (
              <div className="text-xs text-silver-500 font-body leading-relaxed space-y-1">
                <p className="flex items-center gap-2 text-gold-500 font-medium">
                  <Package size={14} />
                  Retrait en boutique
                </p>
                <p>Le client viendra récupérer sa commande sur place.</p>
              </div>
            )}
            
            <AdminOrderActions
              orderId={order.id}
              status={order.status}
              paymentStatus={order.paymentStatus}
              paymentMethod={order.paymentMethod}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
