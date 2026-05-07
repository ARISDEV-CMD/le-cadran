import Link from 'next/link'
import {
  ArrowUp,
  BadgeHelp,
  CreditCard,
  Headset,
  LogIn,
  PackageCheck,
  Send,
  ShoppingBag,
  ShoppingCart,
  Truck,
  UserPlus,
} from 'lucide-react'

import { CONTACT } from '@/lib/contact'

const informationLinks = [
  ['Faq', '/shop/assistant'],
  ['Contactez-nous', `https://wa.me/${CONTACT.whatsappDigits}`],
  ['Qui sommes-nous', '/shop'],
  ['Rejoignez-nous', CONTACT.whatsappClubUrl],
  ['Politique de confidentialité', '/politique-confidentialite'],
  ['Facebook', 'https://facebook.com'],
  ['Instagram', 'https://instagram.com'],
  ['YouTube', 'https://youtube.com'],
] as const

const customerServiceLinks = [
  ['Le Cadran et vous', '/shop/club'],
  ['Politique de prépaiement', '/shop/checkout'],
  ['Mode de paiement', '/shop/checkout'],
  ['Signaler un produit', `https://wa.me/${CONTACT.whatsappDigits}`],
  ['Comment acheter sur Le Cadran', '/catalogue'],
  ['Utilisez un coupon de réduction', '/shop/cart'],
  ['Retour et remboursement', '/politique-confidentialite'],
] as const

const accountLinks = [
  ['Mon compte', '/shop/profile'],
  ['Mes commandes', '/shop/orders'],
  ['Mes adresses', '/shop/profile'],
  ['Panier', '/shop/cart'],
  ['Demande de compte vendeur', CONTACT.whatsappClubUrl],
  ['Achetez facilement', '/catalogue'],
  ['Comment devenir vendeur', CONTACT.whatsappClubUrl],
  ['Affiliation', CONTACT.whatsappClubUrl],
] as const

const serviceHighlights = [
  {
    icon: Truck,
    title: 'Livraison rapide',
    text: 'Douala et expédition nationale',
  },
  {
    icon: CreditCard,
    title: 'Plusieurs moyens de paiement',
    text: 'Cash à la livraison et Mobile Money',
  },
  {
    icon: PackageCheck,
    title: 'Retour sous 10 jours',
    text: 'Si le produit a un problème',
  },
  {
    icon: Headset,
    title: 'Service client de qualité',
    text: 'Conseil disponible sur WhatsApp',
  },
] as const

const quickActions = [
  { label: 'Mes commandes', href: '/shop/orders', icon: ShoppingBag },
  { label: 'Voir mon panier', href: '/shop/cart', icon: ShoppingCart },
  { label: 'Service client', href: `https://wa.me/${CONTACT.whatsappDigits}`, icon: BadgeHelp },
] as const

const socialLinks = [
  { label: 'Facebook', href: 'https://facebook.com', mark: 'f', className: 'bg-[#1877f2]' },
  { label: 'Instagram', href: 'https://instagram.com', mark: 'ig', className: 'bg-[#e4405f]' },
  { label: 'X', href: 'https://twitter.com', mark: 'x', className: 'bg-[#1d9bf0]' },
  { label: 'YouTube', href: 'https://youtube.com', mark: 'yt', className: 'bg-[#ff0000]' },
  { label: 'TikTok', href: 'https://tiktok.com', mark: 'tk', className: 'bg-[#111827]' },
] as const

function FooterLink({ label, href }: { label: string; href: string }) {
  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="block transition-colors hover:text-[#f5d000]">
        {label}
      </a>
    )
  }

  return (
    <Link href={href} className="block transition-colors hover:text-[#f5d000]">
      {label}
    </Link>
  )
}

