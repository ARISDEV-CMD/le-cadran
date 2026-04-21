'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCheck, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import BellRingMotionIcon from '@/components/lottie/BellRingMotionIcon'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/lib/utils'

type NotificationBellProps = {
  variant?: 'shop' | 'admin'
  className?: string
}

function formatNotificationDate(value: string) {
  return new Date(value).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getTypeLabel(type: string) {
  switch (type) {
    case 'ACCOUNT':
      return 'Compte'
    case 'ORDER':
      return 'Commande'
    case 'SUPPORT':
      return 'Support'
    default:
      return 'Info'
  }
}

export default function NotificationBell({
  variant = 'shop',
  className,
}: NotificationBellProps) {
  const router = useRouter()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
  } = useNotifications({ limit: 8 })

  useEffect(() => {
    if (!open || variant !== 'admin') return

    const handleClickOutside = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open, variant])

  const closePanel = () => setOpen(false)

  const handleNotificationClick = async (notification: (typeof notifications)[number]) => {
    if (!notification.readAt) {
      await markAsRead(notification.id)
    }

    closePanel()

    if (notification.url) {
      router.push(notification.url)
    }
  }

  const buttonClassName =
    variant === 'admin'
      ? 'w-full flex items-center justify-between gap-3 border border-dark-200 px-3 py-2.5 text-left text-silver-400 transition-colors hover:bg-dark-400 hover:text-white'
      : 'group relative inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc]'

  const adminPanelClassName =
    'fixed left-1/2 top-24 z-[70] w-[min(22rem,calc(100vw-1rem))] -translate-x-1/2 overflow-hidden rounded-[18px] border border-[#22315a] bg-[#0f1a3a] shadow-[0_28px_60px_rgba(8,15,39,0.34)] sm:absolute sm:left-full sm:right-auto sm:top-0 sm:ml-3 sm:w-[22rem] sm:translate-x-0'

  return (
    <div ref={panelRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className={buttonClassName}
        aria-label="Notifications"
      >
        <span className={cn('relative flex items-center', variant === 'admin' && 'gap-3')}>
          <BellRingMotionIcon
            active={open || isHovered}
            className="h-[18px] w-[18px]"
            size={18}
            tone={variant === 'admin' ? 'gold' : 'light'}
          />
          {variant === 'admin' ? (
            <span className="text-xs uppercase tracking-[0.1em]">Notifications</span>
          ) : null}
          {unreadCount > 0 ? (
            <span
              className={cn(
                'absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1ecfc4] px-1 text-[9px] font-bold text-[#0d1b3e]',
                variant === 'admin' && 'static ml-1 h-[1.1rem] min-w-[1.4rem] rounded-full'
              )}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </span>
        {variant === 'shop' ? (
          <span className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[#132656] px-2 py-1 text-[9px] uppercase tracking-widest text-white opacity-0 transition-all group-hover:opacity-100">
            Notifications
          </span>
        ) : null}
      </button>

      {open && variant === 'shop' ? (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={closePanel}
            aria-hidden="true"
          />

          <div className="fixed right-0 top-0 z-50 flex h-full w-full flex-col border-l border-[#e8eef6] bg-white shadow-none animate-slide-up sm:w-[420px]">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] bg-white px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d1b3e]">
                  <BellRingMotionIcon
                    active={open}
                    className="h-[15px] w-[15px]"
                    size={15}
                  />
                </div>
                <div>
                  <h2 className="text-base font-semibold leading-none text-[#0d1b3e]">
                    Notifications
                  </h2>
                  <p className="mt-0.5 text-xs text-[#637089]">
                    {unreadCount > 0
                      ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
                      : 'Tout est a jour'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#637089] transition-all hover:bg-[#f1f5f9] hover:text-[#0d1b3e]"
                aria-label="Fermer les notifications"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between border-b border-[#f1f5f9] bg-[#f8fafc] px-4 py-3 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#24bcb8]">
                  Centre de notifications
                </p>
                <p className="mt-1 text-xs text-[#637089]">
                  Commandes, compte, support et nouveautes recentes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#637089] transition-colors hover:text-[#0d1b3e]"
              >
                <CheckCheck size={14} />
                Tout lire
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              {loading && notifications.length === 0 ? (
                <div className="flex items-center gap-3 py-6 text-sm text-[#637089]">
                  <Loading01MotionIcon
                    active
                    className="h-4 w-4 text-[#24bcb8]"
                    size={16}
                  />
                  Chargement...
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex h-full min-h-[16rem] flex-col items-center justify-center gap-4 py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e2e8f0] bg-[#f8fafc]">
                    <BellRingMotionIcon
                      active
                      className="h-7 w-7"
                      size={28}
                      tone="muted"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0d1b3e]">
                      Aucune notification pour le moment
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#637089]">
                      Vos nouvelles commandes, messages support et mises a jour de compte
                      apparaitront ici.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => void handleNotificationClick(notification)}
                      className={cn(
                        'w-full rounded-[16px] px-4 py-3.5 text-left transition-colors',
                        notification.readAt
                          ? 'border-[#e2e8f0] bg-white hover:border-[#d3deed] hover:bg-[#f8fafc]'
                          : 'border-[#cfeeed] bg-[#effdfc] hover:border-[#b8e4e1] hover:bg-[#f7fffe]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-[0.22em] text-[#24bcb8]">
                            {getTypeLabel(notification.type)}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#0d1b3e]">
                            {notification.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#637089]">
                            {notification.body}
                          </p>
                        </div>
                        {!notification.readAt ? (
                          <span
                            className="mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-[#24bcb8]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-[#94a3b8]">
                        {formatNotificationDate(notification.createdAt)}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}

      {open && variant === 'admin' ? (
        <div className={adminPanelClassName}>
          <div className="flex flex-col items-start gap-3 border-b border-[#22315a] bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,rgba(255,255,255,0)_100%)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-gold-500">
                Notifications
              </p>
              <p className="mt-1 text-[11px] text-silver-500">
                {unreadCount > 0
                  ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
                  : 'Tout est a jour'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="inline-flex items-center gap-1 self-end text-[10px] uppercase tracking-[0.18em] text-silver-400 transition-colors hover:text-white sm:self-auto"
            >
              <CheckCheck size={14} />
              Tout lire
            </button>
          </div>

          <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="flex items-center gap-3 px-4 py-6 text-sm text-silver-500">
                <Loading01MotionIcon active className="h-4 w-4 text-gold-500" size={16} />
                Chargement...
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-sm text-silver-500">
                Aucune notification pour le moment.
              </div>
            ) : (
              <div className="p-2 sm:p-2.5">
                {notifications.map((notification) => (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => void handleNotificationClick(notification)}
                    className={cn(
                      'mb-2 w-full rounded-[14px] border px-3.5 py-3 text-left transition-colors last:mb-0 sm:px-4',
                      notification.readAt
                        ? 'border-[#1e2a4d] bg-[#101b3c] hover:border-[#314470] hover:bg-[#13224a]'
                        : 'border-[#2a3d69] bg-gold-500/8 hover:border-[#39548a] hover:bg-gold-500/12'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.22em] text-gold-500">
                          {getTypeLabel(notification.type)}
                        </p>
                        <p className="mt-1 text-sm text-white">{notification.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-silver-400">
                          {notification.body}
                        </p>
                      </div>
                      {!notification.readAt ? (
                        <span
                          className="mt-1 h-2.5 w-2.5 flex-shrink-0 bg-gold-500"
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                    <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-silver-500">
                      {formatNotificationDate(notification.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
