import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Image from 'next/image'
import Link from 'next/link'
import {
  formatPrice, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS,
  PAYMENT_METHOD_LABELS, cn,
} from '@/lib/utils'
import { CheckCircle, Clock, Truck, Package, XCircle, MapPin, MessageCircle } from 'lucide-react'
import OrderActions from '@/components/shop/OrderActions'
import OrderLiveRefresh from '@/components/orders/OrderLiveRefresh'

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']

const STEP_ICONS: Record<string, React.ComponentType<any>> = {
  PENDING:    Clock,
  CONFIRMED:  CheckCircle,
  PROCESSING: Package,
  SHIPPED:    Truck,
  DELIVERED:  CheckCircle,
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params?:       Promise<{ orderId: string }>
  searchParams?: Promise<{ payment?: string; ref?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/login')

  const resolvedParams = await params
  if (!resolvedParams?.orderId) notFound()
  const resolvedSearchParams = (await searchParams) ?? {}

  const order = await prisma.order.findFirst({
    where: { id: resolvedParams.orderId, userId: session.user.id },
    include: {
      items: {
        include: {
          product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
          variant: true,
        },
      },
      address: true,
    },
  })
  if (!order) notFound()

  const currentStepIndex = STATUS_STEPS.indexOf(order.status)
  const isCancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED'
  const paymentSuccess = resolvedSearchParams.payment === 'success'
  const hasMobileRef   = !!resolvedSearchParams.ref

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      <OrderLiveRefresh
        orderId={order.id}
        initialStatus={order.status}
        initialPaymentStatus={order.paymentStatus}
        refreshMs={3500}
      />

      <div className="max-w-4xl mx-auto px-4 md:px-8">

        {/* Breadcrumb + Header */}
        <div className="py-8">
          <div className="flex items-center gap-2 text-xs text-[#637089] tracking-wider mb-5">
            <Link href="/shop/orders" className="hover:text-[#24bcb8] transition-colors">Mes commandes</Link>
            <span>/</span>
            <span className="text-[#0d1b3e] font-mono">{order.orderNumber}</span>
          </div>
          <p className="page-kicker mb-2">Commande</p>
          <h1 className="page-title">{order.orderNumber}</h1>
          <p className="text-[#637089] text-sm mt-2">
            Passée le {new Date(order.createdAt).toLocaleDateString('fr-FR', {
              day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
            })}
          </p>
        </div>

        {/* Notifications */}
        {hasMobileRef && order.paymentStatus === 'PENDING' && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3">
            <Clock size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Paiement en attente de confirmation</p>
              <p className="text-xs text-amber-700 mt-1">
                Vérifiez votre téléphone et confirmez le paiement. Cette page se met à jour automatiquement.
              </p>
            </div>
          </div>
        )}

        {paymentSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex gap-3">
            <CheckCircle size={18} className="text-emerald-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-emerald-800 font-semibold">Paiement confirmé ! Votre commande est en cours de traitement.</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">

            {/* Progress tracker */}
            {!isCancelled && (
              <div className="bg-white border border-[#e2e8f0] rounded-lg p-6">
                <h2 className="text-sm font-bold text-[#0d1b3e] mb-6 tracking-wide">Suivi de commande</h2>
                <div className="relative">
                  <div className="absolute top-4 left-4 right-4 h-1 bg-[#f1f5f9] rounded-full" />
                  <div
                    className="absolute top-4 left-4 h-1 bg-gradient-to-r from-[#0d1b3e] to-[#24bcb8] rounded-full transition-all duration-700"
                    style={{
                      width: `${currentStepIndex >= 0 ? (currentStepIndex / (STATUS_STEPS.length - 1)) * 100 : 0}%`
                    }}
                  />
                  <div className="relative flex justify-between">
                    {STATUS_STEPS.map((step, i) => {
                      const Icon     = STEP_ICONS[step]
                      const isDone   = i < currentStepIndex
                      const isCurr   = i === currentStepIndex
                      return (
                        <div key={step} className="flex flex-col items-center gap-2">
                          <div className={cn(
                            'w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all shadow-sm',
                            isDone  ? 'bg-[#0d1b3e] border-[#0d1b3e]'       :
                            isCurr ? 'bg-white border-[#24bcb8]'             :
                            'bg-white border-[#e2e8f0]'
                          )}>
                            <Icon size={12} className={isDone ? 'text-white' : isCurr ? 'text-[#24bcb8]' : 'text-[#94a3b8]'} />
                          </div>
                          <span className={cn(
                            'text-[9px] tracking-widest uppercase text-center max-w-[60px]',
                            isCurr ? 'text-[#0d1b3e] font-bold' : isDone ? 'text-[#637089]' : 'text-[#94a3b8]'
                          )}>
                            {ORDER_STATUS_LABELS[step]}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {isCancelled && (
              <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex gap-3">
                <XCircle size={18} className="text-red-500 flex-shrink-0" />
                <p className="text-sm font-semibold text-red-800">Commande {ORDER_STATUS_LABELS[order.status].toLowerCase()}</p>
              </div>
            )}

            {/* Items */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-6">
              <h2 className="text-sm font-bold text-[#0d1b3e] mb-5">
                Articles ({order.items.length})
              </h2>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b border-[#f1f5f9] last:border-0">
                    <div className="w-16 h-16 bg-[linear-gradient(135deg,#f8f6f0,#ede8db)] rounded-lg flex-shrink-0 overflow-hidden border border-[#e8e2d5]">
                      {item.product.images[0] ? (
                        <Image
                          src={item.product.images[0].url}
                          alt={item.product.name}
                          width={64} height={64}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl">⌚</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#0d1b3e] truncate">{item.name}</p>
                      {item.variant && (
                        <p className="text-xs text-[#637089]">{item.variant.name}: {item.variant.value}</p>
                      )}
                      <p className="text-xs text-[#637089] mt-1">Qté: {item.quantity}</p>
                    </div>
                    <span className="text-sm font-bold text-[#0d1b3e] flex-shrink-0">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Summary sidebar */}
          <div className="space-y-4">
            {/* Récapitulatif */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-5">
              <h2 className="text-sm font-bold text-[#0d1b3e] mb-4">Récapitulatif</h2>
              <div className="space-y-2 text-sm pb-3 border-b border-[#f1f5f9]">
                <div className="flex justify-between">
                  <span className="text-[#637089]">Sous-total</span>
                  <span className="font-semibold text-[#0d1b3e]">{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#637089]">Livraison</span>
                  <span className={order.shippingCost > 0 ? 'text-[#0d1b3e] font-semibold' : 'text-[#059669] font-semibold'}>
                    {order.shippingCost > 0 ? formatPrice(order.shippingCost) : 'Gratuit'}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center pt-3 pb-4 border-b border-[#f1f5f9]">
                <span className="text-xs font-bold tracking-widest uppercase text-[#637089]">Total</span>
                <span className="text-xl font-bold text-[#0d1b3e]">{formatPrice(order.total)}</span>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#637089]">Paiement</span>
                  <span className="text-[#0d1b3e] font-medium">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#637089]">Statut paiement</span>
                  <span className={cn(
                    'uppercase tracking-wider font-bold text-[10px]',
                    order.paymentStatus === 'PAID'   ? 'text-[#059669]' :
                    order.paymentStatus === 'FAILED' ? 'text-red-500'   : 'text-amber-500'
                  )}>
                    {order.paymentStatus === 'PAID' ? 'Payé' :
                     order.paymentStatus === 'FAILED' ? 'Échoué' : 'En attente'}
                  </span>
                </div>
              </div>
            </div>

            {/* Livraison / Retrait */}
            <div className="bg-white border border-[#e2e8f0] rounded-lg p-5">
              <h2 className="text-sm font-bold text-[#0d1b3e] mb-3 flex items-center gap-2">
                <MapPin size={14} className="text-[#24bcb8]" />
                {order.address ? 'Livraison' : 'Obtention'}
              </h2>
              {order.address ? (
                <div className="text-xs text-[#637089] space-y-1 leading-relaxed">
                  <p className="text-[#0d1b3e] font-semibold">{order.address.fullName}</p>
                  <p>{order.address.street}</p>
                  {order.address.district && <p>{order.address.district}</p>}
                  <p>{order.address.city}, {order.address.country}</p>
                  <p className="text-[#24bcb8] font-medium mt-1">{order.address.phone}</p>
                </div>
              ) : (
                <div className="text-xs text-[#637089] leading-relaxed space-y-2">
                  <p className="flex items-center gap-2 text-[#0d1b3e] font-semibold">
                    <Package size={14} className="text-[#24bcb8]" />
                    Retrait en boutique
                  </p>
                  <p>Un conseiller Le Cadran vous contactera pour convenir du moment de votre passage.</p>
                </div>
              )}

              <OrderActions orderId={order.id} status={order.status} />
            </div>

            <Link href="/shop/orders" className="btn-outline w-full text-center text-xs">
              ← Toutes mes commandes
            </Link>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/237691656828?text=${encodeURIComponent(`Bonjour Le Cadran, j'ai une question concernant ma commande ${order.orderNumber} passée le ${new Date(order.createdAt).toLocaleDateString('fr-FR')}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-[#25D366]/8 text-[#128C7E] text-xs tracking-wide font-bold border border-[#25D366]/30 hover:bg-[#25D366]/15 transition-all rounded-lg"
            >
              <MessageCircle size={15} />
              Aide via WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
