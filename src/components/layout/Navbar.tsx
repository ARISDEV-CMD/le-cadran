'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  ChevronRight,
  Headphones,
  Minus,
  Plus,
  Search,
} from 'lucide-react'

import BellRingMotionIcon from '@/components/lottie/BellRingMotionIcon'
import EcommerceCartHoverLottieIcon from '@/components/lottie/EcommerceCartHoverLottieIcon'
import HeartMotionIcon from '@/components/lottie/HeartMotionIcon'
import MenuNavLottieIcon from '@/components/lottie/MenuNavLottieIcon'
import PlusMotionIcon from '@/components/lottie/PlusMotionIcon'
import UserRoundCogMotionIcon from '@/components/lottie/UserRoundCogMotionIcon'
import UserRoundMotionIcon from '@/components/lottie/UserRoundMotionIcon'
import NotificationBell from '@/components/notifications/NotificationBell'
import SearchOverlay from '@/components/search/SearchOverlay'
import { CONTACT } from '@/lib/contact'
import { useCart } from '@/hooks/useCart'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/lib/utils'


type NavCategoryNode = {
  id: string
  name: string
  slug: string
  children?: NavCategoryNode[]
}

const FALLBACK_CATEGORY_ROOTS: NavCategoryNode[] = [
  { id: 'montres', name: 'Montres', slug: 'montres', children: [] },
  { id: 'bijoux', name: 'Bijoux', slug: 'bijoux', children: [] },
  { id: 'accessoires', name: 'Accessoires', slug: 'accessoires', children: [] },
]

const UTILITY_LINKS = [
  { label: 'Le Cadran Days', href: '/catalogue?featured=true' },
  { label: 'Nouveautés', href: '/catalogue?sort=newest' },
  { label: 'Conseils', href: '/catalogue?featured=true#editorial' },
]

const SEASONAL_PROMO_MESSAGE =
  '✨ Fête de Pâques : idées cadeaux, montres et bijoux à offrir • Sélections exclusives • Découvrez nos plus belles offres ✨'
const PRIMARY_LOGO_SRC = '/logo/default-monochrome.svg'
const MEGA_MENU_WATCH_IMAGE = '/images/banair/category_mega-menu.png'
const MEGA_MENU_JEWELRY_IMAGE = '/images/banair/category_mega-menu_chaine.jpg'
const DESKTOP_PROMO_MESSAGE =
  "L'élégance au rendez-vous - Montres d'exception - Bijoux raffinés - Pièces choisies avec soin -"

function categoryHref(slug: string) {
  const params = new URLSearchParams()
  params.set('categorie', slug)
  params.set('page', '1')
  return `/catalogue?${params.toString()}`
}

function countLeaves(node: NavCategoryNode): number {
  if (!node.children?.length) return 1
  return node.children.reduce((total, child) => total + countLeaves(child), 0)
}

function getCategoryCardTeaser(node: NavCategoryNode) {
  const childNames = (node.children || []).slice(0, 3).map((child) => child.name)

  if (childNames.length > 0) {
    return `${childNames.join(', ')}…`
  }

  return `Découvrez les références de ${node.name.toLowerCase()} et ouvrez la catégorie pour voir la suite.`
}

function NavbarCartTrigger({
  cartBadgeCount,
  onClick,
}: {
  cartBadgeCount: number
  onClick: () => void
}) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
      className="inline-flex h-12 min-w-[50px] items-center justify-center gap-2 rounded-[12px] px-3 text-sm font-bold text-white transition-colors hover:bg-white/6 sm:h-9 sm:rounded-[8px] sm:px-2.5 sm:text-xs"
      aria-label="Panier"
    >
      <div className="relative inline-flex items-center justify-center">
        <EcommerceCartHoverLottieIcon
          active={isHovered}
          className="h-5 w-5 sm:h-4 sm:w-4"
        />
        {cartBadgeCount > 0 ? (
          <span className="absolute -right-2 -top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#1ecfc4] px-1 text-[10px] font-black text-[#0d1b3e]">
            {cartBadgeCount > 9 ? '9+' : cartBadgeCount}
          </span>
        ) : null}
      </div>
      <span className="hidden text-xs font-bold sm:inline">Panier</span>
    </button>
  )
}

