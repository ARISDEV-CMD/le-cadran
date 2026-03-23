import { prisma } from '@/lib/prisma'
import SettingsForm from '@/components/admin/SettingsForm'
import PushTestPanel from '@/components/admin/PushTestPanel'

export const metadata = { title: 'Paramètres' }

export default async function AdminSettingsPage() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 'main' } })

  const initial = {
    shopName: settings?.shopName ?? 'Le Cadran',
    whatsapp: settings?.whatsapp ?? null,
    email: settings?.email ?? null,
    address: settings?.address ?? null,
    freeShippingThreshold: settings?.freeShippingThreshold ?? 100000,
    shippingCost: settings?.shippingCost ?? 3000,
    currency: settings?.currency ?? 'XAF',
    updatedAtIso: settings?.updatedAt ? settings.updatedAt.toISOString() : null,
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Administration</p>
        <h1 className="text-2xl font-display text-white">Paramètres</h1>
        <p className="text-xs text-silver-500 font-sans mt-2">
          Configurez les informations de la boutique et les règles de livraison.
        </p>
      </div>

      <div className="bg-dark-500 border border-dark-200 p-6">
        <SettingsForm initial={initial} />
      </div>

      <PushTestPanel />
    </div>
  )
}
