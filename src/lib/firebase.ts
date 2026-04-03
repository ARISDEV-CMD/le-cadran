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

export const FCM_SERVICE_WORKER_PATH = '/firebase-messaging-sw.js?v=20260403'
export const FCM_SERVICE_WORKER_SCOPE = '/firebase-cloud-messaging-push-scope'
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

  return navigator.serviceWorker.register(FCM_SERVICE_WORKER_PATH, {
    scope: FCM_SERVICE_WORKER_SCOPE,
    updateViaCache: 'none',
  })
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
