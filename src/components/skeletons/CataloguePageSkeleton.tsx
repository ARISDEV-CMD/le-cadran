import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function CataloguePageSkeleton() {
  return (
    <div className="min-h-full bg-white">
      <div className="page-shell pt-4 pb-1 sm:pt-8 sm:pb-2">
        <div className="surface-card overflow-hidden">
          <div className="px-4 py-4 sm:px-7 sm:py-6 lg:py-7">
            <div>
              <Skeleton className="h-3 w-20 rounded sm:h-4 sm:w-24" />
              <Skeleton className="mt-3 h-8 w-56 rounded sm:h-11 sm:w-80" />
              <Skeleton className="mt-3 h-4 w-full max-w-2xl rounded" />
              <Skeleton className="mt-2 h-4 w-[82%] max-w-xl rounded" />
            </div>
          </div>
        </div>
      </div>

      <div className="page-shell pt-1 pb-8 sm:pt-2 sm:pb-12">
        <div className="mb-4 hidden flex-col gap-3 sm:mb-6 sm:flex lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3">
            <div className="flex gap-1.5 overflow-hidden sm:flex-wrap">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-20 rounded-full" />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <Skeleton className="h-10 flex-1 rounded-full sm:w-44 sm:flex-none" />
            <Skeleton className="h-10 w-24 rounded-full" />
          </div>
        </div>

        <div className="grid gap-2 sm:gap-2.5 lg:gap-3.5 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <ProductCardSkeleton key={index} flat />
          ))}
        </div>

        <div className="fixed bottom-5 left-1/2 z-30 h-12 w-[190px] -translate-x-1/2 rounded-full sm:hidden">
          <Skeleton className="h-full w-full rounded-full" />
        </div>
      </div>
    </div>
  )
}
