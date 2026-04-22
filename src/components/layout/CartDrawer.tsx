'use client'

import Trash2MotionIcon from '@/components/lottie/Trash2MotionIcon'
import EmptyCartLottie from '@/components/lottie/EmptyCartLottie'
import { useCart } from '@/hooks/useCart'
import { formatPrice, getProductMainImage } from '@/lib/utils'
import { X, Minus, Plus, ShoppingCart, ArrowRight, ShieldCheck, PackageCheck } from 'lucide-react'
import Link from 'next/link'
import ChevronRightIcon from '@/components/lottie/ChevronRightMotionIcon'
import Image from 'next/image'
import toast from 'react-hot-toast'

export default function CartDrawer() {
  const { items, subtotal, isOpen, isLoading, closeCart, removeItem, updateItem } = useCart()
  const cartTotal = subtotal

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-sm"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 z-[81] flex h-full w-full animate-slide-up flex-col border-l border-[#e8eef6] bg-white shadow-none sm:w-[420px]">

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

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:space-y-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 py-12 text-center">
              <EmptyCartLottie className="h-20 w-20" />
              {/* <div>
                <p className="text-base font-semibold text-[#0d1b3e]">Votre panier attend sa prochaine piece</p>
                <p className="mt-1 text-sm text-[#637089]">Explorez nos montres et bijoux pour lancer la selection.</p>
              </div> */}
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
                    className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-[#e8e2d5] bg-white sm:h-20 sm:w-20">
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
                        <Trash2MotionIcon className="h-[13px] w-[13px]" size={13} />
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
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#0d1b3e]">Total</span>
              <span className="text-xl font-bold leading-none text-[#0d1b3e] sm:text-2xl">{formatPrice(cartTotal)}</span>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Link
                href="/shop/checkout"
                onClick={closeCart}
                className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-center text-[11px] uppercase tracking-widest group/btn sm:py-4"
              >
                <span>Passer la commande</span>
                <ChevronRightIcon
                  size={14}
                  isAnimated={false}
                  animate={{
                    x: [0, 4, 0],
                    opacity: [1, 0.6, 1],
                    transition: {
                      duration: 0.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                  }}
                />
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
