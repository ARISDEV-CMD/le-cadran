import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function CataloguePageSkeleton() {
  return (
    <div className="min-h-full bg-white">
      <div className="page-shell pt-4 pb-8 sm:pt-7 sm:pb-8">
        <div className="mb-5 flex flex-col gap-4 sm:mb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="max-w-2xl">
            <Skeleton className="h-3 w-20 rounded sm:h-4 sm:w-24" />
            <Skeleton className="mt-3 h-8 w-56 rounded sm:h-11 sm:w-80" />
            <Skeleton className="mt-3 h-4 w-full max-w-2xl rounded" />
            <Skeleton className="mt-2 h-4 w-[82%] max-w-xl rounded" />
            <Skeleton className="mt-3 h-4 w-40 rounded" />
          </div>

          <div className="hidden sm:flex sm:justify-end lg:min-w-[420px]">
            <div className="flex items-center gap-3 rounded-[18px] border border-[#d7deec] bg-white px-3 py-2 shadow-[0_18px_38px_rgba(13,27,62,0.08)]">
              <Skeleton className="h-10 w-[156px] rounded-[12px]" />
              <Skeleton className="h-10 w-[210px] rounded-[12px]" />
              <Skeleton className="h-10 w-24 rounded-full" />
            </div>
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
