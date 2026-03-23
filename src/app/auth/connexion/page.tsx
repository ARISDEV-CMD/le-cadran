import { Suspense } from 'react'
import LoginPageClient from '@/components/auth/LoginPageClient'

export default function ConnexionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-dark-700" />}>
      <LoginPageClient />
    </Suspense>
  )
}
