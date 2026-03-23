import ShopShell from '@/components/layout/ShopShell'
import ShopHomePage from './shop/page'

export const dynamic = 'force-dynamic'

export default async function RootPage() {
  return (
    <ShopShell>
      <ShopHomePage />
    </ShopShell>
  )
}
