'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Package, ShoppingBag, Users,
  Tag, BarChart2, Settings, ExternalLink, MessageSquare, MessageCircle
} from 'lucide-react'
import Dashboard02MotionIcon from '@/components/lottie/Dashboard02MotionIcon'
import LogoutMotionIcon from '@/components/lottie/LogoutMotionIcon'
import { cn } from '@/lib/utils'
import NotificationBell from '@/components/notifications/NotificationBell'
import { useNotifications } from '@/hooks/useNotifications'
import { logoutAndRedirect } from '@/lib/auth-client'

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard',  icon: Dashboard02MotionIcon },
  { href: '/admin/products',  label: 'Produits',   icon: Package },
  { href: '/admin/orders',    label: 'Commandes',  icon: ShoppingBag },
  { href: '/admin/support',   label: 'Support',    icon: MessageSquare },
  { href: '/admin/leads',     label: 'Leads (WA)', icon: MessageCircle },
  { href: '/admin/customers', label: 'Clients',    icon: Users },
  { href: '/admin/categories',label: 'Catégories', icon: Tag },
  { href: '/admin/analytics', label: 'Analytique', icon: BarChart2 },
  { href: '/admin/settings',  label: 'Paramètres', icon: Settings },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const { unreadByType, markAllAsRead } = useNotifications({ limit: 8, refreshMs: 30000 })
  const [isLogoutHovered, setIsLogoutHovered] = useState(false)

  useEffect(() => {
    if (pathname.startsWith('/admin/orders') && unreadByType.ORDER > 0) {
      void markAllAsRead(['ORDER'])
      return
    }

    if (pathname.startsWith('/admin/support') && unreadByType.SUPPORT > 0) {
      void markAllAsRead(['SUPPORT'])
      return
    }

    if (pathname.startsWith('/admin/customers') && unreadByType.ACCOUNT > 0) {
      void markAllAsRead(['ACCOUNT'])
    }
  }, [markAllAsRead, pathname, unreadByType.ACCOUNT, unreadByType.ORDER, unreadByType.SUPPORT])

  const getBadgeCount = (href: string) => {
    if (href === '/admin/orders') return unreadByType.ORDER
    if (href === '/admin/support') return unreadByType.SUPPORT
    if (href === '/admin/customers') return unreadByType.ACCOUNT
    return 0
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-dark-600 border-r border-dark-200 flex flex-col z-40">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-dark-200">
        <div className="w-8 h-8 flex-shrink-0 rounded-full border border-gold-500/30 flex items-center justify-center bg-dark-500">
          <span className="text-gold-500 font-serif text-sm font-bold">LC</span>
        </div>
        <div>
          <p className="text-sm font-display text-gold-500 tracking-[0.2em] uppercase">Le Cadran</p>
          <p className="text-[10px] text-silver-500 tracking-widest uppercase">Administration</p>
        </div>
      </div>

      <div className="px-3 pt-3">
        <NotificationBell variant="admin" />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          const badgeCount = getBadgeCount(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-150',
                isActive
                  ? 'bg-gold-500/10 text-gold-400 border-l-2 border-gold-500'
                  : 'text-silver-400 hover:text-white hover:bg-dark-400 border-l-2 border-transparent'
              )}
            >
              <item.icon size={15} className={isActive ? 'text-gold-500' : ''} />
              <span className="tracking-wide font-sans text-xs uppercase tracking-[0.1em]">
                {item.label}
              </span>
              {badgeCount > 0 && (
                <span className="ml-auto min-w-[1.35rem] h-[1.1rem] px-1 border border-gold-500/30 bg-gold-500/10 text-gold-400 text-[10px] font-semibold flex items-center justify-center">
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-dark-200 space-y-0.5">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 px-3 py-2.5 text-sm text-silver-500 hover:text-white transition-colors"
        >
          <ExternalLink size={15} />
          <span className="text-xs uppercase tracking-[0.1em]">Voir la boutique</span>
        </Link>
        <button
          onMouseEnter={() => setIsLogoutHovered(true)}
          onMouseLeave={() => setIsLogoutHovered(false)}
          onFocus={() => setIsLogoutHovered(true)}
          onBlur={() => setIsLogoutHovered(false)}
          onClick={() => void logoutAndRedirect('/')}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 transition-colors"
        >
          <LogoutMotionIcon active={isLogoutHovered} className="h-[15px] w-[15px]" />
          <span className="text-xs uppercase tracking-[0.1em]">Déconnexion</span>
        </button>
      </div>
    </aside>
  )
}
