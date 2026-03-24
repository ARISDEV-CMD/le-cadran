import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#fbfcfe] pb-12 pt-16 sm:pb-16 sm:pt-20">
      <div className="page-shell">
        <div className="flex flex-wrap items-center gap-2 py-4 sm:py-6">
          <Skeleton className="h-3 w-12 rounded" />
          <Skeleton className="h-3 w-3 rounded-full" />
          <Skeleton className="h-3 w-16 rounded" />
          <Skeleton className="h-3 w-3 rounded-full" />
          <Skeleton className="h-3 w-24 rounded" />
        </div>

        <div className="grid grid-cols-1 gap-5 rounded-[14px] bg-white p-3.5 sm:rounded-xl sm:p-5 lg:grid-cols-2 lg:gap-10 xl:gap-16 xl:p-8">
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl bg-[radial-gradient(circle_at_top,rgba(36,188,184,0.08),transparent_62%)]">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="absolute left-1/2 top-1/2 h-[56%] w-[56%] -translate-x-1/2 -translate-y-1/2 rounded-[22px]" />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="aspect-square rounded-lg" />
              ))}
            </div>
          </div>

          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center gap-3">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-3 w-3 rounded-full" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
            <Skeleton className="h-10 w-[85%] rounded sm:h-12" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-40 rounded" />
              <Skeleton className="h-5 w-14 rounded" />
            </div>
            <Skeleton className="h-4 w-28 rounded" />

            <div>
              <Skeleton className="mb-3 h-3 w-20 rounded" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-20 rounded-md" />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Skeleton className="h-11 w-36 rounded-md sm:h-12" />
              <div className="flex flex-1 gap-3">
                <Skeleton className="h-11 flex-1 rounded-md sm:h-12" />
                <Skeleton className="h-11 w-11 rounded-md sm:h-12 sm:w-12" />
              </div>
            </div>

            <div className="pt-3 sm:pt-4">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="mt-2 h-4 w-[92%] rounded" />
              <Skeleton className="mt-2 h-4 w-[78%] rounded" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-3 sm:gap-3 sm:pt-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="rounded-lg bg-[#fcfdff] p-2.5 sm:p-3">
                  <Skeleton className="mx-auto h-4 w-4 rounded-full" />
                  <Skeleton className="mx-auto mt-2 h-3 w-16 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-[14px] bg-white p-4 sm:mt-12 sm:rounded-xl sm:p-6">
          <Skeleton className="mb-5 h-8 w-44 rounded" />
          <div className="grid grid-cols-1 gap-0 overflow-hidden rounded-[14px] bg-[#fcfdff] md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 bg-white px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4">
                <Skeleton className="h-3 w-24 rounded sm:w-32" />
                <Skeleton className="h-4 w-32 rounded sm:w-44" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 sm:mt-12">
          <Skeleton className="mb-2 h-3 w-24 rounded" />
          <Skeleton className="mb-8 h-8 w-44 rounded" />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductCardSkeleton key={index} flat />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
