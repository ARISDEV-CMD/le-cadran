importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js')

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

const fallbackFirebaseConfig = {
  apiKey: "AIzaSyBKut9hXFvWdfXjmkbuw56OQVS7Zzm_FO4",
  authDomain: "le-cadran-44761.firebaseapp.com",
  projectId: "le-cadran-44761",
  storageBucket: "le-cadran-44761.firebasestorage.app",
  messagingSenderId: "675117641234",
  appId: "1:675117641234:web:807e188fccf894eca272cb"
}

function getFirebaseConfig() {
  try {
    const url = new URL(self.location.href)
    const queryConfig = {
      apiKey: url.searchParams.get('apiKey'),
      authDomain: url.searchParams.get('authDomain'),
      projectId: url.searchParams.get('projectId'),
      storageBucket: url.searchParams.get('storageBucket'),
      messagingSenderId: url.searchParams.get('messagingSenderId'),
      appId: url.searchParams.get('appId'),
    }

    if (queryConfig.apiKey && queryConfig.projectId && queryConfig.messagingSenderId && queryConfig.appId) {
      return queryConfig
    }
  } catch (error) {
    console.error('[firebase-messaging-sw.js] Failed to parse Firebase config from service worker URL', error)
  }

  return fallbackFirebaseConfig
}

const firebaseConfig = getFirebaseConfig()

firebase.initializeApp(firebaseConfig)
const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload)
  const notificationTitle = payload?.notification?.title || 'Le Cadran'
  const notificationData = payload?.data || {}
  const notificationOptions = {
    body: payload?.notification?.body || '',
    icon: '/favicon-192.png',
    badge: '/favicon-192.png',
    data: notificationData,
    requireInteraction: true,
    renotify: true,
    silent: false,
    tag: notificationData.notificationId || notificationData.type || 'le-cadran',
    vibrate: [160, 80, 160],
  }

  self.registration.showNotification(notificationTitle, notificationOptions)
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const targetUrl = event.notification?.data?.url || '/'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl)
          return client.focus()
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})
