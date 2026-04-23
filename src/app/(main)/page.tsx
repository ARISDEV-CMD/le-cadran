import type { Metadata } from 'next'

import {
  buildRobots,
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_TITLE,
  getDefaultOgImages,
} from '@/lib/seo'
import ShopHomePage from './shop/page'

export const metadata: Metadata = {
  title: {
    absolute: DEFAULT_SEO_TITLE,
  },
  description: DEFAULT_SEO_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  openGraph: {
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
}

export const revalidate = 300

export default async function RootPage() {
  return <ShopHomePage />
}
