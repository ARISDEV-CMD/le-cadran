import { initializeApp, getApps, getApp } from 'firebase/app'
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
const PWA_SERVICE_WORKER_PATH = '/sw.js'

function buildFirebaseServiceWorkerPath() {
  const params = new URLSearchParams()
  params.set('v', '20260405')

  const publicConfigEntries = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }

  for (const [key, value] of Object.entries(publicConfigEntries)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      params.set(key, value.trim())
    }
  }

  return `/firebase-messaging-sw.js?${params.toString()}`
}

export const FCM_SERVICE_WORKER_PATH = buildFirebaseServiceWorkerPath()
export const FCM_NOTIFICATION_ICON_PATH = '/favicon-192.png'
export const FCM_NOTIFICATION_BADGE_PATH = '/favicon-192.png'

export const getFirebaseMessaging = async () => {
  const supported = await isSupported()
  if (!supported) {
    throw new Error('Firebase messaging is not supported in this browser')
  }

  const messaging = getMessaging(app)
  return messaging
}

export const registerFirebaseMessagingServiceWorker = async () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('Service workers are not supported in this browser')
  }

  const workerPath =
    process.env.NODE_ENV === 'production' ? PWA_SERVICE_WORKER_PATH : FCM_SERVICE_WORKER_PATH

  const registration = await navigator.serviceWorker.register(workerPath, {
    updateViaCache: 'none',
  })

  await registration.update().catch((error) => {
    console.warn('[FCM] Service worker update failed:', error)
  })

  return registration
}

export const requestForToken = async (serviceWorkerRegistration?: ServiceWorkerRegistration) => {
  try {
    const messaging = await getFirebaseMessaging()
    const currentToken = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration,
    })
    if (currentToken) {
      return currentToken
    } else {
      console.log('No registration token available. Request permission to generate one.')
    }
  } catch (err) {
    console.log('An error occurred while retrieving token. ', err)
  }
}

export const subscribeToForegroundMessages = async (
  onPayload: (payload: any) => void
) => {
  const messaging = await getFirebaseMessaging()
  return onMessage(messaging, onPayload)
}
