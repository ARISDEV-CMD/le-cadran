import type { Metadata } from 'next'

import { CONTACT } from '@/lib/contact'

const FALLBACK_SITE_URL = 'https://le-cadran.vercel.app'
const DEFAULT_OG_IMAGE_PATH = '/images/banair/main_banair.png'

export const SITE_NAME = 'Le Cadran'
export const DEFAULT_SEO_TITLE = 'Le Cadran | Montres, bijoux et accessoires au Cameroun'
export const DEFAULT_SEO_DESCRIPTION =
  'Le Cadran propose des montres, bijoux et accessoires avec livraison a Douala et partout au Cameroun.'

function normalizeUrl(value: string) {
  return value.replace(/\/+$/, '')
}

export function getSiteUrl() {
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
  const candidate = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || vercelUrl || FALLBACK_SITE_URL
  return normalizeUrl(candidate)
}

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) return path
  return new URL(path.startsWith('/') ? path : `/${path}`, `${getSiteUrl()}/`).toString()
}

export function buildUrl(pathname: string, params?: URLSearchParams) {
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  const query = params?.toString()
  return query ? `${normalizedPath}?${query}` : normalizedPath
}

export function buildRobots(index: boolean, follow: boolean): Metadata['robots'] {
  return {
    index,
    follow,
    googleBot: {
      index,
      follow,
      noimageindex: !index,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  }
}

export function getDefaultOgImages(path = DEFAULT_OG_IMAGE_PATH) {
  return [
    {
      url: absoluteUrl(path),
      width: 1200,
      height: 630,
      alt: `${SITE_NAME} - Montres et bijoux`,
    },
  ]
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: getSiteUrl(),
    logo: absoluteUrl('/logo/default-monochrome.svg'),
    email: CONTACT.email,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: CONTACT.whatsappDisplay,
        contactType: 'customer support',
        areaServed: 'CM',
        availableLanguage: ['fr', 'en'],
      },
    ],
  }
}

export function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getSiteUrl(),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${absoluteUrl('/catalogue')}?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function buildProductJsonLd(input: {
  name: string
  description: string
  url: string
  images: string[]
  price: number
  currency?: string
  availability: 'https://schema.org/InStock' | 'https://schema.org/OutOfStock'
  brand?: string | null
  category?: string | null
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description,
    image: input.images,
    brand: input.brand
      ? {
          '@type': 'Brand',
          name: input.brand,
        }
      : undefined,
    category: input.category ?? undefined,
    offers: {
      '@type': 'Offer',
      url: input.url,
      priceCurrency: input.currency ?? 'XAF',
      price: input.price,
      availability: input.availability,
      itemCondition: 'https://schema.org/NewCondition',
      priceValidUntil: '2027-12-31',
    },
  }
}
