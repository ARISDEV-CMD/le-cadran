'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import { subscribeToForegroundMessages } from '@/lib/firebase'
import { syncPushDeviceWithReason } from '@/lib/push-client'
import { emitNotificationsChanged } from '@/hooks/useNotifications'

function playForegroundNotificationTone() {
  if (typeof window === 'undefined') return

  const AudioContextClass =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioContextClass) return

  try {
    const audioContext = new AudioContextClass()
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    const now = audioContext.currentTime

    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(880, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

    oscillator.connect(gain)
    gain.connect(audioContext.destination)

    void audioContext.resume()
    oscillator.start(now)
    oscillator.stop(now + 0.24)
    window.setTimeout(() => {
      void audioContext.close()
    }, 320)
  } catch (error) {
    console.error('[FCM] Audio feedback error:', error)
  }
}

export default function PushNotificationManager() {
  const { status, data: session } = useSession()

  useEffect(() => {
    let cancelled = false

    async function registerCurrentToken() {
      try {
        const result = await syncPushDeviceWithReason('session_sync')
        if (cancelled || result.ok) return

        if (result.reason !== 'permission_denied') {
          console.error('[FCM] Device sync failed:', result)
        }
      } catch (error) {
        console.error('[FCM] Registration error:', error)
      }
    }

    let unsubscribeForeground: (() => void) | undefined

    registerCurrentToken()

    void subscribeToForegroundMessages((payload: any) => {
      if (cancelled) return
      const title = payload?.notification?.title || 'Notification'
      const body = payload?.notification?.body || ''
      const targetUrl =
        typeof payload?.data?.url === 'string' && payload.data.url.length > 0
          ? payload.data.url
          : null

      playForegroundNotificationTone()
      emitNotificationsChanged()

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          const notification = new Notification(title, {
            body,
            icon: '/logo/high-resolution-color-logo.png',
            badge: '/logo/high-resolution-color-logo.png',
            data: payload?.data || {},
            tag: payload?.data?.notificationId || payload?.data?.type || 'le-cadran',
            requireInteraction: true,
          })
          notification.onclick = () => {
            notification.close()
            window.focus()
            if (targetUrl) {
              window.location.assign(targetUrl)
            }
          }
        } catch (error) {
          console.error('[FCM] Native foreground notification error:', error)
        }
      }

      toast.success(
        <div>
          <p className="font-bold">{title}</p>
          <p className="text-sm">{body}</p>
        </div>,
        { duration: 6000 }
      )
    })
      .then((unsubscribe) => {
        unsubscribeForeground = unsubscribe
      })
      .catch((error) => {
        console.error('[FCM] Foreground listener error:', error)
      })

    const handlePushContextChanged = () => {
      void syncPushDeviceWithReason('visitor_sync')
    }

    window.addEventListener('lc:push-context-changed', handlePushContextChanged)

    return () => {
      cancelled = true
      window.removeEventListener('lc:push-context-changed', handlePushContextChanged)
      unsubscribeForeground?.()
    }
  }, [status, session?.user?.id])

  return null
}
