const {
  default: withPWA,
} = require('@ducanh2912/next-pwa')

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
const nextConfig = {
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
    serverActions: { allowedOrigins: ['localhost:3000'] },
  },
}

module.exports = withPWAConfig(nextConfig)
