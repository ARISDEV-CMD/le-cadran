import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function ShopProductsPageSkeleton() {
  return (
    <div className="min-h-screen bg-white pb-20">
      <Skeleton className="relative left-1/2 right-1/2 h-[120px] w-screen -translate-x-1/2 sm:h-[165px] lg:h-[250px] xl:h-[300px]" />

      <div className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-5">
        <div className="flex gap-8">
          <aside className="hidden w-64 flex-shrink-0 lg:block">
            <div className="rounded-[18px] border border-[#e2e8f0] bg-white p-5 shadow-[0_16px_38px_rgba(13,27,62,0.08)]">
              <div className="flex items-center gap-2 border-b border-[#f1f5f9] pb-4">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-20 rounded" />
              </div>
              <div className="mt-5 space-y-5">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="space-y-2.5">
                    <Skeleton className="h-3 w-16 rounded" />
                    <Skeleton className="h-11 w-full rounded-md" />
                  </div>
                ))}
                <Skeleton className="h-12 w-full rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-4 grid grid-cols-2 gap-2 lg:hidden">
              <Skeleton className="h-9 rounded-[10px]" />
              <Skeleton className="h-9 rounded-[10px]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
              {Array.from({ length: 12 }).map((_, index) => (
                <ProductCardSkeleton key={index} flat />
              ))}
            </div>

            <div className="mt-10">
              <Skeleton className="mx-auto mb-3 h-4 w-28 rounded" />
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-[20px] border border-[#dbe4ef] bg-white p-2 shadow-[0_18px_38px_rgba(13,27,62,0.08)]">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton key={index} className="h-10 w-10 rounded-[12px]" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
