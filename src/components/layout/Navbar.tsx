'use client'

import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Headphones,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react'

import NotificationBell from '@/components/notifications/NotificationBell'
import SearchOverlay from '@/components/search/SearchOverlay'
import { CONTACT } from '@/lib/contact'
import { useCart } from '@/hooks/useCart'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/lib/utils'
import { openSupportChat } from '@/components/support/SupportChatWidget'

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

export default function Navbar() {
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const { items, toggleCart, load } = useCart()
  const { unreadByType, markAllAsRead } = useNotifications({
    limit: 6,
    refreshMs: 15000,
    enabled: status === 'authenticated',
  })

  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileExpandedRoot, setMobileExpandedRoot] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [categoryRoots, setCategoryRoots] = useState<NavCategoryNode[]>([])
  const [activeRootSlug, setActiveRootSlug] = useState<string | null>(null)
  const megaCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const headerRef = useRef<HTMLDivElement | null>(null)
  const [megaTop, setMegaTop] = useState(0)
  const isAuthenticated = Boolean(session?.user?.id)
  const cartBadgeCount = items.length

  const updateMegaTop = useCallback(() => {
    const el = headerRef.current
    if (!el) return
    setMegaTop(el.getBoundingClientRect().bottom)
  }, [])

  useEffect(() => {
    if (status === 'loading') return
    void load()
  }, [load, status])

  useEffect(() => {
    setSearchOpen(false)
    setActiveRootSlug(null)
    setMobileOpen(false)
    setMobileExpandedRoot(null)
  }, [pathname])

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
      setActiveRootSlug(null)
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeRootSlug, searchOpen])

  useLayoutEffect(() => {
    if (!activeRootSlug) return

    updateMegaTop()

    let frame = 0
    const onResize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(updateMegaTop)
    }

    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [activeRootSlug, updateMegaTop])

  useEffect(() => {
    if (!activeRootSlug) return

    const closeMega = () => {
      setActiveRootSlug(null)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current?.contains(event.target as Node)) return
      closeMega()
    }

    const onFocusIn = (event: FocusEvent) => {
      if (headerRef.current?.contains(event.target as Node)) return
      closeMega()
    }

    const onWheel = () => {
      closeMega()
    }

    const onScroll = () => {
      closeMega()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocusIn)
    window.addEventListener('wheel', onWheel, { passive: true, capture: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('scroll', onScroll)
    }
  }, [activeRootSlug])

  useEffect(() => {
    let ignore = false
    const controller = new AbortController()

    fetch('/api/categories', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null
        return res.json().catch(() => null)
      })
      .then((data) => {
        if (ignore) return
        setCategoryRoots(Array.isArray(data?.roots) ? (data.roots as NavCategoryNode[]) : [])
      })
      .catch(() => {
        if (!ignore) setCategoryRoots([])
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [])

  const roots = categoryRoots.length > 0 ? categoryRoots : FALLBACK_CATEGORY_ROOTS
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

  const openMega = (slug: string) => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current)
    setActiveRootSlug(slug)
  }

  const scheduleCloseMega = () => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current)
    megaCloseTimer.current = setTimeout(() => setActiveRootSlug(null), 160)
  }

  const cancelCloseMega = () => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current)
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

        <div className="border-b border-[#62d8cc] bg-[#7de8dc]">
          <div className="mx-auto flex max-w-[1320px] justify-center px-4 py-2.5 sm:px-6">
            <Link
              href="/catalogue?featured=true"
              className="inline-flex items-center gap-2 text-center text-[13px] font-extrabold text-[#0d1b3e] transition-opacity hover:opacity-85 sm:text-sm"
            >
              <span>Le Cadran Days : les meilleures offres sont là</span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0d1b3e]">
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
        <div className="sticky top-0 z-50 relative bg-[#0d1b3e] shadow-[0_10px_28px_rgba(7,14,30,0.22)]">
          <nav className="mx-auto max-w-[1320px] px-4 sm:px-6">
            <div className="flex h-[64px] items-center justify-between gap-3 lg:h-[72px]">
              <div className="flex flex-1 items-center lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileOpen((current) => !current)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-white/14 text-white transition-colors hover:border-white/35 hover:bg-white/6"
                  aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                >
                  {mobileOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
              </div>

              <div className="flex flex-none items-center lg:flex-none">
                <Link href="/" className="flex shrink-0 items-center" aria-label="Retour à l'accueil">
                  <span className="font-playfair text-xl font-bold tracking-[0.12em] text-white uppercase leading-none sm:text-[1.7rem]">
                    Le Cadran
                  </span>
                </Link>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveRootSlug(null)
                  setSearchOpen(true)
                }}
                className="mx-4 hidden min-w-0 flex-1 items-center gap-3 rounded-full bg-white px-5 py-3 text-left text-[15px] text-slate-500 transition-all hover:bg-slate-50 md:flex lg:mx-6"
                aria-label="Ouvrir la recherche"
              >
                <Search size={18} className="shrink-0 text-slate-400" />
                <span className="min-w-0 flex-1 truncate">Que recherchez-vous ?</span>
              </button>

              <div className="flex flex-none items-center justify-end gap-1.5 sm:gap-2">
                <Link
                  href="/shop/club"
                  className="hidden rounded-full bg-[#f5d000] px-3.5 py-2 text-[13px] font-extrabold text-[#0d1b3e] transition-transform hover:scale-[1.02] lg:inline-flex"
                >
                  Club
                </Link>

                {isAuthenticated ? (
                  <NotificationBell />
                ) : (
                  <Link
                    href="/auth/connexion"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc]"
                    aria-label="Se connecter pour voir les notifications"
                  >
                    <Bell size={18} />
                  </Link>
                )}

                <Link
                  href={accountHref}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] sm:w-auto sm:gap-2 sm:px-3"
                >
                  <User size={16} />
                  <span className="hidden text-xs font-bold sm:inline">{isAuthenticated ? 'Mon compte' : 'Connexion'}</span>
                </Link>

                <Link
                  href={wishlistHref}
                  className="hidden h-10 w-10 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] sm:inline-flex"
                  aria-label="Favoris"
                >
                  <Heart size={16} />
                </Link>

                <button
                  type="button"
                  onClick={toggleCart}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] px-3 text-xs font-bold text-white transition-colors hover:bg-white/6"
                >
                  <div className="relative inline-flex items-center justify-center">
                    <ShoppingCart size={16} />
                    {cartBadgeCount > 0 ? (
                      <span className="absolute -right-2 -top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#1ecfc4] px-1 text-[10px] font-black text-[#0d1b3e]">
                        {cartBadgeCount > 9 ? '9+' : cartBadgeCount}
                      </span>
                    ) : null}
                  </div>
                  <span className="hidden text-xs font-bold sm:inline">Panier</span>
                </button>
              </div>
            </div>

            <div className="pb-3 lg:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  setActiveRootSlug(null)
                  setSearchOpen(true)
                }}
                className="flex w-full items-center gap-3 rounded-[8px] bg-white px-4 py-2.5 text-left text-sm text-slate-500 transition-all active:scale-[0.98]"
              >
                <Search size={16} className="shrink-0 text-slate-400" />
                <span className="flex-1 truncate">Rechercher une montre, un bijou...</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="hidden border-t border-white/10 bg-[#0d1b3e] pb-2 lg:block">
          <div className="mx-auto flex h-12 max-w-[1320px] items-center gap-1 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setActiveRootSlug((current) => (current ? null : roots[0]?.slug ?? null))}
              className="inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-[13px] font-bold text-white transition-colors hover:bg-white/6"
            >
              <Menu size={16} />
              Menu
            </button>

            <button
              type="button"
              onClick={() => openSupportChat()}
              className="mr-1 inline-flex items-center gap-2 rounded-full bg-[#1ecfc4] px-4 py-2 text-[13px] font-extrabold text-[#0d1b3e] transition-opacity hover:opacity-90"
            >
              ✦ Assistant
            </button>

            {roots.map((root) => (
              <button
                key={root.slug}
                type="button"
                onMouseEnter={() => openMega(root.slug)}
                onFocus={() => openMega(root.slug)}
                onClick={() => setActiveRootSlug((current) => (current === root.slug ? null : root.slug))}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-[13px] font-bold text-[#d8e0f0] transition-colors hover:bg-white/6 hover:text-white',
                  activeRootSlug === root.slug && 'bg-white/8 text-white'
                )}
              >
                {root.name}
                {(root.children?.length ?? 0) > 0 ? <ChevronDown size={14} className="text-white/60" /> : null}
              </button>
            ))}

            <div className="mx-2 h-5 w-px bg-white/20" />

            <div className="flex h-full items-center gap-1">
              {UTILITY_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-bold text-[#d8e0f0] transition-colors hover:bg-white/6 hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="mx-2 h-5 w-px bg-white/20" />

            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-2 rounded-[6px] px-3 py-2 text-[13px] font-bold text-[#d8e0f0] transition-colors hover:bg-white/6 hover:text-white"
            >
              <Headphones size={15} />
              Vous êtes pro ?
            </a>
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
                  <div className="rounded-lg border border-[#e7ecf3] bg-[#f8fafc] p-5">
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
                      <ChevronRight size={16} />
                    </Link>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {activeRoot.children!.map((sub) => (
                      <div key={sub.slug} className="min-w-0 rounded-lg border border-[#e2e8f0] bg-white p-5">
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
                    openSupportChat()
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1ecfc4] px-4 py-2.5 text-sm font-extrabold text-[#0d1b3e]"
                >
                  ✦ Assistant
                </button>
                <Link
                  href="/shop/club"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-full bg-[#f5d000] px-4 py-2.5 text-sm font-extrabold text-[#0d1b3e]"
                >
                  Club
                </Link>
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
                    <div key={root.slug} className="overflow-hidden rounded-[12px] border border-white/10 bg-white">
                      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                        <Link
                          href={categoryHref(root.slug)}
                          onClick={() => setMobileOpen(false)}
                          className="min-w-0 text-sm font-bold text-midnight"
                        >
                          {root.name}
                        </Link>

                        {hasChildren ? (
                          <button
                            type="button"
                            onClick={() => setMobileExpandedRoot(expanded ? null : root.slug)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                            aria-label={expanded ? `Réduire ${root.name}` : `Déployer ${root.name}`}
                          >
                            <ChevronDown size={16} className={cn('transition-transform', expanded && 'rotate-180')} />
                          </button>
                        ) : null}
                      </div>

                      <AnimatePresence initial={false}>
                        {expanded && hasChildren ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className="overflow-hidden border-t border-border-cadran bg-slate-50"
                          >
                            <div className="space-y-3 px-4 py-4">
                              {root.children!.map((sub) => (
                                <div key={sub.slug}>
                                  <Link
                                    href={categoryHref(sub.slug)}
                                    onClick={() => setMobileOpen(false)}
                                    className="text-sm font-bold text-charcoal"
                                  >
                                    {sub.name}
                                  </Link>

                                  {(sub.children?.length ?? 0) > 0 ? (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {sub.children!.slice(0, 6).map((leaf) => (
                                        <Link
                                          key={leaf.slug}
                                          href={categoryHref(leaf.slug)}
                                          onClick={() => setMobileOpen(false)}
                                          className="rounded-full border border-border-cadran bg-white px-3 py-1.5 text-xs font-medium text-charcoal"
                                        >
                                          {leaf.name}
                                        </Link>
                                      ))}
                                    </div>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  )
                })}
              </div>

              <div className="rounded-[12px] border border-white/10 bg-white/6 p-4 text-[#d8e0f0]">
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
              </div>
            </div>
          </div>
      ) : null}
    </>
  )
}
