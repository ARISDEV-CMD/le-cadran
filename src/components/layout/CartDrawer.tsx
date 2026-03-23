'use client'

import { useCart } from '@/hooks/useCart'
import { formatPrice, getProductMainImage, cn } from '@/lib/utils'
import { X, Minus, Plus, ShoppingCart, Trash2, Truck, ArrowRight, ShieldCheck, PackageCheck } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import toast from 'react-hot-toast'

export default function CartDrawer() {
  const { items, subtotal, isOpen, isLoading, closeCart, removeItem, updateItem } = useCart()
  const cartTotal = subtotal
  const freeShippingThreshold = 100000
  const shipping = cartTotal >= freeShippingThreshold ? 0 : 3000
  const remaining = freeShippingThreshold - cartTotal
  const progress = Math.min((cartTotal / freeShippingThreshold) * 100, 100)

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full flex-col border-l border-[#e8eef6] bg-white shadow-none animate-slide-up sm:w-[420px]">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f1f5f9] bg-white px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#0d1b3e] rounded-lg flex items-center justify-center">
              <ShoppingCart size={15} className="text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-[#0d1b3e] text-base leading-none">Mon Panier</h2>
              {items.length > 0 && (
                <p className="text-xs text-[#637089] mt-0.5">{items.length} article{items.length > 1 ? 's' : ''}</p>
              )}
            </div>
          </div>
          <button
            onClick={closeCart}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#637089] hover:text-[#0d1b3e] hover:bg-[#f1f5f9] transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Free shipping progress */}
        {remaining > 0 && items.length > 0 && (
          <div className="border-b border-[#f1f5f9] bg-[#f8fafc] px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <Truck size={13} className="text-[#24bcb8]" />
                <p className="text-[10px] uppercase tracking-wider font-bold text-[#637089]">
                  Livraison gratuite
                </p>
              </div>
              <p className="text-[10px] font-bold text-[#0d1b3e]">
                {formatPrice(remaining)} restants
              </p>
            </div>
            <div className="h-1 bg-[#f1f5f9] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#24bcb8] to-[#24d5d1] transition-all duration-700 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
        {shipping === 0 && items.length > 0 && (
          <div className="flex items-center gap-2 border-b border-[#d1fae5] bg-[#f0fdf8] px-4 py-3 sm:px-6">
            <div className="w-5 h-5 rounded-full bg-[#059669] flex items-center justify-center">
              <Truck size={10} className="text-white" />
            </div>
            <p className="text-xs font-bold text-[#059669]">Livraison gratuite débloquée</p>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:space-y-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 text-center py-12">
              <div className="w-20 h-20 bg-[#f8fafc] rounded-lg flex items-center justify-center border border-[#e2e8f0]">
                <ShoppingCart size={32} className="text-[#cbd5e1]" />
              </div>
              <div>
                <p className="font-semibold text-[#0d1b3e] text-base">Votre panier est vide</p>
                <p className="text-sm text-[#637089] mt-1">Découvrez notre collection de montres</p>
              </div>
              <Link href="/shop/products" onClick={closeCart} className="btn-gold mt-2">
                Voir le catalogue
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const price = item.variant?.price ?? item.product.price
              const stock = item.variant?.stock ?? item.product.stock
              const image = getProductMainImage(item.product)

              return (
                <div key={item.id} className="flex gap-3 border-b border-[#f1f5f9] pb-3 last:border-0 sm:pb-4">
                  {/* Image */}
                  <Link href={`/shop/products/${item.product.slug}`} onClick={closeCart}
                    className="relative h-18 w-18 flex-shrink-0 overflow-hidden rounded-lg border border-[#e8e2d5] bg-white sm:h-20 sm:w-20">
                    <Image src={image} alt={item.product.name} fill className="object-contain" />
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {item.product.brand && (
                          <p className="text-[9px] font-bold tracking-[1.5px] uppercase text-[#24bcb8] mb-0.5">
                            {item.product.brand.name}
                          </p>
                        )}
                        <p className="truncate text-[13px] font-semibold text-[#0d1b3e] sm:text-sm">{item.product.name}</p>
                        {item.variant && (
                          <p className="text-xs text-[#637089] mt-0.5">{item.variant.name}: {item.variant.value}</p>
                        )}
                      </div>
                      <button
                        onClick={() => void removeItem(item.id).catch((e) => toast.error(e?.message ?? 'Erreur panier'))}
                        className="text-[#94a3b8] hover:text-red-400 transition-colors flex-shrink-0 mt-0.5"
                        disabled={isLoading}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      {/* Quantity */}
                      <div className="flex items-center border border-[#e2e8f0] rounded-lg overflow-hidden">
                        <button
                          onClick={() => {
                            const action = item.quantity > 1
                              ? updateItem(item.id, item.quantity - 1)
                              : removeItem(item.id)
                            void action.catch((e) => toast.error(e?.message ?? 'Erreur panier'))
                          }}
                          className="px-2 py-1.5 text-[#637089] transition-colors hover:bg-[#f8fafc] hover:text-[#0d1b3e]"
                          disabled={isLoading}
                        >
                          <Minus size={11} />
                        </button>
                        <span className="min-w-[30px] border-x border-[#e2e8f0] px-2.5 py-1.5 text-center text-xs font-bold text-[#0d1b3e] sm:min-w-[32px] sm:px-3">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => void updateItem(item.id, item.quantity + 1).catch((e) => toast.error(e?.message ?? 'Erreur panier'))}
                          className="px-2 py-1.5 text-[#637089] hover:text-[#0d1b3e] hover:bg-[#f8fafc] transition-colors"
                          disabled={isLoading || item.quantity >= stock}
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                      <p className="text-[13px] font-bold text-[#0d1b3e] sm:text-sm">{formatPrice(price * item.quantity)}</p>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-4 border-t border-[#f1f5f9] bg-white px-4 py-5 sm:px-6 sm:py-6">
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-[#637089]">
                <span className="font-medium">Sous-total</span>
                <span className="font-bold text-[#0d1b3e]">{formatPrice(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#637089]">
                <span className="font-medium">Livraison</span>
                <span className={cn('font-bold', shipping === 0 ? 'text-[#24bcb8]' : 'text-[#0d1b3e]')}>
                  {shipping === 0 ? 'Gratuite' : formatPrice(shipping)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3">
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#0d1b3e]">Total</span>
              <span className="text-xl font-bold leading-none text-[#0d1b3e] sm:text-2xl">{formatPrice(cartTotal + shipping)}</span>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Link
                href="/shop/checkout"
                onClick={closeCart}
                className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-center text-[11px] uppercase tracking-widest group/btn sm:py-4"
              >
                <span>Passer la commande</span>
                <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
              </Link>
              <button
                onClick={closeCart}
                className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#637089] hover:text-[#0d1b3e] transition-colors py-2"
              >
                Continuer mes achats
              </button>
            </div>

            {/* Reassurance Sidebar */}
            <div className="pt-4 grid grid-cols-2 gap-3 border-t border-[#f1f5f9]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-center">
                  <ShieldCheck size={12} className="text-[#24bcb8]" />
                </div>
                <span className="text-[9px] font-bold text-[#637089] uppercase tracking-wider">Sécurisé</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-center">
                  <PackageCheck size={12} className="text-[#24bcb8]" />
                </div>
                <span className="text-[9px] font-bold text-[#637089] uppercase tracking-wider">Certifié</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
