'use client'

export const dynamic = 'force-dynamic'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useCart } from '@/hooks/useCart'
import { formatPrice, getProductMainImage } from '@/lib/utils'
import toast from 'react-hot-toast'
import { CreditCard, Package, Check, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import HandCoinsMotionIcon from '@/components/lottie/HandCoinsMotionIcon'
import WatchLoader from '@/components/lottie/WatchLoader'
import WalletMotionIcon from '@/components/lottie/WalletMotionIcon'
import PhoneInput from '@/components/ui/PhoneInput'
import GoogleRedirectOverlay from '@/components/auth/GoogleRedirectOverlay'
import OrderSuccessCelebration from '@/components/orders/OrderSuccessCelebration'

interface AddressForm {
  fullName: string
  phone:    string
  street:   string
  city:     string
  district: string
}

const MOBILE_MONEY_MIN_AMOUNT_XAF = 5
const ORDER_SUCCESS_REDIRECT_DELAY_MS = 1650

export default function CheckoutPage() {
  const router  = useRouter()
  const { data: session, status } = useSession()
  const { items, subtotal, itemCount, isLoading: cartLoading, hasLoaded, load } = useCart()

  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY')
  const [mobilePhone,   setMobilePhone]   = useState('')
  const [shippingPhoneError, setShippingPhoneError] = useState('')
  const [mobilePhoneError, setMobilePhoneError] = useState('')
  const [shippingRequested, setShippingRequested] = useState(false)
  const [address,       setAddress]       = useState<AddressForm>({
    fullName: session?.user?.name ?? '',
    phone:    '',
    street:   '',
    city:     'Douala',
    district: '',
  })
  const notes = ''
  const [isLoading, setIsLoading] = useState(false)
  const [isPaymentRedirecting, setIsPaymentRedirecting] = useState(false)
  const [orderRedirectUrl, setOrderRedirectUrl] = useState<string | null>(null)
  const [showOrderCelebration, setShowOrderCelebration] = useState(false)
  const [hoveredPaymentMethod, setHoveredPaymentMethod] = useState<string | null>(null)
  const [animatedPaymentMethod, setAnimatedPaymentMethod] = useState<string | null>(null)
  const [confirmHovered, setConfirmHovered] = useState(false)
  const paymentAnimationResetRef = useRef<number | null>(null)
  const total = subtotal

  useEffect(() => {
    if (!hasLoaded) void load()
  }, [hasLoaded, load])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/auth/connexion?callbackUrl=/shop/checkout')
    }
  }, [router, status])

  useEffect(() => {
    if (!orderRedirectUrl || !showOrderCelebration) {
      return
    }

    const timeout = window.setTimeout(() => {
      router.replace(orderRedirectUrl)
    }, ORDER_SUCCESS_REDIRECT_DELAY_MS)

    return () => {
      window.clearTimeout(timeout)
    }
  }, [orderRedirectUrl, router, showOrderCelebration])

  useEffect(() => {
    return () => {
      if (paymentAnimationResetRef.current !== null) {
        window.clearTimeout(paymentAnimationResetRef.current)
      }
    }
  }, [])

  if (status === 'loading' || status === 'unauthenticated' || cartLoading || !hasLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb] px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#d7deec] bg-white shadow-[0_18px_45px_rgba(13,27,62,0.08)]">
            <WatchLoader className="h-16 w-16" />
          </div>
          <p className="text-sm text-[#637089]">Preparation de votre commande...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }
  if (!itemCount && !orderRedirectUrl) {
    router.replace('/shop/cart')
    return null
  }

  const syncClientCartAfterOrder = () => {
    useCart.setState((state) => ({
      ...state,
      items: [],
      subtotal: 0,
      itemCount: 0,
      isOpen: false,
      isLoading: false,
      hasLoaded: true,
    }))
  }

  const handleSubmit = async () => {
    const selectedPayment = PAYMENT_OPTIONS.find((method) => method.id === paymentMethod)

    if (!selectedPayment?.available) {
      toast.error('Ce moyen de paiement n’est pas encore disponible.')
      return
    }

    if (shippingRequested && (!address.fullName || !address.phone || !address.street)) {
      toast.error('Veuillez remplir tous les champs obligatoires pour la livraison')
      return
    }

    if (shippingRequested && address.phone && shippingPhoneError) {
      toast.error(shippingPhoneError)
      return
    }

    if (['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod) && !mobilePhone) {
      toast.error('Veuillez saisir votre numéro Mobile Money')
      return
    }

    if (['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod) && mobilePhoneError) {
      toast.error(mobilePhoneError)
      return
    }

    if (['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod) && total < MOBILE_MONEY_MIN_AMOUNT_XAF) {
      toast.error(`Le montant minimum pour un paiement mobile est de ${MOBILE_MONEY_MIN_AMOUNT_XAF} FCFA.`)
      return
    }

    setIsLoading(true)
    setIsPaymentRedirecting(['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod))
    try {
      const orderRes = await fetch('/api/orders', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          notes,
          newAddress: shippingRequested ? { ...address, label: 'Livraison', isDefault: true } : null,
        }),
      })
      if (!orderRes.ok) {
        const err = await orderRes.json()
        throw new Error(err.error || 'Erreur création commande')
      }
      const order = await orderRes.json()

      if (['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod)) {
        const provider = paymentMethod === 'ORANGE_MONEY' ? 'ORANGE_CM' : 'MTN_CM'
        const payRes = await fetch('/api/payment/mobile-money', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: order.id,
            provider,
            phone:   mobilePhone,
          }),
        })
        const payData = await payRes.json()

        if (payData.redirectUrl) {
          window.location.href = payData.redirectUrl
          return
        }

        if (payData.success) {
          setShowOrderCelebration(true)
          setOrderRedirectUrl(`/shop/orders/${order.id}?ref=${payData.reference}`)
          return
        }
        throw new Error(payData.error || payData.message || 'Erreur paiement')
      }

      setShowOrderCelebration(true)
      setOrderRedirectUrl(`/shop/orders/${order.id}`)
      syncClientCartAfterOrder()
      toast.success('Commande confirmée !')
    } catch (err: any) {
      setIsPaymentRedirecting(false)
      toast.error(err.message || 'Une erreur est survenue')
    } finally {
      setIsLoading(false)
      if (!['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod)) {
        setIsPaymentRedirecting(false)
      }
    }
  }

  const PAYMENT_OPTIONS = [
    {
      id: 'ORANGE_MONEY',
      label: 'Orange Money',
      available: true,
      phone: true,
      icon: (
        <Image
          src="/images/payments/orange-money.svg"
          alt="Logo Orange Money"
          width={110}
          height={56}
          className="h-12 w-auto rounded-[10px] object-contain sm:h-14"
        />
      ),
    },
    {
      id: 'MTN_MONEY',
      label: 'MTN MoMo',
      available: true,
      phone: true,
      icon: (
        <Image
          src="/images/payments/mtn-mobile-money.svg"
          alt="Logo MTN Mobile Money"
          width={110}
          height={56}
          className="h-12 w-auto rounded-[10px] object-contain sm:h-14"
        />
      ),
    },
    {
      id: 'CASH_ON_DELIVERY',
      label: 'Paiement Espèces',
      available: true,
      phone: false,
      icon: (
        <span className="flex items-center justify-center bg-[#f8fafc] text-[#637089] text-[9px] uppercase font-bold px-2 py-0.5 rounded-sm border border-[#e2e8f0] h-5">
          Cash
        </span>
      ),
    }
  ]

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-16 pt-18 sm:pb-20 sm:pt-24">
      <OrderSuccessCelebration open={showOrderCelebration} />
      <GoogleRedirectOverlay open={isPaymentRedirecting} phase="redirecting" />
      <div className="mx-auto max-w-5xl px-3 sm:px-4 md:px-8">

        <div className="py-5 sm:py-8">
          <p className="page-kicker mb-2">Checkout</p>
          <h1 className="text-[1.8rem] font-bold leading-tight text-[#0d1b3e] sm:page-title">Ma commande</h1>
          <div className="mt-3 h-0.5 w-10 bg-gradient-to-r from-transparent via-[#24bcb8] to-transparent sm:mt-4 sm:w-12" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-3">

          {/* ── Form ── */}
          <div className="space-y-4 sm:space-y-5 lg:col-span-2">

            <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-[12px] border border-[#e2e8f0] bg-white p-4 sm:top-28 sm:rounded-lg sm:p-6">
              <h2 className="mb-4 text-base font-bold text-[#0d1b3e] sm:mb-5">Résumé</h2>

              <div className="space-y-3 border-b border-[#f1f5f9] pb-4">
                {items.slice(0, 3).map((item) => {
                  const image = getProductMainImage(item.product)
                  const itemPrice = item.variant?.price ?? item.product.price

                  return (
                    <div key={item.id} className="flex items-center gap-3 text-xs">
                      <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border border-[#f1f5f9] bg-white">
                        <Image
                          src={image}
                          alt={item.product.name}
                          fill
                          className="object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <p className="text-[#0d1b3e] font-bold truncate leading-snug">
                            {item.product.name}
                          </p>
                          <span className="text-[#0d1b3e] font-bold whitespace-nowrap">
                            {formatPrice(itemPrice * item.quantity)}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#637089] mt-0.5">
                          Quantité: {item.quantity} 
                          {item.variant && ` • ${item.variant.name}: ${item.variant.value}`}
                        </p>
                      </div>
                    </div>
                  )
                })}
                {items.length > 3 && (
                  <p className="text-[10px] text-[#94a3b8] italic">+{items.length - 3} article(s) supplémentaire(s)</p>
                )}
              </div>

              <div className="space-y-2 py-4 border-b border-[#f1f5f9]">
                <div className="flex justify-between text-xs">
                  <span className="text-[#637089]">Sous-total</span>
                  <span className="text-[#0d1b3e] font-medium">{formatPrice(subtotal)}</span>
                </div>
              </div>
 
               <div className="flex items-center justify-between py-4 sm:py-5">
                 <span className="text-[10px] tracking-widest uppercase text-[#0d1b3e] font-bold">Total</span>
                 <span className="text-xl font-bold text-[#0d1b3e] sm:text-2xl">{formatPrice(total)}</span>
               </div>

              <button
                onClick={handleSubmit}
                disabled={isLoading}
                onMouseEnter={() => setConfirmHovered(true)}
                onMouseLeave={() => setConfirmHovered(false)}
                onFocus={() => setConfirmHovered(true)}
                onBlur={() => setConfirmHovered(false)}
                className="btn-gold w-full justify-center py-3.5 text-[11px] uppercase tracking-widest sm:py-4 sm:text-xs"
              >
                {isLoading ? (
                  <WatchLoader className="h-5 w-5" />
                ) : (
                  <>
                    <WalletMotionIcon
                      active={confirmHovered}
                      className="h-5 w-5"
                      size={20}
                    />
                    Confirmer la commande
                  </>
                )}
              </button>

              <div className="mt-5 flex items-center justify-center gap-2 text-[#94a3b8] sm:mt-6">
                <Shield size={14} />
                <span className="text-[10px] uppercase tracking-widest font-bold">Paiement 100% sécurisé</span>
              </div>
            </div>
          </div>

            {/* Step 1 : Livraison Option */}
            <div className="rounded-[12px] border border-[#e2e8f0] bg-white p-4 sm:rounded-lg sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0d1b3e] sm:mb-5">
                <Package size={18} className="text-[#24bcb8]" />
                Mode d'obtention
              </h2>

              <label className={cn(
                'mb-4 flex items-start gap-3 rounded-lg border p-3.5 transition-all cursor-pointer sm:items-center sm:gap-4 sm:p-4',
                shippingRequested ? 'border-[#24bcb8] bg-[#effdfc]' : 'border-[#e2e8f0] bg-[#fafbfc]'
              )}>
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                  shippingRequested ? "border-[#24bcb8] bg-[#24bcb8]" : "border-[#cbd5e1] bg-white"
                )}>
                  {shippingRequested && <Check size={12} className="text-white" />}
                </div>
                <input 
                  type="checkbox" 
                  checked={shippingRequested} 
                  onChange={(e) => setShippingRequested(e.target.checked)}
                  className="hidden"
                />
                <div className="flex-1">
                  <p className="text-[13px] font-bold text-[#0d1b3e] sm:text-sm">Bénéficier de la livraison</p>
                  <p className="text-xs text-[#637089]">Expédition rapide à domicile ou au bureau.</p>
                </div>
              </label>

              {!shippingRequested && (
                <div className="p-4 bg-[#f8fafc] border border-dashed border-[#e2e8f0] rounded-lg text-center">
                   <p className="text-xs text-[#637089] italic">Retrait gratuit en boutique - Un conseiller vous contactera.</p>
                </div>
              )}

              {shippingRequested && (
                <div className="mt-5 animate-fade-in border-t border-[#f1f5f9] pt-5 sm:mt-6 sm:pt-6">
                  <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#24bcb8] sm:mb-5">Adresse de livraison</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    <div>
                      <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Nom complet *</label>
                      <input className="input-luxury" value={address.fullName} onChange={e => setAddress(a => ({ ...a, fullName: e.target.value }))} placeholder="Jean Dupont" />
                    </div>
                    <div>
                      <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Téléphone *</label>
                      <PhoneInput
                        value={address.phone}
                        onChange={(phone) => setAddress((current) => ({ ...current, phone }))}
                        onMetaChange={(meta) => setShippingPhoneError(meta.international && !meta.isValid ? meta.message : '')}
                        placeholder="612 34 56 78"
                        buttonClassName="input-luxury h-[50px] rounded-[12px] px-3 py-0"
                        inputClassName="input-luxury"
                        helperText={shippingPhoneError || undefined}
                        helperClassName={cn(shippingPhoneError && 'text-red-500')}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Adresse *</label>
                      <input className="input-luxury" value={address.street} onChange={e => setAddress(a => ({ ...a, street: e.target.value }))} placeholder="Rue, quartier, repères..." />
                    </div>
                    <div>
                      <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Ville *</label>
                      <input className="input-luxury" value={address.city} onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} placeholder="Douala" />
                    </div>
                    <div>
                      <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Quartier</label>
                      <input className="input-luxury" value={address.district} onChange={e => setAddress(a => ({ ...a, district: e.target.value }))} placeholder="Akwa, Bonanjo..." />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2 : Paiement */}
            <div className="rounded-[12px] border border-[#e2e8f0] bg-white p-4 sm:rounded-lg sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0d1b3e] sm:mb-5">
                <CreditCard size={18} className="text-[#24bcb8]" />
                Mode de paiement
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {PAYMENT_OPTIONS.map((method) => (
                  (() => {
                    const isCashMethod = method.id === 'CASH_ON_DELIVERY'
                    const isSelected = paymentMethod === method.id && method.available
                    const isHighlighted = hoveredPaymentMethod === method.id || isSelected

                    return (
                      <label
                        key={method.id}
                        className={cn(
                          'group relative flex items-start gap-3 rounded-lg border p-3.5 transition-all sm:items-center sm:gap-4 sm:p-4',
                          method.available
                            ? isSelected
                              ? 'cursor-pointer border-[#24bcb8] bg-[#effdfc]'
                              : 'cursor-pointer border-[#e2e8f0] hover:border-[#c3d0e4]'
                            : 'cursor-not-allowed border-[#e2e8f0] bg-[#f8fafc] opacity-55'
                        )}
                        title={method.available ? undefined : 'Pas encore disponible'}
                        onMouseEnter={() => setHoveredPaymentMethod(method.id)}
                        onMouseLeave={() => setHoveredPaymentMethod((current) => (current === method.id ? null : current))}
                      >
                        {!method.available ? (
                          <span className="pointer-events-none absolute right-3 top-3 hidden rounded-full bg-[#0d1b3e] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-sm group-hover:inline-flex">
                            Pas encore disponible
                          </span>
                        ) : null}
                        <input
                          type="radio"
                          name="payment"
                          value={method.id}
                          checked={paymentMethod === method.id}
                          onChange={() => {
                            if (!method.available) return
                            setPaymentMethod(method.id)
                            setAnimatedPaymentMethod(method.id)
                            if (paymentAnimationResetRef.current !== null) {
                              window.clearTimeout(paymentAnimationResetRef.current)
                            }
                            paymentAnimationResetRef.current = window.setTimeout(() => {
                              setAnimatedPaymentMethod((current) => (current === method.id ? null : current))
                            }, 900)
                          }}
                          disabled={!method.available}
                          className="sr-only"
                        />
                        <div className={cn(
                          'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors',
                          isSelected ? 'border-[#24bcb8]' : 'border-[#cbd5e1]'
                        )}>
                          {isSelected ? <div className="w-2.5 h-2.5 rounded-full bg-[#24bcb8]" /> : null}
                        </div>
                        <div className="flex-1">
                          <div className="mb-1 flex items-center justify-between gap-3">
                            <p className="text-[13px] font-bold text-[#0d1b3e] sm:text-sm">{method.label}</p>
                            {isCashMethod ? (
                              <div
                                className={cn(
                                  'flex h-12 w-12 items-center justify-center rounded-[14px] border transition-colors',
                                  isHighlighted
                                    ? 'border-[#24bcb8]/25 bg-[#effdfc] text-[#24bcb8]'
                                    : 'border-[#e2e8f0] bg-[#f8fafc] text-[#637089]'
                                )}
                              >
                                <HandCoinsMotionIcon
                                  className="h-5 w-5"
                                  size={20}
                                  active={
                                    hoveredPaymentMethod === method.id ||
                                    animatedPaymentMethod === method.id
                                  }
                                />
                              </div>
                            ) : method.icon}
                          </div>
                        </div>
                      </label>
                    )
                  })()
                ))}
              </div>

              {['ORANGE_MONEY', 'MTN_MONEY'].includes(paymentMethod) && (
                <div className="mt-4 pt-4 border-t border-[#f1f5f9] animate-fade-in">
                  <label className="text-[10px] tracking-widest uppercase text-[#637089] mb-2 block font-bold">Numéro MoMo/OM *</label>
                  <PhoneInput
                    value={mobilePhone}
                    onChange={setMobilePhone}
                    onMetaChange={(meta) => setMobilePhoneError(meta.international && !meta.isValid ? meta.message : '')}
                    placeholder="612 34 56 78"
                    buttonClassName="input-luxury h-[50px] rounded-[12px] px-3 py-0"
                    inputClassName="input-luxury font-mono"
                    helperText={mobilePhoneError || 'Vous recevrez une notification de confirmation sur ce numéro.'}
                    helperClassName={cn('italic', mobilePhoneError ? 'text-red-500 not-italic' : 'text-[#637089]')}
                  />
                </div>
              )}
            </div>
          </div>

          {/* ── Summary ── */}
          
        </div>
      </div>
    </div>
  )
}
