import Image from 'next/image'
import Link from 'next/link'
import { ArrowUp, ChevronDown, Mail, MapPin, MessageCircleMore } from 'lucide-react'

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

      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:hidden">
        <div className="overflow-hidden rounded-[14px] bg-white shadow-[0_20px_40px_rgba(13,27,62,0.08)]">
          <div className="border-b border-[#edf2f7] px-5 py-5">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="relative h-11 w-11 overflow-hidden rounded-[10px] bg-white">
                <Image
                  src="/images/logo.png"
                  alt="Le Cadran"
                  fill
                  className="object-cover"
                  sizes="44px"
                  quality={100}
                />
              </span>
              <div>
                <p className="font-playfair text-2xl font-bold tracking-[0.04em] text-[#0d1b3e]">Le Cadran</p>
                <p className="text-[12px] leading-5 text-[#5a6782]">Montres, bijoux et accessoires pensés pour un achat plus simple.</p>
              </div>
            </Link>
          </div>

          <div className="px-5 py-2">
            {footerColumns.map((column, index) => (
              <details
                key={column.title}
                className="group border-b border-[#edf2f7] last:border-b-0"
                open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="text-[1.05rem] font-extrabold text-[#10214a]">{column.title}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d6deea] text-[#0d1b3e] transition-transform group-open:rotate-180">
                    <ChevronDown size={16} />
                  </span>
                </summary>

                <div className="space-y-3 pb-4 pl-1">
                  {column.links.map(([label, href]) => (
                    <Link
                      key={label}
                      href={href}
                      className="block text-[15px] text-[#46546f] transition-colors hover:text-[#0f8f85]"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-[14px] bg-[#10214a] text-white shadow-[0_20px_40px_rgba(13,27,62,0.12)]">
          <div className="px-5 py-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#f5d000]">Restez connectés</p>
            <h4 className="mt-2 text-[1.85rem] font-extrabold leading-tight">Besoin d’aide ou d’inspiration&nbsp;?</h4>
            <p className="mt-2 text-[15px] leading-7 text-white/82">
              Retrouvez nos nouveautés, le support WhatsApp et les accès rapides du site dans un seul espace plus propre.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/${CONTACT.whatsappDigits}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-[10px] bg-[#f5d000] px-4 py-3 text-sm font-extrabold text-[#0d1b3e]"
              >
                WhatsApp
              </a>
              <a
                href={`mailto:${CONTACT.email}`}
                className="inline-flex items-center justify-center rounded-[10px] border border-white/16 bg-white/8 px-4 py-3 text-sm font-extrabold text-white"
              >
                E-mail
              </a>
              <Link
                href="/catalogue"
                className="inline-flex items-center justify-center rounded-[10px] border border-white/16 bg-white/8 px-4 py-3 text-sm font-extrabold text-white"
              >
                Catalogue
              </Link>
              <Link
                href="/shop/club"
                className="inline-flex items-center justify-center rounded-[10px] border border-white/16 bg-white/8 px-4 py-3 text-sm font-extrabold text-white"
              >
                Club
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#ffd3bb] bg-[#fff4ec] px-3 py-1 font-bold text-[#ff7900]">Orange Money</span>
              <span className="rounded-full border border-[#ffea97] bg-[#fff9db] px-3 py-1 font-bold text-[#9a7a00]">MTN MoMo</span>
              <span className="rounded-full border border-white/16 bg-white/8 px-3 py-1 font-bold text-white">VISA</span>
              <span className="rounded-full border border-white/16 bg-white/8 px-3 py-1 font-bold text-white">Mastercard</span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div className="space-y-2 text-sm text-white/84">
                <a
                  href={`https://wa.me/${CONTACT.whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2"
                >
                  <MessageCircleMore size={16} />
                  {CONTACT.whatsappDisplay}
                </a>
                <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2">
                  <Mail size={16} />
                  {CONTACT.email}
                </a>
                <div className="flex items-center gap-2">
                  <MapPin size={16} />
                  Douala, Cameroun
                </div>
              </div>

              <a
                href="#"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0d1b3e] shadow-[0_10px_20px_rgba(0,0,0,0.16)]"
                aria-label="Retour en haut"
              >
                <ArrowUp size={22} />
              </a>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-[#65718a]">© {new Date().getFullYear()} Le Cadran. Tous droits réservés.</p>
      </div>

      <div className="mx-auto hidden max-w-[1320px] gap-10 px-4 py-10 sm:px-6 lg:grid lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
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

      <div className="hidden border-t border-[#e7edf5] lg:block">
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
