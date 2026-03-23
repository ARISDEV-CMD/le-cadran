import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function CataloguePageSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      <div className="page-shell py-4 sm:py-8">
        <div className="surface-card overflow-hidden">
          <div className="grid gap-4 px-4 py-4 sm:px-7 sm:py-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:py-8">
            <div>
              <Skeleton className="h-3 w-20 rounded sm:h-4 sm:w-24" />
              <Skeleton className="mt-3 h-8 w-56 rounded sm:h-11 sm:w-80" />
              <Skeleton className="mt-3 h-4 w-full max-w-2xl rounded" />
              <Skeleton className="mt-2 h-4 w-[82%] max-w-xl rounded" />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="surface-card-muted px-3 py-3 sm:px-4 sm:py-4">
                  <Skeleton className="h-3 w-14 rounded sm:w-16" />
                  <Skeleton className="mt-3 h-7 w-10 rounded sm:h-8 sm:w-14" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="page-shell pb-8 sm:pb-12">
        <div className="mb-4 flex flex-col gap-3 sm:mb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10 w-28 rounded-full" />
            <div className="flex gap-1.5 overflow-hidden sm:flex-wrap">
              {Array.from({ length: 4 }).map((_, index) => (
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
      </div>
    </div>
  )
}
