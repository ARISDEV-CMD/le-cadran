import type { Metadata } from 'next'

import { buildRobots } from '@/lib/seo'

export const metadata: Metadata = {
  title: {
    default: 'Compte',
    template: '%s | Compte Le Cadran',
  },
  robots: buildRobots(false, false),
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children
}
