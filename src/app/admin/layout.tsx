import type { Metadata } from 'next'

import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { buildRobots } from '@/lib/seo'

export const metadata: Metadata = {
  title: { template: '%s | Admin Le Cadran', default: 'Administration' },
  robots: buildRobots(false, false),
}
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
    redirect('/auth/login?callbackUrl=/admin')
  }

  return (
    <div className="flex min-h-screen bg-dark-700">
      <AdminSidebar />
      <main className="flex-1 ml-64 p-8 overflow-auto">{children}</main>
    </div>
  )
}
