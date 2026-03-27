'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight, ShieldCheck, MapPin, PackageCheck } from 'lucide-react'
import { useCart } from '@/hooks/useCart'
import { formatPrice, getProductMainImage } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function CartPage() {
  const searchParams = useSearchParams()
  const { items, subtotal, itemCount, isLoading, hasLoaded, load, updateItem, removeItem } = useCart()

  useEffect(() => {
    if (!hasLoaded) void load()
  }, [hasLoaded, load])

  useEffect(() => {
    if (searchParams.get('payment') === 'failed') {
      toast.error('Le paiement a échoué. Votre panier a été restauré, vous pouvez réessayer.')
    }
  }, [searchParams])

  if (!hasLoaded) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] pt-32 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#0d1b3e] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#637089] text-sm">Chargement du panier…</p>
        </div>
      </div>
    )
  }

  if (!itemCount && !isLoading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] pt-32 flex flex-col items-center justify-center gap-6 px-4">
        <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center border border-[#e2e8f0]">
          <ShoppingCart size={40} className="text-[#cbd5e1]" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0d1b3e] mb-2">Votre panier est vide</h1>
          <p className="text-[#637089]">Découvrez notre sélection de montres d'exception</p>
        </div>
        <Link href="/shop/products" className="btn-gold mt-2">
          Voir le catalogue <ArrowRight size={14} />
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16 pt-18 sm:pb-20 sm:pt-24">
      <div className="mx-auto max-w-6xl px-3 sm:px-4 md:px-8">

        {/* Header */}
        <div className="py-5 sm:py-8">
          <p className="page-kicker mb-2">Mon panier</p>
          <h1 className="text-[1.8rem] font-bold leading-tight text-[#0d1b3e] sm:page-title">
            {itemCount} article{itemCount > 1 ? 's' : ''}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">

          {/* ── Items ── */}
          <div className="space-y-2.5 sm:space-y-3 lg:col-span-2">
            {items.map((item) => {
              const price = item.variant?.price ?? item.product.price
              const image = getProductMainImage(item.product)

              return (
                <div
                  key={item.id}
                  className="flex gap-3 rounded-[12px] border border-[#e2e8f0] bg-white p-3 transition-all group hover:border-[#c3d0e4] sm:gap-5 sm:rounded-lg sm:p-5"
                >
                  {/* Image */}
                  <Link
                    href={`/shop/products/${item.product.slug}`}
                    className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md border border-[#f1f5f9] bg-white sm:h-28 sm:w-28"
                  >
                    <Image
                      src={image}
                      alt={item.product.name}
                      fill
                      className="object-contain"
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 sm:gap-4">
                        <div className="min-w-0">
                          {item.product.brand && (
                            <p className="mb-1 text-[9px] font-bold uppercase tracking-[1.6px] text-[#24bcb8] sm:text-[10px] sm:tracking-[2px]">
                              {item.product.brand.name}
                            </p>
                          )}
                          <Link
                            href={`/shop/products/${item.product.slug}`}
                            className="line-clamp-2 text-[13px] font-bold leading-tight text-[#0d1b3e] transition-colors hover:text-[#24bcb8] sm:text-base"
                          >
                            {item.product.name}
                          </Link>
                          {item.variant && (
                            <div className="mt-1.5 flex items-center gap-2 sm:mt-2">
                              <span className="rounded bg-[#f1f5f9] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#637089] sm:text-[10px]">
                                {item.variant.name}: {item.variant.value}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            void removeItem(item.id).catch((e) => toast.error(e?.message ?? 'Erreur panier'))
                          }}
                          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[#94a3b8] transition-all hover:bg-red-50 hover:text-red-500 sm:h-8 sm:w-8"
                          disabled={isLoading}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-end justify-between sm:mt-4">
                      {/* Quantity Selector Premium */}
                      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[#e2e8f0] bg-[#f8fafc] sm:h-10">
                        <button
                          onClick={() => item.quantity > 1
                            ? void updateItem(item.id, item.quantity - 1).catch((e) => toast.error(e?.message ?? 'Erreur panier'))
                            : void removeItem(item.id).catch((e) => toast.error(e?.message ?? 'Erreur panier'))
                          }
                          className="flex h-full w-8 items-center justify-center text-[#637089] transition-colors hover:bg-[#edf2f7] hover:text-[#0d1b3e] sm:w-10"
                          disabled={isLoading}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-[#0d1b3e] sm:w-10">{item.quantity}</span>
                        <button
                          onClick={() => {
                            void updateItem(item.id, item.quantity + 1).catch((e) => toast.error(e?.message ?? 'Erreur panier'))
                          }}
                          className="flex h-full w-8 items-center justify-center text-[#637089] transition-colors hover:bg-[#edf2f7] hover:text-[#0d1b3e] sm:w-10"
                          disabled={isLoading}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="mb-0.5 text-[10px] text-[#94a3b8] sm:text-xs">Prix unitaire: {formatPrice(price)}</p>
                        <p className="text-lg font-bold text-[#0d1b3e] sm:text-xl">
                          {formatPrice(price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* ── Summary ── */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-[12px] border border-[#e2e8f0] bg-white p-4 sm:top-28 sm:rounded-lg sm:p-8">
              <h2 className="mb-4 text-base font-bold text-[#0d1b3e] sm:mb-6 sm:text-lg">Récapitulatif</h2>

              <div className="space-y-3 border-b border-[#f1f5f9] pb-4 sm:space-y-4 sm:pb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-[#637089]">Sous-total</span>
                  <span className="font-bold text-[#0d1b3e]">{formatPrice(subtotal)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between py-4 sm:py-6">
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#0d1b3e]">Total</span>
                <span className="text-xl font-bold text-[#0d1b3e] sm:text-2xl">{formatPrice(subtotal)}</span>
              </div>

              <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                <Link href="/shop/checkout" className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-[11px] uppercase tracking-widest group/btn sm:py-4 sm:text-xs">
                  <span>Passer la commande</span>
                  <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                </Link>
                <Link href="/shop/products" className="btn-outline w-full justify-center py-3 text-[10px] uppercase tracking-widest">
                  Continuer mes achats
                </Link>
              </div>

              {/* Trust badges redesigned */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#f1f5f9] pt-4 sm:mt-8 sm:gap-4 sm:pt-6">
                {[
                  [ShieldCheck, 'Paiement 100% sécurisé', 'Cryptage SSL activé'],
                  [MapPin, 'Livraison Express Douala', 'Également disponible hors ville'],
                  [PackageCheck, 'Authenticité garantie', 'Garde-temps 100% originaux'],
                ].map(([Icon, title, desc]: any) => (
                  <div key={title} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon size={14} className="text-[#24bcb8]" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#0d1b3e] leading-tight mb-0.5">{title}</p>
                      <p className="text-[10px] text-[#94a3b8] leading-tight">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
