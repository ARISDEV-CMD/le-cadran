import Link from 'next/link'
import { Mail, MapPin, MessageCircleMore, ShieldCheck, Truck } from 'lucide-react'

import { CONTACT } from '@/lib/contact'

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

export default function Footer() {
  return (
    <footer className="border-t border-[#dfe6f2] bg-white text-[#1d2850]" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="border-b border-[#e7edf5] bg-[#f7fafc]">
        {/* <div className="mx-auto grid max-w-[1320px] gap-3 px-4 py-4 sm:px-6 md:grid-cols-3">
          {[
            { icon: Truck, title: 'Livraison fiable', description: 'Douala, Yaoundé et grandes villes' },
            { icon: ShieldCheck, title: 'Pièces authentifiées', description: 'Sélectionnées et vérifiées avant expédition' },
            { icon: MessageCircleMore, title: 'Conseil réactif', description: `Réponse rapide au ${CONTACT.whatsappDisplay}` },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-4">
              <span className="mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#ecfffd] text-[#0f8f85]">
                <item.icon size={18} />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0d1b3e]">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-[#6a768f]">{item.description}</p>
              </div>
            </div>
          ))}
        </div> */}
      </div>

      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center">
            <span className="font-playfair text-2xl font-bold tracking-[0.12em] text-[#0d1b3e] uppercase leading-none">
              Le Cadran
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-[#55627a]">
            Horlogerie, bijoux et accessoires premium pensés pour une navigation marchande claire, rassurante et rapide.
          </p>

          <div className="mt-5 space-y-3 text-sm text-[#45526b]">
            <a
              href={`https://wa.me/${CONTACT.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-3 transition-colors hover:text-[#0f8f85]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#ecfffd] text-[#0f8f85]">
                <MessageCircleMore size={16} />
              </span>
              {CONTACT.whatsappDisplay}
            </a>
            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-3 transition-colors hover:text-[#0f8f85]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f7fb] text-[#0d1b3e]">
                <Mail size={16} />
              </span>
              {CONTACT.email}
            </a>
            <div className="inline-flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f7fb] text-[#0d1b3e]">
                <MapPin size={16} />
              </span>
              Douala, Cameroun
            </div>
          </div>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title}>
            <h4 className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#0d1b3e]">{column.title}</h4>
            <div className="mt-4 space-y-3">
              {column.links.map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  className="block text-sm text-[#55627a] transition-colors hover:text-[#0f8f85]"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[#e7edf5]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 py-5 text-xs text-[#65718a] sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Le Cadran. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#ffd3bb] bg-[#fff4ec] px-3 py-1 font-bold text-[#ff7900]">Orange Money</span>
            <span className="rounded-full border border-[#ffea97] bg-[#fff9db] px-3 py-1 font-bold text-[#9a7a00]">MTN MoMo</span>
            <span className="rounded-full border border-[#dfe6f2] bg-[#f8fafc] px-3 py-1 font-bold text-[#0d1b3e]">VISA</span>
            <span className="rounded-full border border-[#dfe6f2] bg-[#f8fafc] px-3 py-1 font-bold text-[#0d1b3e]">Mastercard</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
