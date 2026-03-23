'use client'

import {
  registerFirebaseMessagingServiceWorker,
  requestForToken,
} from '@/lib/firebase'

const SUPPORT_VISITOR_TOKEN_KEY = 'lc_support_conversation_token'
const LEGACY_VISITOR_TOKEN_KEY = 'visitor_token'

type SyncPushDeviceResult =
  | { ok: true; token: string }
  | {
      ok: false
      reason:
        | 'unsupported'
        | 'permission_denied'
        | 'invalid_vapid_key'
        | 'token_unavailable'
        | 'backend_error'
      error?: string
    }

function getConfiguredVapidKey() {
  return process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim() || ''
}

function getVisitorToken() {
  try {
    return (
      localStorage.getItem(SUPPORT_VISITOR_TOKEN_KEY) ||
      localStorage.getItem(LEGACY_VISITOR_TOKEN_KEY) ||
      ''
    )
  } catch {
    return ''
  }
}

export async function syncCurrentPushDevice(): Promise<SyncPushDeviceResult> {
  return syncPushDeviceWithReason('session_sync')
}

export async function syncPushDeviceWithReason(
  reason: 'session_sync' | 'visitor_sync' | 'manual_test' = 'session_sync'
): Promise<SyncPushDeviceResult> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, reason: 'unsupported' }
  }

  const vapidKey = getConfiguredVapidKey()
  if (!vapidKey || vapidKey.length < 80) {
    return {
      ok: false,
      reason: 'invalid_vapid_key',
      error:
        'La clé VAPID Firebase configurée est invalide ou incomplète. Récupérez la clé publique Web Push dans Firebase Console > Cloud Messaging.',
    }
  }

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }

  if (permission !== 'granted') {
    return { ok: false, reason: 'permission_denied' }
  }

  const registration = await registerFirebaseMessagingServiceWorker()
  const token = await requestForToken(registration)

  if (!token) {
    return { ok: false, reason: 'token_unavailable' }
  }

  const response = await fetch('/api/push/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      visitorToken: getVisitorToken(),
      deviceType: 'web',
      reason,
    }),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    return {
      ok: false,
      reason: 'backend_error',
      error: data?.error || 'Impossible d’enregistrer cet appareil',
    }
  }

  return { ok: true, token }
}
