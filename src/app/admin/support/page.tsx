import { Metadata } from 'next'
import AdminStreamChat from '@/components/admin/AdminStreamChat'

export const metadata: Metadata = { title: 'Messagerie (Stream)' }

export default function AdminSupportPage() {
  return (
    <div className="space-y-6 animate-fade-in flex flex-col h-[calc(100vh-6rem)]">
      <div>
        <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Support en Direct</p>
        <h1 className="text-2xl font-display text-white">Messagerie</h1>
      </div>

      <div className="flex-1 bg-dark-500 border border-dark-200 overflow-hidden relative">
        <AdminStreamChat />
      </div>
    </div>
  )
}

