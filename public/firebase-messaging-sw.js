importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js')

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// The Firebase config will be replaced or managed via env variables in a real scenario
// For now, these are placeholders that the user must fill
const firebaseConfig = {
  apiKey: "AIzaSyBKut9hXFvWdfXjmkbuw56OQVS7Zzm_FO4",
  authDomain: "le-cadran-44761.firebaseapp.com",
  projectId: "le-cadran-44761",
  storageBucket: "le-cadran-44761.firebasestorage.app",
  messagingSenderId: "675117641234",
  appId: "1:675117641234:web:807e188fccf894eca272cb"
}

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
