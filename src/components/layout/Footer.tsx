import Image from 'next/image'
import Link from 'next/link'
import { ArrowUp, ChevronDown } from 'lucide-react'

import { CONTACT } from '@/lib/contact'
import MapPinCheckMotionIcon from '@/components/lottie/MapPinCheckMotionIcon'
import MessageCircleMotionIcon from '@/components/lottie/MessageCircleMotionIcon'
import MailMotionIcon from '@/components/lottie/MailMotionIcon'
import FooterLeadForm from '@/components/layout/FooterLeadForm'

const PRIMARY_LOGO_SRC = '/logo/default-monochrome.svg'

const footerColumns = [
  {
    title: 'Boutique',
    links: [
      ['Montres Homme', '/catalogue?categorie=montres-homme'],
      ['Montres Femme', '/catalogue?categorie=montres-femme'],
      ['Montres Enfant', '/catalogue?categorie=montres-enfant'],
      ['Bijoux', '/catalogue?categorie=bijoux'],
      ['Accessoires', '/catalogue?categorie=accessoires'],
      ['Nouveautes', '/catalogue?sort=newest'],
    ],
  },
  {
    title: 'Mon compte',
    links: [
      ['Connexion', '/auth/connexion'],
      ['Creer un compte', '/auth/register'],
      ['Mes commandes', '/shop/orders'],
      ['Mes favoris', '/shop/wishlist'],
      ['Mon panier', '/shop/cart'],
    ],
  },
  {
    title: 'Aide & infos',
    links: [
      ['Politique de confidentialite', '/politique-confidentialite'],
      ['Livraison', '/shop/checkout'],
      ['Support client', '/shop/profile'],
      ['Catalogue', '/catalogue'],
      ['Club Le Cadran', CONTACT.whatsappClubUrl],
    ],
  },
] as const