function NavbarAccountTrigger({
  href,
  label,
  authenticated,
}: {
  href: string
  label: string
  authenticated: boolean
}) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Link
      href={href}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] sm:h-9 sm:w-auto sm:gap-2 sm:rounded-[8px] sm:px-2.5"
    >
      {authenticated ? (
        <UserRoundCogMotionIcon
          active={isHovered}
          className="h-5 w-5 sm:h-4 sm:w-4"
        />
      ) : (
        <UserRoundMotionIcon
          active={isHovered}
          className="h-5 w-5 sm:h-4 sm:w-4"
        />
      )}
      <span className="hidden text-xs font-bold sm:inline">{label}</span>
    </Link>
  )
}

function NavbarNotificationSigninTrigger() {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Link
      href="/auth/connexion"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
      className="hidden h-9 w-9 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] sm:inline-flex"
      aria-label="Se connecter pour voir les notifications"
    >
      <BellRingMotionIcon
        active={isHovered}
        className="h-[18px] w-[18px]"
        size={18}
      />
    </Link>
  )
}

function NavbarWishlistTrigger({
  href,
}: {
  href: string
}) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Link
      href={href}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
      className="hidden h-9 w-9 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] sm:inline-flex"
      aria-label="Favoris"
    >
      <HeartMotionIcon
        active={isHovered}
        className="h-4 w-4"
        size={16}
      />
    </Link>
  )
}

