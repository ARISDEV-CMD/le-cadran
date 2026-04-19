import type { Metadata } from 'next'
import { Suspense } from 'react'
import Script from 'next/script'
import { Poppins } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import AuthProvider from '@/components/providers/AuthProvider'
import GuestSignupPrompt from '@/components/auth/GuestSignupPrompt'
import CookieConsent from '@/components/privacy/CookieConsent'
import StreamChatWidget from '@/components/chat/StreamChatWidget'
import PushNotificationManager from '@/components/notifications/PushNotificationManager'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  title: {
    default: 'Le Cadran - Montres & Bijoux de Luxe',
    template: '%s | Le Cadran',
  },
  description: 'Boutique en ligne de montres et bijoux de luxe. Livraison à Douala et partout au Cameroun.',
  keywords: ['montres', 'bijoux', 'luxe', 'Cameroun', 'Douala', 'Le Cadran', 'chaînes', 'horlogerie'],
  authors: [{ name: 'Le Cadran' }],
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' },
      { url: '/favicon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [
      { url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: 'Le Cadran',
    title: 'Le Cadran - Montres & Bijoux de Luxe',
    description: 'Boutique en ligne de montres et bijoux de luxe. Livraison à Douala et partout au Cameroun.',
  },
  robots: { index: true, follow: true },
  manifest: '/manifest.json',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fbfcfe',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" suppressHydrationWarning className={poppins.variable}>
      <head>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-WHJVW9V6');`}
        </Script>
      </head>
      <body className={`${poppins.className} theme-light`}>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-WHJVW9V6"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <AuthProvider>
          <PushNotificationManager />
          <Suspense fallback={null}>
            <GuestSignupPrompt />
          </Suspense>
          {children}
          <CookieConsent />
          <Suspense fallback={null}>
            <StreamChatWidget />
          </Suspense>
        </AuthProvider>
        <Toaster
          position="bottom-right"
          gutter={8}
          containerStyle={{ bottom: 20, right: 20 }}
          toastOptions={{
            duration: 3000, // Durée par défaut réduite
            style: {
              background: '#ffffff',
              color: '#1d2850',
              border: '1px solid #dfe6f2',
              boxShadow: '0 18px 45px rgba(15,22,40,0.12)',
              fontFamily: 'Poppins, sans-serif',
              fontSize: '13px',
              padding: '12px 16px',
            },
            success: {
              duration: 2000, // Les messages de succès disparaissent plus vite
              iconTheme: { primary: '#24d5d1', secondary: '#ffffff' },
            },
            error: {
              duration: 4000, // On garde les erreurs un peu plus longtemps pour info
            }
          }}
        />
      </body>
    </html>
  )
}