export default function Footer() {
  return (
    <footer
      className="border-t border-[#dfe6f2] bg-white text-[#1d2850]"
      style={{ fontFamily: 'var(--font-dm)' }}
    >
      <div className="border-b border-[#e7edf5] bg-[#f7fafc]" />

      <div className="mx-auto max-w-[1320px] px-1.5 py-8 sm:px-6 lg:hidden">
        <div className="overflow-hidden rounded-[14px] bg-white shadow-[0_20px_40px_rgba(13,27,62,0.08)]">
          <div className="border-b border-[#edf2f7] px-5 py-5">
            <div className="space-y-3">
              <Link href="/" className="inline-flex items-center">
                <span className="relative inline-flex h-10 w-[138px] shrink-0 overflow-hidden sm:h-11 sm:w-[154px]">
                  <Image
                    src={PRIMARY_LOGO_SRC}
                    alt="Le Cadran"
                    fill
                    className="object-contain object-left"
                    sizes="(max-width: 640px) 138px, 154px"
                    quality={100}
                  />
                </span>
              </Link>
              <p className="text-[12px] leading-5 text-[#5a6782]">
                Montres, bijoux et accessoires penses pour un achat plus simple.
              </p>
            </div>
          </div>

          <div className="px-5 py-2">
            {footerColumns.map((column) => (
              <details
                key={column.title}
                className="group border-b border-[#edf2f7] last:border-b-0"
                // open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="text-[1.05rem] font-extrabold text-[#10214a]">{column.title}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d6deea] text-[#0d1b3e] transition-transform group-open:rotate-180">
                    <ChevronDown size={16} />
                  </span>
                </summary>

                <div className="space-y-3 pb-4 pl-1">
                  {column.links.map(([label, href]) =>
                    href.startsWith('http') ? (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-[15px] text-[#46546f] transition-colors hover:text-[#0f8f85]"
                      >
                        {label}
                      </a>
                    ) : (
                      <Link
                        key={label}
                        href={href}
                        className="block text-[15px] text-[#46546f] transition-colors hover:text-[#0f8f85]"
                      >
                        {label}
                      </Link>
                    )
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-[14px] bg-[#10214a] text-white shadow-[0_20px_40px_rgba(13,27,62,0.12)]">
          <div className="px-5 py-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#f5d000]">
              Restez connectes
            </p>
            <h4 className="mt-2 text-[1.85rem] font-extrabold leading-tight">
              Besoin d aide ou d inspiration ?
            </h4>
            <p className="mt-2 text-[15px] leading-7 text-white/82">
              Retrouvez nos nouveautes, le support WhatsApp et les acces rapides du site dans un seul espace plus propre.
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
              <a
                href={CONTACT.whatsappClubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-[10px] border border-white/16 bg-white/8 px-4 py-3 text-sm font-extrabold text-white"
              >
                Club
              </a>
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div className="space-y-2 text-sm text-white/84">
                <a
                  href={`https://wa.me/${CONTACT.whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2"
                >
                  <MessageCircleMotionIcon className="h-4 w-4 text-current" size={16} />
                  {CONTACT.whatsappDisplay}
                </a>
                <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2">
                  <MailMotionIcon className="h-4 w-4 text-current" size={16} />
                  {CONTACT.email}
                </a>
                <div className="flex items-center gap-2">
                  <MapPinCheckMotionIcon className="h-4 w-4 text-current" size={16} />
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

        <p className="mt-4 text-center text-xs text-[#65718a]">
          Copyright {new Date().getFullYear()} Le Cadran. Tous droits reserves.
        </p>
      </div>

      <div className="mx-auto hidden max-w-[1320px] gap-10 px-4 py-10 sm:px-6 lg:grid lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center">
            <span className="relative inline-flex h-12 w-[168px] shrink-0 overflow-hidden xl:h-14 xl:w-[184px]">
              <Image
                src={PRIMARY_LOGO_SRC}
                alt="Le Cadran"
                fill
                className="object-contain object-left"
                sizes="(max-width: 1280px) 168px, 184px"
                quality={100}
              />
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-[#55627a]">
            Horlogerie, bijoux et accessoires premium penses pour une navigation marchande claire, rassurante et rapide.
          </p>

          <div className="mt-5 space-y-3 text-sm text-[#45526b]">
            <a
              href={`https://wa.me/${CONTACT.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-3 transition-colors hover:text-[#0f8f85]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#ecfffd] text-[#0f8f85]">
                <MessageCircleMotionIcon className="h-4 w-4 text-current" size={16} />
              </span>
              {CONTACT.whatsappDisplay}
            </a>
            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-3 transition-colors hover:text-[#0f8f85]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f7fb] text-[#0d1b3e]">
                <MailMotionIcon className="h-4 w-4 text-current" size={16} />
              </span>
              {CONTACT.email}
            </a>
            <div className="inline-flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f7fb] text-[#0d1b3e]">
                <MapPinCheckMotionIcon className="h-4 w-4 text-current" size={16} />
              </span>
              Douala, Cameroun
            </div>
          </div>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title}>
            <h4 className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#0d1b3e]">
              {column.title}
            </h4>
            <div className="mt-4 space-y-3">
              {column.links.map(([label, href]) =>
                href.startsWith('http') ? (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm text-[#55627a] transition-colors hover:text-[#0f8f85]"
                  >
                    {label}
                  </a>
                ) : (
                  <Link
                    key={label}
                    href={href}
                    className="block text-sm text-[#55627a] transition-colors hover:text-[#0f8f85]"
                  >
                    {label}
                  </Link>
                )
              )}
            </div>
          </div>
        ))}

        <div className="lg:col-start-3 lg:col-span-2 lg:-mt-16">
          <FooterLeadForm />
        </div>
      </div>

      {/* <div className="hidden border-t border-[#e7edf5] lg:block">
        <div className="mx-auto grid max-w-[1320px] gap-4 px-4 py-6 sm:px-6 xl:grid-cols-[1.15fr_1.15fr_1fr_auto]">
          <a
            href={`https://wa.me/${CONTACT.whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center gap-3 rounded-[14px] border border-[#dfe6f2] bg-[#f8fbff] px-4 py-4 transition-colors hover:border-[#c9d8ec] hover:bg-white"
          >
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ecfffd] text-[#0f8f85]">
              <MessageCircleMotionIcon className="h-[18px] w-[18px] text-current" size={18} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#24bcb8]">Support rapide</p>
              <p className="mt-1 text-sm font-semibold text-[#0d1b3e]">{CONTACT.whatsappDisplay}</p>
              <p className="mt-1 text-xs leading-5 text-[#64748b]">
                Conseil produit et suivi de commande en direct.
              </p>
            </div>
          </a>

          <a
            href={`mailto:${CONTACT.email}`}
            className="group flex items-center gap-3 rounded-[14px] border border-[#dfe6f2] bg-[#f8fbff] px-4 py-4 transition-colors hover:border-[#c9d8ec] hover:bg-white"
          >
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f3f7fb] text-[#0d1b3e]">
              <MailMotionIcon className="h-[18px] w-[18px] text-current" size={18} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#24bcb8]">Contact email</p>
              <p className="mt-1 text-sm font-semibold text-[#0d1b3e]">{CONTACT.email}</p>
              <p className="mt-1 text-xs leading-5 text-[#64748b]">
                Demandes de devis, SAV et informations boutique.
              </p>
            </div>
          </a>

          <div className="rounded-[14px] border border-[#dfe6f2] bg-[linear-gradient(135deg,#0d1b3e_0%,#173567_100%)] px-5 py-4 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#f5d000]">Le Cadran</p>
            <p className="mt-2 text-lg font-bold leading-tight">Douala, Cameroun</p>
            <div className="mt-3 inline-flex items-center gap-2 text-sm text-white/82">
              <MapPinCheckMotionIcon className="h-4 w-4 text-current" size={16} />
              Livraison et accompagnement premium
            </div>
          </div>

          <a
            href="#"
            className="inline-flex h-[60px] w-[60px] items-center justify-center self-center rounded-full border border-[#dfe6f2] bg-white text-[#0d1b3e] shadow-[0_10px_22px_rgba(13,27,62,0.08)] transition-colors hover:border-[#24bcb8] hover:text-[#0f8f85]"
            aria-label="Retour en haut"
          >
            <ArrowUp size={22} />
          </a>
        </div>

        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-1.5 py-5 text-xs text-[#65718a] sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>Copyright {new Date().getFullYear()} Le Cadran. Tous droits reserves.</p>
        </div>
      </div> */}
    </footer>
  )
}
