import Link from 'next/link'
import { Mail, MapPin, MessageCircleMore, ShieldCheck, Truck } from 'lucide-react'

import { CONTACT } from '@/lib/contact'

const reassuranceItems = [
  {
    icon: Truck,
    title: 'Livraison fiable',
    description: 'Douala, Yaoundé et grandes villes',
    iconTone: 'bg-[#ecfffd] text-[#0f8f85]',
  },
  {
    icon: ShieldCheck,
    title: 'Pièces authentifiées',
    description: 'Sélectionnées et vérifiées avant expédition',
    iconTone: 'bg-[#f4f7fb] text-[#0d1b3e]',
  },
  {
    icon: MessageCircleMore,
    title: 'Conseil réactif',
    description: `Réponse rapide au ${CONTACT.whatsappDisplay}`,
    iconTone: 'bg-[#fff7ec] text-[#ff7900]',
  },
]

const footerColumns = [
  {
    title: 'Boutique',
    links: [
      ['Montres Homme', '/catalogue?categorie=montres-homme'],
      ['Montres Femme', '/catalogue?categorie=montres-femme'],
      ['Montres Enfant', '/catalogue?categorie=montres-enfant'],
      ['Bijoux', '/catalogue?categorie=bijoux'],
      ['Accessoires', '/catalogue?categorie=accessoires'],
      ['Nouveautés', '/catalogue?sort=newest'],
    ],
  },
  {
    title: 'Mon compte',
    links: [
      ['Connexion', '/auth/connexion'],
      ['Créer un compte', '/auth/register'],
      ['Mes commandes', '/shop/orders'],
      ['Mes favoris', '/shop/wishlist'],
      ['Mon panier', '/shop/cart'],
    ],
  },
  {
    title: 'Aide & infos',
    links: [
      ['Politique de confidentialité', '/politique-confidentialite'],
      ['Livraison', '/shop/checkout'],
      ['Support client', '/shop/profile'],
      ['Catalogue', '/catalogue'],
      ['Club Le Cadran', '/shop/club'],
    ],
  },
]

const contactItems = [
  {
    icon: MessageCircleMore,
    label: CONTACT.whatsappDisplay,
    href: `https://wa.me/${CONTACT.whatsappDigits}`,
    external: true,
    tone: 'bg-[#ecfffd] text-[#0f8f85]',
  },
  {
    icon: Mail,
    label: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
    external: false,
    tone: 'bg-[#f4f7fb] text-[#0d1b3e]',
  },
  {
    icon: MapPin,
    label: 'Douala, Cameroun',
    href: null,
    external: false,
    tone: 'bg-[#f4f7fb] text-[#0d1b3e]',
  },
]

const paymentBadges = [
  { label: 'Orange Money', className: 'border-[#ffd3bb] bg-[#fff4ec] text-[#ff7900]' },
  { label: 'MTN MoMo', className: 'border-[#ffea97] bg-[#fff9db] text-[#9a7a00]' },
  { label: 'VISA', className: 'border-[#dfe6f2] bg-[#f8fafc] text-[#0d1b3e]' },
  { label: 'Mastercard', className: 'border-[#dfe6f2] bg-[#f8fafc] text-[#0d1b3e]' },
]

export default function Footer() {
  return (
    <footer className="border-t border-[#dfe6f2] bg-white text-[#1d2850]" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="border-b border-[#e7edf5] bg-[#f7fafc]">
        <div className="mx-auto grid max-w-[1320px] gap-2.5 px-4 py-4 sm:px-6 md:grid-cols-3 md:gap-3">
          {reassuranceItems.map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3.5">
              <span className={`mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-full ${item.iconTone}`}>
                <item.icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0d1b3e]">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-[#6a768f]">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1320px] gap-4 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1.3fr_1fr_1fr_1fr] lg:gap-10 lg:py-10">
        <div className="rounded-[18px] border border-[#e7edf5] bg-[#fbfcfe] p-4 sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
          <Link href="/" className="inline-flex items-center">
            <span className="font-playfair text-2xl font-bold tracking-[0.12em] text-[#0d1b3e] uppercase leading-none">
              Le Cadran
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-[#55627a]">
            Horlogerie, bijoux et accessoires premium pensés pour une navigation marchande claire, rassurante et rapide.
          </p>

          <div className="mt-5 space-y-2.5 text-sm text-[#45526b]">
            {contactItems.map((item) => {
              const content = (
                <>
                  <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${item.tone}`}>
                    <item.icon size={16} />
                  </span>
                  <span className="min-w-0 break-words">{item.label}</span>
                </>
              )

              if (!item.href) {
                return (
                  <div key={item.label} className="flex items-center gap-3 rounded-[12px] border border-[#edf2f7] bg-white px-3 py-3">
                    {content}
                  </div>
                )
              }

              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noreferrer' : undefined}
                  className="flex items-center gap-3 rounded-[12px] border border-[#edf2f7] bg-white px-3 py-3 transition-colors hover:border-[#d5e6e4] hover:text-[#0f8f85]"
                >
                  {content}
                </a>
              )
            })}
          </div>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title} className="rounded-[18px] border border-[#e7edf5] bg-[#fbfcfe] p-4 sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
            <h4 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0d1b3e] sm:text-sm">{column.title}</h4>
            <div className="mt-3 grid gap-2 sm:mt-4 sm:space-y-0">
              {column.links.map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  className="block rounded-[10px] px-2 py-2 text-sm text-[#55627a] transition-colors hover:bg-white hover:text-[#0f8f85] lg:rounded-none lg:px-0 lg:py-0 lg:hover:bg-transparent"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[#e7edf5]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 py-5 text-xs text-[#65718a] sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="order-2 md:order-1">
            <p>© {new Date().getFullYear()} Le Cadran. Tous droits réservés.</p>
          </div>
          <div className="order-1 flex flex-wrap items-center gap-2 md:order-2 md:justify-end">
            {paymentBadges.map((badge) => (
              <span key={badge.label} className={`rounded-full border px-3 py-1 font-bold ${badge.className}`}>
                {badge.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
