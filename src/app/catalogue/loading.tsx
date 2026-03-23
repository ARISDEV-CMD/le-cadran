import ShopShell from '@/components/layout/ShopShell'
import CataloguePageSkeleton from '@/components/skeletons/CataloguePageSkeleton'

export default function Loading() {
  return (
    <ShopShell>
      <CataloguePageSkeleton />
    </ShopShell>
  )
}