export default function Navbar({
  initialCategoryRoots = [],
}: {
  initialCategoryRoots?: NavCategoryNode[]
}) {
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const { items, isOpen: isCartOpen, toggleCart, load } = useCart()
  const { unreadByType, markAllAsRead } = useNotifications({
    limit: 6,
    refreshMs: 15000,
    enabled: status === 'authenticated',
  })

  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileExpandedRoot, setMobileExpandedRoot] = useState<string | null>(null)
  const [mobileExpandedBranch, setMobileExpandedBranch] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeRootSlug, setActiveRootSlug] = useState<string | null>(null)
  const [desktopMenuOpenByClick, setDesktopMenuOpenByClick] = useState(false)
  const megaCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const headerRef = useRef<HTMLDivElement | null>(null)
  const lastScrollY = useRef(0)
  const [scrollY, setScrollY] = useState(0)
  const [showStickySearchBar, setShowStickySearchBar] = useState(true)
  const isAuthenticated = Boolean(session?.user?.id)
  const cartBadgeCount = items.length

  const clearMegaCloseTimer = useCallback(() => {
    if (!megaCloseTimer.current) return
    clearTimeout(megaCloseTimer.current)
    megaCloseTimer.current = null
  }, [])

  const closeMega = useCallback(() => {
    clearMegaCloseTimer()
    setDesktopMenuOpenByClick(false)
    setActiveRootSlug(null)
  }, [clearMegaCloseTimer])

  useEffect(() => {
    if (status === 'loading') return
    void load()
  }, [load, status])

  useEffect(() => {
    setSearchOpen(false)
    closeMega()
    setMobileOpen(false)
    setMobileExpandedRoot(null)
    setMobileExpandedBranch(null)
  }, [closeMega, pathname])

  useEffect(() => {
    if (status !== 'authenticated') return

    if (pathname.startsWith('/shop/orders') && unreadByType.ORDER > 0) {
      void markAllAsRead(['ORDER'])
      return
    }

    if (pathname.startsWith('/shop/profile') && unreadByType.ACCOUNT > 0) {
      void markAllAsRead(['ACCOUNT'])
    }
  }, [markAllAsRead, pathname, status, unreadByType.ACCOUNT, unreadByType.ORDER])

  useEffect(() => {
    if (!searchOpen && !activeRootSlug) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setSearchOpen(false)
      closeMega()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeRootSlug, closeMega, searchOpen])

  useEffect(() => {
    if (!activeRootSlug) return

    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current?.contains(event.target as Node)) return
      closeMega()
    }

    const onFocusIn = (event: FocusEvent) => {
      if (headerRef.current?.contains(event.target as Node)) return
      closeMega()
    }

    const onViewportChange = () => closeMega()

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocusIn)
    window.addEventListener('wheel', onViewportChange, { passive: true, capture: true })
    window.addEventListener('touchmove', onViewportChange, { passive: true, capture: true })
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, { passive: true })

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('wheel', onViewportChange, { capture: true })
      window.removeEventListener('touchmove', onViewportChange, { capture: true })
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange)
    }
  }, [activeRootSlug, closeMega])

  useEffect(() => () => clearMegaCloseTimer(), [clearMegaCloseTimer])

  useEffect(() => {
    if (!activeRootSlug) return
    if (!mobileOpen && !searchOpen && !isCartOpen) return
    closeMega()
  }, [activeRootSlug, closeMega, isCartOpen, mobileOpen, searchOpen])

  useEffect(() => {
    const threshold = 120

    const onScroll = () => {
      const currentScrollY = window.scrollY
      const delta = currentScrollY - lastScrollY.current

      if (activeRootSlug && Math.abs(delta) > 0) {
        closeMega()
      }

      setScrollY(currentScrollY)

      if (currentScrollY <= threshold) {
        setShowStickySearchBar(true)
      } else if (delta < -6) {
        setShowStickySearchBar(true)
      } else if (delta > 6) {
        setShowStickySearchBar(false)
      }

      lastScrollY.current = currentScrollY
    }

    lastScrollY.current = window.scrollY
    onScroll()

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [activeRootSlug, closeMega])

  const roots = initialCategoryRoots.length > 0 ? initialCategoryRoots : FALLBACK_CATEGORY_ROOTS
  const desktopMenuRootSlug = roots[0]?.slug ?? null
  const activeRoot = roots.find((root) => root.slug === activeRootSlug) ?? null
  const accountHref = isAuthenticated ? '/shop/profile' : '/auth/connexion'
  const wishlistHref = '/shop/wishlist'
  const mobileCategories = useMemo(
    () =>
      roots.map((root) => ({
        ...root,
        leafCount: countLeaves(root),
      })),
    [roots]
  )

  const toggleMobileRoot = (slug: string) => {
    const next = mobileExpandedRoot === slug ? null : slug
    setMobileExpandedRoot(next)
    setMobileExpandedBranch(null)
  }

  const toggleMobileBranch = (slug: string) => {
    setMobileExpandedBranch((current) => (current === slug ? null : slug))
  }

  useEffect(() => {
    if (mobileOpen) return
    setMobileExpandedRoot(null)
    setMobileExpandedBranch(null)
  }, [mobileOpen])

  const openMega = (slug: string) => {
    clearMegaCloseTimer()
    if (slug !== desktopMenuRootSlug) {
      setDesktopMenuOpenByClick(false)
    }
    setActiveRootSlug(slug)
  }

  const scheduleCloseMega = () => {
    clearMegaCloseTimer()
    megaCloseTimer.current = setTimeout(closeMega, 120)
  }

  const cancelCloseMega = () => {
    clearMegaCloseTimer()
  }

  const shouldShowStickyPrimaryBar =
    scrollY > 120 && showStickySearchBar && !mobileOpen && !searchOpen && !isCartOpen
  const isWatchMegaMenu = activeRoot?.slug === 'montres'
  const isJewelryMegaMenu = activeRoot?.slug === 'bijoux'
  const isVisualMegaMenu = isWatchMegaMenu || isJewelryMegaMenu
  const activeMegaMenuImage = isWatchMegaMenu ? MEGA_MENU_WATCH_IMAGE : MEGA_MENU_JEWELRY_IMAGE

  const renderPrimaryNav = (mode: 'static' | 'sticky') => {
    const content = (
      <nav className="mx-auto max-w-[1320px] px-2 sm:px-5">
        <div className="flex h-[68px] items-center justify-between gap-2.5 lg:h-[66px]"
          onMouseEnter={closeMega}
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((current) => !current)}
              className="inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-white/6 text-white transition-colors hover:bg-white/10 sm:h-11 sm:w-11 sm:rounded-[10px] lg:hidden"
              aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              <MenuNavLottieIcon
                open={mobileOpen}
                className="h-[22px] w-[22px] sm:h-5 sm:w-5"
              />
            </button>
          
            <Link
              href="/"
              className="flex shrink-0 items-center"
              aria-label="Retour à l'accueil"
            >
              <span className="relative inline-flex h-11 w-[146px] shrink-0 overflow-hidden sm:h-11 sm:w-[154px] lg:h-12 lg:w-[168px]">
                <Image
                  src={PRIMARY_LOGO_SRC}
                  alt="Le Cadran"
                  fill
                  priority
                  quality={100}
                  className="object-contain object-left"
                  sizes="(max-width: 640px) 146px, (max-width: 1024px) 154px, 168px"
                />
              </span>
            </Link>
          </div>

          <button
              type="button"
              onClick={() => {
                setActiveRootSlug(null)
                setSearchOpen(true)
              }}
            className="mx-3 hidden min-w-0 flex-1 items-center gap-3 rounded-full bg-white px-4 py-2.5 text-left text-[14px] text-slate-500 transition-all hover:bg-slate-50 md:flex lg:mx-5"
            aria-label="Ouvrir la recherche"
          >
            <Search size={19} className="shrink-0 text-slate-400" />
            <span className="min-w-0 flex-1 truncate">Que recherchez-vous ?</span>
          </button>

          <div className="ml-auto flex flex-none items-center justify-end gap-1.5 sm:gap-1.5">
            <a
              href={CONTACT.whatsappClubUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full bg-[#f5d000] px-3 py-1.5 text-[13px] font-extrabold text-[#0d1b3e] transition-transform hover:scale-[1.02] lg:inline-flex"
            >
              Club
            </a>

            {isAuthenticated ? (
              <div className="hidden sm:flex">
                <NotificationBell />
              </div>
            ) : (
              <NavbarNotificationSigninTrigger />
            )}

            <NavbarAccountTrigger
              href={accountHref}
              label={isAuthenticated ? 'Mon compte' : 'Connexion'}
              authenticated={isAuthenticated}
            />

            <NavbarWishlistTrigger href={wishlistHref} />

            <NavbarCartTrigger cartBadgeCount={cartBadgeCount} onClick={toggleCart} />
          </div>
        </div>

        <div className="pb-2 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              setActiveRootSlug(null)
              setSearchOpen(true)
            }}
            className="flex w-full items-center gap-2.5 rounded-[10px] bg-white px-4 py-2 text-left text-[14px] text-slate-500 transition-all active:scale-[0.98]"
          >
            <Search size={16} className="shrink-0 text-slate-400" />
            <span className="flex-1 truncate">Rechercher une montre, un bijou...</span>
          </button>
        </div>
      </nav>
    )

    if (mode === 'sticky') {
      return (
        <motion.div
          key="sticky-primary-nav"
          initial={{ opacity: 0, y: -18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.992 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 top-0 z-[70] bg-[#0d1b3e] shadow-[0_10px_28px_rgba(7,14,30,0.22)]"
        >
          {content}
        </motion.div>
      )
    }

    return <div className="relative bg-[#0d1b3e]">{content}</div>
  }

  return (
    <>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} categories={roots} />

      <header className="relative">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[80] focus:bg-midnight focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Aller au contenu principal
        </a>

        <div className="overflow-hidden border-b border-[#62d8cc] bg-[#7de8dc]">
          <div className="mx-auto max-w-[1320px] overflow-hidden px-4 py-2.5 sm:px-6">
            <Link
              href="/catalogue?featured=true"
              className="flex min-w-0 w-full items-center gap-2 overflow-hidden text-[13px] font-extrabold text-[#0d1b3e] transition-opacity hover:opacity-85 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-0 sm:text-[14px]"
            >
              <span className="hidden sm:block" aria-hidden="true" />
              <span className="hidden whitespace-nowrap text-center sm:inline-flex sm:justify-self-center">
                {SEASONAL_PROMO_MESSAGE}
              </span>
              <span className="relative block h-[22px] min-w-0 flex-1 overflow-hidden sm:hidden">
                <span className="promo-marquee-track absolute inset-y-0 left-0 flex items-center">
                  <span className="promo-marquee-item">{SEASONAL_PROMO_MESSAGE}</span>
                  <span className="promo-marquee-item" aria-hidden="true">
                    {SEASONAL_PROMO_MESSAGE}
                  </span>
                </span>
              </span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0d1b3e] sm:justify-self-end">
                <ChevronRight size={11} />
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div
        ref={headerRef}
        className="relative bg-[#0d1b3e]"
        onMouseEnter={cancelCloseMega}
        onMouseLeave={scheduleCloseMega}
      >
        {renderPrimaryNav('static')}

        <AnimatePresence>
          {shouldShowStickyPrimaryBar ? renderPrimaryNav('sticky') : null}
        </AnimatePresence>

        <div className="hidden bg-[#0d1b3e] pb-1 lg:block">
          <div className="mx-auto flex h-10 max-w-[1320px] items-center gap-1 px-1.5 sm:px-5">
            <button
              type="button"
              onMouseEnter={closeMega}
              onClick={() => {
                if (!desktopMenuRootSlug) return

                const isAlreadyOpen =
                  desktopMenuOpenByClick && activeRootSlug === desktopMenuRootSlug

                if (isAlreadyOpen) {
                  closeMega()
                  return
                }

                clearMegaCloseTimer()
                setDesktopMenuOpenByClick(true)
                setActiveRootSlug(desktopMenuRootSlug)
              }}
              className="inline-flex h-8 items-center gap-2 rounded-[6px] pr-2  text-[13px] font-bold text-white transition-colors hover:bg-white/6"
            >
              <MenuNavLottieIcon
                open={desktopMenuOpenByClick && activeRootSlug === desktopMenuRootSlug}
                className="h-5 w-5"
              />
              Menu
            </button>

            <button
              type="button"
              onMouseEnter={closeMega}
              onClick={() => window.dispatchEvent(new CustomEvent('open-support-chat'))}
              className="mr-1 inline-flex items-center gap-2 rounded-full bg-[#1ecfc4] px-3.5 py-1.5 text-[13px] font-extrabold text-[#0d1b3e] transition-opacity hover:opacity-90"
            >
              ✦ Assistant
            </button>

            <div>
            {roots.map((root) => (
              <button
                key={root.slug}
                type="button"
                onMouseEnter={() => openMega(root.slug)}
                onFocus={() => openMega(root.slug)}
                onClick={() => setActiveRootSlug((current) => (current === root.slug ? null : root.slug))}
                className={cn(
                  'inline-flex h-8 items-center gap-2 rounded-[6px] px-2.5 text-[13px] font-bold text-[#fff] transition-colors hover:bg-white/6 hover:text-[]',
                  activeRootSlug === root.slug && 'bg-white/8 text-white'
                )}
              >
                {root.name}
                {(root.children?.length ?? 0) > 0 ? <ChevronDown size={14} className="text-white/60" /> : null}
              </button>
            ))}
            </div>

            <div className="mx-2 h-5 w-px bg-white/20" />

            <div className="flex h-full items-center gap-1" 
            onMouseEnter={closeMega}>
              {UTILITY_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex h-8 items-center rounded-[6px] px-2.5 text-[13px] font-bold text-[#d8e0f0] transition-colors hover:bg-white/6 hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="mx-2 h-5 w-px bg-white/20" />

            <a
              href={`mailto:${CONTACT.email}`}
              onMouseEnter={closeMega}
              className="inline-flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] font-bold text-[#d8e0f0] transition-colors hover:bg-white/6 hover:text-white"
            >
              <Headphones size={15} />
              Vous êtes pro ?
            </a>
            <div className="hidden min-w-0 flex-1 lg:flex lg:justify-center"
              onMouseEnter={closeMega}
            >
              <div className="relative mx-auto flex h-8 w-full max-w-[320px] items-center overflow-hidden rounded-full border-white/10 bg-white/6 px-4 text-[12px] font-semibold text-[#fff]">
                <span className="promo-marquee-track absolute inset-y-0 left-0 flex items-center px-4">
                  <span className="promo-marquee-item">{DESKTOP_PROMO_MESSAGE}</span>
                  <span className="promo-marquee-item" aria-hidden="true">
                    {DESKTOP_PROMO_MESSAGE}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {activeRoot && (activeRoot.children?.length ?? 0) > 0 ? (
            <motion.div
              key="mega-panel"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="absolute left-0 right-0 top-full z-50 border-b border-[#e2e8f0] bg-white shadow-[0_20px_60px_rgba(11,23,63,0.10)]"
            >
              <div className="h-[2px] w-full bg-[#24d5d1]" />

              <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
                <div className="grid gap-6 py-6 xl:grid-cols-[280px,minmax(0,1fr)]">
                  <div
                    className={cn(
                      'rounded-lg border border-[#e7ecf3] p-5',
                      isVisualMegaMenu
                        ? 'relative overflow-hidden bg-[#f2f7fb] min-h-[378px] flex items-end'
                        : 'bg-[#f8fafc]'
                    )}
                  >
                    {isVisualMegaMenu ? (
                      <>
                        <div className="absolute inset-0">
                          <Image
                            src={activeMegaMenuImage}
                            alt={activeRoot.name}
                            fill
                            className="object-cover"
                            sizes="280px"
                          />
                          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.06)_0%,rgba(12,27,61,0.2)_58%,rgba(12,27,61,0.72)_100%)]" />
                        </div>

                        <div className="relative z-10">
                          <Link
                            href={categoryHref(activeRoot.slug)}
                            className="inline-flex items-center justify-between rounded-md bg-[#0d1b3e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2d5e]"
                          >
                            Voir tout {activeRoot.name}
                            <PlusMotionIcon className="h-4 w-4" size={16} />
                          </Link>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#24bcb8]">Univers</p>
                        <h2 className="mt-3 text-[1.85rem] font-playfair font-bold text-[#1d2850]">{activeRoot.name}</h2>
                        <p className="mt-3 text-sm leading-6 text-[#7582a5]">
                          Explorez les familles de produits, les sous-catégories fortes et les accès rapides les plus demandés.
                        </p>

                        <div className="mt-5 rounded-lg border border-[#dfe6f2] bg-white px-4 py-4">
                          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7582a5]">Références liées</p>
                          <p className="mt-2 text-lg font-semibold text-[#1d2850]">{countLeaves(activeRoot)} accès produits</p>
                        </div>

                        <Link
                          href={categoryHref(activeRoot.slug)}
                          className="mt-4 inline-flex items-center justify-between rounded-md bg-[#0d1b3e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2d5e]"
                        >
                          Voir tout {activeRoot.name}
                          <PlusMotionIcon className="h-4 w-4" size={16} />
                        </Link>
                      </>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {activeRoot.children!.map((sub) => (
                      <div key={sub.slug} className="min-w-0 rounded-lg border border-[#e2e8f0] bg-white p-3">
                        <Link
                          href={categoryHref(sub.slug)}
                          className="text-[17px] font-extrabold text-[#1d2850] transition-colors hover:text-[#24bcb8]"
                        >
                          {sub.name}
                        </Link>

                        <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[#7582a5]">
                          {getCategoryCardTeaser(sub)}
                        </p>

                        {(sub.children?.length ?? 0) > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {sub.children!.slice(0, 6).map((leaf) => (
                              <Link
                                key={leaf.slug}
                                href={categoryHref(leaf.slug)}
                                className="inline-flex rounded-md border border-[#e2e8f0] px-3.5 py-2 text-[13px] font-medium text-[#1d2850] transition-colors hover:border-[#24bcb8] hover:bg-[#f8fcff] hover:text-[#24bcb8]"
                              >
                                {leaf.name}
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-4 text-sm text-[#7582a5]">Voir tous les produits de cette ligne.</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {mobileOpen ? (
        <div className="border-t border-white/10 bg-[#0d1b3e] lg:hidden">
            <div className="space-y-4 px-4 py-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    window.dispatchEvent(new CustomEvent('open-support-chat'))
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1ecfc4] px-4 py-2.5 text-sm font-extrabold text-[#0d1b3e]"
                >
                  ✦ Assistant
                </button>
                <a
                  href={CONTACT.whatsappClubUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-full bg-[#f5d000] px-4 py-2.5 text-sm font-extrabold text-[#0d1b3e]"
                >
                  Club
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {UTILITY_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-[10px] border border-white/12 bg-white/6 px-3 py-2.5 text-center text-[13px] font-bold text-[#d8e0f0]"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href={accountHref}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-[10px] border border-white/12 bg-white/6 px-3 py-2.5 text-center text-[13px] font-bold text-[#d8e0f0]"
                >
                  {session?.user?.name ? 'Mon compte' : 'Connexion'}
                </Link>
              </div>

              <div className="space-y-2">
                {mobileCategories.map((root) => {
                  const expanded = mobileExpandedRoot === root.slug
                  const hasChildren = (root.children?.length ?? 0) > 0

                  return (
                    <div key={root.slug} className="overflow-hidden rounded-[12px] border border-[#d8e3f0] bg-white shadow-[0_8px_18px_rgba(11,23,63,0.06)]">
                      <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => (hasChildren ? toggleMobileRoot(root.slug) : setMobileOpen(false))}
                          className="min-w-0 flex-1 text-left"
                          aria-expanded={hasChildren ? expanded : undefined}
                          aria-controls={hasChildren ? `mobile-root-${root.slug}` : undefined}
                        >
                          <span className="block text-[0.96rem] font-extrabold text-[#10214a]">{root.name}</span>
                          <span className="mt-0.5 block text-[11px] text-[#6c7a96]">
                            {hasChildren
                              ? `${root.children?.length ?? 0} sous-catégories à explorer`
                              : 'Découvrez cette sélection en un clic.'}
                          </span>
                        </button>

                        {hasChildren ? (
                          <button
                            type="button"
                            onClick={() => toggleMobileRoot(root.slug)}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#24d5d1]/70 text-[#0d1b3e] transition-colors hover:bg-[#f4fffe]"
                            aria-label={expanded ? `Réduire ${root.name}` : `Déployer ${root.name}`}
                          >
                            {expanded ? <Minus size={16} /> : <Plus size={16} />}
                          </button>
                        ) : (
                          <Link
                            href={categoryHref(root.slug)}
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#24d5d1]/70 text-[#0d1b3e]"
                            aria-label={`Voir ${root.name}`}
                          >
                            <ChevronRight size={16} />
                          </Link>
                        )}
                      </div>

                      <AnimatePresence initial={false}>
                        {expanded && hasChildren ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            id={`mobile-root-${root.slug}`}
                            className="overflow-hidden border-t border-[#e4ebf5] bg-[#fbfdff]"
                          >
                            <div className="px-3.5 py-2">
                              <Link
                                href={categoryHref(root.slug)}
                                onClick={() => setMobileOpen(false)}
                                className="mb-1 inline-flex text-[13px] font-bold text-[#0f8f85]"
                              >
                                Voir tout {root.name}
                              </Link>

                              <div className="divide-y divide-[#e4ebf5]">
                                {root.children!.map((sub) => {
                                  const branchExpanded = mobileExpandedBranch === sub.slug
                                  const hasLeaves = (sub.children?.length ?? 0) > 0

                                  return (
                                    <div key={sub.slug} className="py-1">
                                      <div className="flex items-center gap-3 py-1.5">
                                        <button
                                          type="button"
                                          onClick={() => (hasLeaves ? toggleMobileBranch(sub.slug) : setMobileOpen(false))}
                                          className="min-w-0 flex-1 text-left"
                                          aria-expanded={hasLeaves ? branchExpanded : undefined}
                                          aria-controls={hasLeaves ? `mobile-branch-${sub.slug}` : undefined}
                                        >
                                          <span className="block text-[14px] font-extrabold text-[#10214a]">{sub.name}</span>
                                        </button>

                                        {hasLeaves ? (
                                          <button
                                            type="button"
                                            onClick={() => toggleMobileBranch(sub.slug)}
                                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#24d5d1]/65 text-[#0d1b3e]"
                                            aria-label={branchExpanded ? `Réduire ${sub.name}` : `Déployer ${sub.name}`}
                                          >
                                            {branchExpanded ? <Minus size={14} /> : <Plus size={14} />}
                                          </button>
                                        ) : (
                                          <Link
                                            href={categoryHref(sub.slug)}
                                            onClick={() => setMobileOpen(false)}
                                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#24d5d1]/65 text-[#0d1b3e]"
                                            aria-label={`Voir ${sub.name}`}
                                          >
                                            <ChevronRight size={14} />
                                          </Link>
                                        )}
                                      </div>

                                      <AnimatePresence initial={false}>
                                        {branchExpanded && hasLeaves ? (
                                          <motion.div
                                            id={`mobile-branch-${sub.slug}`}
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.16, ease: 'easeOut' }}
                                            className="overflow-hidden"
                                          >
                                            <div className="space-y-1.5 pb-2.5 pl-1 pr-9 pt-1">
                                              <Link
                                                href={categoryHref(sub.slug)}
                                                onClick={() => setMobileOpen(false)}
                                                className="inline-flex text-[12px] font-bold uppercase tracking-[0.14em] text-[#0f8f85]"
                                              >
                                                Voir tout {sub.name}
                                              </Link>

                                              <div className="space-y-2">
                                                {sub.children!.map((leaf) => (
                                                  <Link
                                                    key={leaf.slug}
                                                    href={categoryHref(leaf.slug)}
                                                    onClick={() => setMobileOpen(false)}
                                                    className="block rounded-[9px] border border-[#e4ebf5] bg-white px-3 py-2.5 text-[12px] font-medium text-[#33415f] transition-colors hover:border-[#24d5d1]/60 hover:text-[#0d1b3e]"
                                                  >
                                                    {leaf.name}
                                                  </Link>
                                                ))}
                                              </div>
                                            </div>
                                          </motion.div>
                                        ) : null}
                                      </AnimatePresence>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  )
                })}
              </div>

              {/* <div className="rounded-[12px] border border-white/10 bg-white/6 p-4 text-[#d8e0f0]">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#7de8dc]">Besoin d’aide</p>
                <div className="mt-3 space-y-2 text-sm">
                  <a
                    href={`https://wa.me/${CONTACT.whatsappDigits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block font-bold text-white"
                  >
                    WhatsApp : {CONTACT.whatsappDisplay}
                  </a>
                  <a href={`mailto:${CONTACT.email}`} className="block text-[#d8e0f0]">
                    {CONTACT.email}
                  </a>
                </div>
              </div> */}
            </div>
          </div>
      ) : null}
    </>
  )
}

