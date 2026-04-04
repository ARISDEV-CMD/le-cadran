const {
  default: withPWA,
} = require('@ducanh2912/next-pwa')
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants')

const PRIVATE_PAGE_PATTERN = /^\/(?:auth(?:\/|$)|admin(?:\/|$)|shop\/(?:checkout|orders(?:\/|$)|profile(?:\/|$)|club(?:\/|$)))/
const PRIVATE_API_PATTERN = /^\/api\/(?:auth(?:\/|$)|cart(?:\/|$)|wishlist(?:\/|$)|notifications(?:\/|$)|orders(?:\/|$)|users\/me(?:\/|$)|push\/register(?:\/|$)|privacy\/consent(?:\/|$)|support\/conversations(?:\/|$)|payment\/mobile-money(?:\/|$))/

const withPWAConfig = withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  extendDefaultRuntimeCaching: true,
  runtimeCaching: [
    {
      urlPattern: ({ sameOrigin, url }) => sameOrigin && PRIVATE_API_PATTERN.test(url.pathname),
      handler: 'NetworkOnly',
      method: 'GET',
    },
    {
      urlPattern: ({ sameOrigin, url, request }) =>
        sameOrigin &&
        request.headers.get('RSC') === '1' &&
        PRIVATE_PAGE_PATTERN.test(url.pathname),
      handler: 'NetworkOnly',
      method: 'GET',
    },
    {
      urlPattern: ({ sameOrigin, url }) => sameOrigin && PRIVATE_PAGE_PATTERN.test(url.pathname),
      handler: 'NetworkOnly',
      method: 'GET',
    },
  ],
})

/** @type {import('next').NextConfig} */
const sharedNextConfig = {
  cleanDistDir: true,
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'utfs.io' },
      { protocol: 'https', hostname: 'uploadthing.com' },
    ],
  },
  experimental: {
    after: true,
    serverActions: {
      allowedOrigins: (
        process.env.NEXT_SERVER_ACTIONS_ALLOWED_ORIGINS || 'localhost:3000'
      )
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    },
  },
}

module.exports = (phase) => {
  const isDevelopmentServer = phase === PHASE_DEVELOPMENT_SERVER

  return withPWAConfig({
    ...sharedNextConfig,
    // Keep dev and production artifacts isolated so stale server chunks
    // from a failed build don't break the development server, and vice versa.
    distDir: isDevelopmentServer ? '.next-dev' : '.next',
  })
}
