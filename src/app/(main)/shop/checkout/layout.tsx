import type { Metadata } from 'next'

import { buildRobots } from '@/lib/seo'

export const metadata: Metadata = {
  robots: buildRobots(false, false),
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children
}
