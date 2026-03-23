'use client'

import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useNotifications } from '@/hooks/useNotifications'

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
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
  } = useNotifications({ limit: 8 })

  useEffect(() => {
    if (!open) return

    const handleClickOutside = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const buttonClassName =
    variant === 'admin'
      ? 'w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left text-silver-400 hover:text-white hover:bg-dark-400 border border-dark-200 transition-colors'
      : 'relative inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/6 hover:text-[#7de8dc] group'

  const panelClassName =
    variant === 'admin'
      ? 'fixed left-1/2 top-24 w-[min(22rem,calc(100vw-1rem))] -translate-x-1/2 rounded-[18px] border border-[#22315a] bg-[#0f1a3a] shadow-[0_28px_60px_rgba(8,15,39,0.34)] sm:absolute sm:left-full sm:right-auto sm:top-0 sm:ml-3 sm:w-[22rem] sm:translate-x-0'
      : 'fixed left-1/2 top-20 w-[min(22rem,calc(100vw-1rem))] -translate-x-1/2 rounded-[18px] border border-[#22315a] bg-[#0f1a3a] shadow-[0_28px_60px_rgba(8,15,39,0.34)] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[22rem] sm:translate-x-0'

  return (
    <div ref={panelRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={buttonClassName}
        aria-label="Notifications"
      >
        <span className={cn('relative flex items-center', variant === 'admin' && 'gap-3')}>
          <Bell size={18} />
          {variant === 'admin' && (
            <span className="text-xs uppercase tracking-[0.1em]">Notifications</span>
          )}
          {unreadCount > 0 && (
            <span
              className={cn(
                'absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-[#1ecfc4] text-[#0d1b3e] text-[9px] font-bold flex items-center justify-center',
                variant === 'admin' && 'static min-w-[1.4rem] h-[1.1rem] ml-1 rounded-full'
              )}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
        {variant === 'shop' && (
          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[#132656] px-2 py-1 text-[9px] uppercase tracking-widest text-white opacity-0 transition-all pointer-events-none z-50 group-hover:opacity-100">
            Notifications
          </span>
        )}
      </button>

      {open && (
        <div className={cn(panelClassName, 'z-[70] overflow-hidden')}>
          <div className="flex flex-col items-start gap-3 border-b border-[#22315a] bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,rgba(255,255,255,0)_100%)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs tracking-[0.22em] uppercase text-gold-500">Notifications</p>
              <p className="text-[11px] text-silver-500 mt-1">
                {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Tout est à jour'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-silver-400 hover:text-white transition-colors self-end sm:self-auto"
            >
              <CheckCheck size={14} />
              Tout lire
            </button>
          </div>

          <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="px-4 py-6 text-sm text-silver-500">Chargement…</div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-sm text-silver-500">Aucune notification pour le moment.</div>
            ) : (
              <div className="p-2 sm:p-2.5">
                {notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={async () => {
                    if (!notification.readAt) {
                      await markAsRead(notification.id)
                    }
                    setOpen(false)
                    if (notification.url) {
                      router.push(notification.url)
                    }
                  }}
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
                      <p className="mt-1 text-xs leading-5 text-silver-400 line-clamp-2">
                        {notification.body}
                      </p>
                    </div>
                    {!notification.readAt && (
                      <span className="mt-1 h-2.5 w-2.5 bg-gold-500 flex-shrink-0" aria-hidden="true" />
                    )}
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
      )}
    </div>
  )
}
