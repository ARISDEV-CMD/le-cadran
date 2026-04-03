'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { NotificationType } from '@prisma/client'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'

const NOTIFICATION_EVENT = 'lc:notifications-changed'

export type ClientNotification = {
  id: string
  type: NotificationType
  title: string
  body: string
  url: string | null
  data: Record<string, unknown> | null
  readAt: string | null
  createdAt: string
}

type NotificationsResponse = {
  notifications: ClientNotification[]
  unreadCount: number
  unreadByType: Record<NotificationType, number>
}

const EMPTY_COUNTS: Record<NotificationType, number> = {
  SYSTEM: 0,
  ACCOUNT: 0,
  ORDER: 0,
  SUPPORT: 0,
}

const EMPTY_RESPONSE: NotificationsResponse = {
  notifications: [],
  unreadCount: 0,
  unreadByType: EMPTY_COUNTS,
}

const announcedNotificationIds = new Set<string>()
let announcedNotificationsPrimedForUser: string | null = null

function primeNotificationFeed(userId: string | null, notifications: ClientNotification[]) {
  if (announcedNotificationsPrimedForUser !== userId) {
    announcedNotificationIds.clear()
    announcedNotificationsPrimedForUser = userId
  }

  for (const notification of notifications) {
    announcedNotificationIds.add(notification.id)
  }
}

function toastFreshNotifications(userId: string | null, notifications: ClientNotification[]) {
  if (announcedNotificationsPrimedForUser !== userId) {
    primeNotificationFeed(userId, notifications)
    return
  }

  const freshUnread = notifications.filter((notification) => {
    if (notification.readAt) return false
    if (announcedNotificationIds.has(notification.id)) return false
    return true
  })

  for (const notification of notifications) {
    announcedNotificationIds.add(notification.id)
  }

  if (freshUnread.length === 0) return

  if (freshUnread.length === 1) {
    const notification = freshUnread[0]
    toast.success(`${notification.title}${notification.body ? `: ${notification.body}` : ''}`, {
      id: `notification-${notification.id}`,
      duration: 5000,
    })
    return
  }

  toast.success(`${freshUnread.length} nouvelles notifications reçues.`, {
    id: `notifications-batch-${userId ?? 'guest'}`,
    duration: 5000,
  })
}

export function emitNotificationsChanged() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(NOTIFICATION_EVENT))
}

export function useNotifications({
  limit = 10,
  refreshMs = 20000,
  enabled = true,
}: {
  limit?: number
  refreshMs?: number
  enabled?: boolean
} = {}) {
  const { status, data: session } = useSession()
  const [state, setState] = useState<NotificationsResponse>(EMPTY_RESPONSE)
  const [loading, setLoading] = useState(false)
  const userId = session?.user?.id ?? null

  const refresh = useCallback(async () => {
    if (!enabled || status !== 'authenticated') {
      setState(EMPTY_RESPONSE)
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/notifications?limit=${limit}`, {
        cache: 'no-store',
      })

      if (!res.ok) {
        throw new Error('Impossible de récupérer les notifications')
      }

      const data = (await res.json()) as NotificationsResponse
      const notifications = Array.isArray(data.notifications) ? data.notifications : []

      toastFreshNotifications(userId, notifications)

      setState({
        notifications,
        unreadCount: Number(data.unreadCount ?? 0),
        unreadByType: {
          ...EMPTY_COUNTS,
          ...(data.unreadByType ?? {}),
        },
      })
    } catch (error) {
      console.error('[NOTIFICATIONS_FETCH]', error)
    } finally {
      setLoading(false)
    }
  }, [enabled, limit, status, userId])

  useEffect(() => {
    if (status === 'authenticated') return
    announcedNotificationIds.clear()
    announcedNotificationsPrimedForUser = null
  }, [status])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!enabled || status !== 'authenticated') return

    const onChanged = () => {
      void refresh()
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refresh()
      }
    }

    const interval = window.setInterval(() => {
      void refresh()
    }, refreshMs)

    window.addEventListener(NOTIFICATION_EVENT, onChanged)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener(NOTIFICATION_EVENT, onChanged)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled, refresh, refreshMs, status])

  const markAsRead = useCallback(async (notificationId: string) => {
    setState((current) => {
      const notification = current.notifications.find((item) => item.id === notificationId)
      if (!notification || notification.readAt) return current

      return {
        notifications: current.notifications.map((item) =>
          item.id === notificationId ? { ...item, readAt: new Date().toISOString() } : item
        ),
        unreadCount: Math.max(0, current.unreadCount - 1),
        unreadByType: {
          ...current.unreadByType,
          [notification.type]: Math.max(0, current.unreadByType[notification.type] - 1),
        },
      }
    })

    try {
      await fetch(`/api/notifications/${notificationId}`, {
        method: 'PATCH',
      })
      emitNotificationsChanged()
    } catch (error) {
      console.error('[NOTIFICATION_MARK_READ]', error)
      void refresh()
    }
  }, [refresh])

  const markAllAsRead = useCallback(async (types?: NotificationType[]) => {
    const typeSet = new Set(types ?? [])

    setState((current) => {
      const affectedNotifications = current.notifications.filter(
        (item) => !item.readAt && (!types?.length || typeSet.has(item.type))
      )

      if (affectedNotifications.length === 0) return current

      const nextUnreadByType = { ...current.unreadByType }
      for (const item of affectedNotifications) {
        nextUnreadByType[item.type] = Math.max(0, nextUnreadByType[item.type] - 1)
      }

      return {
        notifications: current.notifications.map((item) =>
          !item.readAt && (!types?.length || typeSet.has(item.type))
            ? { ...item, readAt: new Date().toISOString() }
            : item
        ),
        unreadCount: Math.max(0, current.unreadCount - affectedNotifications.length),
        unreadByType: nextUnreadByType,
      }
    })

    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ types }),
      })
      emitNotificationsChanged()
    } catch (error) {
      console.error('[NOTIFICATIONS_MARK_ALL]', error)
      void refresh()
    }
  }, [refresh])

  return useMemo(() => ({
    ...state,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
  }), [loading, markAllAsRead, markAsRead, refresh, state])
}