export default function Footer() {
  return (
    <footer className="bg-[#0d1b3e] text-white" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="bg-[#d4af37] text-[#0d1b3e]">
        <div className="mx-auto grid max-w-[1320px] gap-7 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_200px] lg:items-center lg:py-9">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {serviceHighlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0d1b3e] shadow-[0_8px_18px_rgba(13,27,62,0.12)]">
                  <item.icon size={24} strokeWidth={1.8} />
                </span>
                <span>
                  <strong className="block text-sm font-black">{item.title}</strong>
                  <span className="mt-1 block text-sm leading-5">{item.text}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            <Link
              href="/auth/connexion"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] bg-[#0d1b3e] px-5 text-sm font-bold text-white transition-colors hover:bg-[#14295a]"
            >
              <LogIn size={17} />
              Connexion
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] bg-[#0d1b3e] px-5 text-sm font-bold text-white transition-colors hover:bg-[#14295a]"
            >
              <UserPlus size={17} />
              S'enregistrer
            </Link>
          </div>

          <div className="flex flex-wrap gap-3 lg:col-span-2 lg:justify-center">
            {quickActions.map((item) =>
              item.href.startsWith('http') ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 bg-white px-5 text-sm font-semibold text-[#0d1b3e] shadow-[0_8px_18px_rgba(13,27,62,0.08)] transition-colors hover:bg-[#f8fafc]"
                >
                  <item.icon size={17} />
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  className="inline-flex min-h-10 items-center gap-2 bg-white px-5 text-sm font-semibold text-[#0d1b3e] shadow-[0_8px_18px_rgba(13,27,62,0.08)] transition-colors hover:bg-[#f8fafc]"
                >
                  <item.icon size={17} />
                  {item.label}
                </Link>
              )
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_1.25fr_1.7fr_1.45fr] lg:py-9">
        <div>
          <h4 className="text-base font-black text-[#f5d000]">Information</h4>
          <div className="mt-3 space-y-1.5 text-sm leading-5 text-white/92">
            {informationLinks.map(([label, href]) => (
              <FooterLink key={label} label={label} href={href} />
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-base font-black text-[#f5d000]">Service client</h4>
          <div className="mt-3 space-y-1.5 text-sm leading-5 text-white/92">
            {customerServiceLinks.map(([label, href]) => (
              <FooterLink key={label} label={label} href={href} />
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-base font-black text-[#f5d000]">Mon compte</h4>
          <div className="mt-3 space-y-1.5 text-sm leading-5 text-white/92">
            {accountLinks.map(([label, href]) => (
              <FooterLink key={label} label={label} href={href} />
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-base font-black text-[#f5d000]">Newsletter</h4>
          <p className="mt-2 max-w-sm text-lg leading-7 text-white">
            Abonnez-vous à la newsletter et profitez de nos bons plans.
          </p>
          <div className="mt-3 flex max-w-sm overflow-hidden rounded-[6px] bg-white">
            <input
              type="email"
              placeholder="Entrez votre email ici ..."
              className="min-w-0 flex-1 px-3 py-2.5 text-sm text-[#0d1b3e] outline-none placeholder:text-[#8b97aa]"
              aria-label="Adresse email newsletter"
            />
            <a
              href={`mailto:${CONTACT.email}?subject=Inscription newsletter Le Cadran`}
              className="inline-flex items-center gap-1 bg-[#f5d000] px-3 text-xs font-black text-[#0d1b3e] transition-colors hover:bg-[#ffd82c]"
            >
              <Send size={13} />
              S'abonner
            </a>
          </div>

          <h4 className="mt-5 text-base font-black text-[#f5d000]">Suivez-nous</h4>
          <div className="mt-3 flex flex-wrap gap-4">
            {socialLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                aria-label={item.label}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[6px] px-2 text-xs font-black uppercase text-white shadow-[0_8px_18px_rgba(0,0,0,0.16)] ${item.className}`}
              >
                {item.mark}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 pb-5 text-sm text-white sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-center lg:text-left">
          Copyright © {new Date().getFullYear()} Le Cadran Cameroun. Tous droits réservés.
        </p>
        <a
          href="#"
          className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#0d1b3e] bg-white text-[#0d1b3e] shadow-[0_8px_18px_rgba(0,0,0,0.2)] transition-colors hover:bg-[#f5d000] lg:mx-0"
          aria-label="Retour en haut"
        >
          <ArrowUp size={25} strokeWidth={3} />
        </a>
      </div>
    </footer>
  )
}
