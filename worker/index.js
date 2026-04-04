// Attach Firebase Cloud Messaging handlers to the main PWA service worker.
// This avoids having two different service workers competing for the root scope.
importScripts('/firebase-messaging-sw.js')
