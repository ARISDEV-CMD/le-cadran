import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { Package, ChevronRight, ArrowRight } from 'lucide-react'
import LivePageRefresh from '@/components/live/LivePageRefresh'

export const metadata = { title: 'Mes commandes — Le Cadran' }
export const dynamic = 'force-dynamic'

const STATUS_PILL: Record<string, string> = {
  PENDING:    'bg-amber-50 text-amber-700 border border-amber-200',
  CONFIRMED:  'bg-indigo-50 text-indigo-700 border border-indigo-200',
  PROCESSING: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  SHIPPED:    'bg-cyan-50 text-cyan-700 border border-cyan-200',
  DELIVERED:  'bg-emerald-50 text-emerald-700 border border-emerald-200',
  CANCELLED:  'bg-red-50 text-red-700 border border-red-200',
  REFUNDED:   'bg-gray-50 text-gray-700 border border-gray-200',
}

export default async function OrdersPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/login?callbackUrl=/shop/orders')

  const orders = await prisma.order.findMany({
    where:   { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        include: {
          product: {
            include: { images: { orderBy: { position: 'asc' }, take: 1 } },
          },
        },
      },
    },
  })

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      <LivePageRefresh resource="order" intervalMs={7000} />

      <div className="max-w-4xl mx-auto px-4 md:px-8">
        <div className="py-8">
          <p className="page-kicker mb-2">Mon compte</p>
          <h1 className="page-title">Mes commandes</h1>
          <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent mt-4" />
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-lg border border-[#e2e8f0]">
            <div className="w-20 h-20 bg-[#f8fafc] rounded-lg flex items-center justify-center mx-auto mb-5 border border-[#e2e8f0]">
              <Package size={36} className="text-[#cbd5e1]" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-[#0d1b3e] mb-2">Aucune commande</h2>
            <p className="text-[#637089] mb-8">Vous n'avez pas encore passé de commande.</p>
            <Link href="/shop/products" className="btn-gold">
              Découvrir nos produits <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/shop/orders/${order.id}`}
                className="block bg-white border border-[#e2e8f0] rounded-lg p-5 hover:border-[#c3d0e4] transition-all group"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs font-mono font-bold text-[#24bcb8] mb-1">{order.orderNumber}</p>
                    <p className="text-xs text-[#637089]">
                      {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                        day: 'numeric', month: 'long', year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'text-[10px] px-2.5 py-1 rounded-full uppercase tracking-widest font-bold',
                      STATUS_PILL[order.status] ?? 'bg-gray-50 text-gray-600 border border-gray-200'
                    )}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <ChevronRight size={14} className="text-[#94a3b8] group-hover:text-[#0d1b3e] transition-colors" />
                  </div>
                </div>

                {/* Items preview */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex -space-x-2">
                    {order.items.slice(0, 4).map((item) => (
                      <div key={item.id} className="w-12 h-12 bg-[linear-gradient(135deg,#f8f6f0,#ede8db)] border-2 border-white rounded-md overflow-hidden flex-shrink-0">
                        {item.product.images[0] ? (
                          <Image
                            src={item.product.images[0].url}
                            alt={item.product.name}
                            width={48} height={48}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg">⌚</div>
                        )}
                      </div>
                    ))}
                    {order.items.length > 4 && (
                      <div className="w-12 h-12 bg-[#f8fafc] border-2 border-white rounded-md flex items-center justify-center">
                        <span className="text-xs font-bold text-[#637089]">+{order.items.length - 4}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0d1b3e]">
                      {order.items.length} article{order.items.length > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-[#637089]">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3">
                  <span className="text-xs font-bold tracking-widest uppercase text-[#637089]">Total</span>
                  <span className="text-lg font-bold text-[#0d1b3e]">{formatPrice(order.total)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
