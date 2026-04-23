import type { Metadata } from 'next'

import { buildRobots } from '@/lib/seo'

export const metadata: Metadata = {
  robots: buildRobots(false, false),
}

export default function AssistantLayout({ children }: { children: React.ReactNode }) {
  return children
}
