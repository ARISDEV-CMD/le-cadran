import type { Metadata } from 'next'
import { Suspense } from 'react'
import Script from 'next/script'
import { Poppins } from 'next/font/google'

import './globals.css'

import GuestSignupPrompt from '@/components/auth/GuestSignupPrompt'
import StreamChatWidget from '@/components/chat/StreamChatWidget'
import PushNotificationManager from '@/components/notifications/PushNotificationManager'
import CookieConsent from '@/components/privacy/CookieConsent'
import AuthProvider from '@/components/providers/AuthProvider'
import {
  buildOrganizationJsonLd,
  buildRobots,
  buildWebsiteJsonLd,
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_TITLE,
  getDefaultOgImages,
  getSiteUrl,
  SITE_NAME,
} from '@/lib/seo'
import { Toaster } from 'react-hot-toast'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: SITE_NAME,
  title: {
    default: DEFAULT_SEO_TITLE,
    template: '%s | Le Cadran',
  },
  description: DEFAULT_SEO_DESCRIPTION,
  keywords: ['montres', 'bijoux', 'accessoires', 'horlogerie', 'Cameroun', 'Douala', 'Le Cadran'],
  authors: [{ name: SITE_NAME }],
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' },
      { url: '/favicon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: SITE_NAME,
    url: '/',
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    images: getDefaultOgImages(),
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    images: getDefaultOgImages().map((image) => image.url),
  },
  robots: buildRobots(true, true),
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebsiteJsonLd()) }}
        />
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
            duration: 3000,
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
              duration: 2000,
              iconTheme: { primary: '#24d5d1', secondary: '#ffffff' },
            },
            error: {
              duration: 4000,
            },
          }}
        />
      </body>
    </html>
  )
}
