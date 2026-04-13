import StoreAssistantClient from '@/components/assistant/StoreAssistantClient'

export const metadata = {
  title: 'Assistant IA - Le Cadran',
}

export const dynamic = 'force-dynamic'

export default function ShopAssistantPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f5f8ff_0%,#ffffff_42%)]">
      <StoreAssistantClient />
    </div>
  )
}
