import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function CataloguePageSkeleton() {
  return (
    <div className="min-h-full bg-white">
      <Skeleton className="relative left-1/2 right-1/2 h-[120px] w-screen -translate-x-1/2 sm:h-[150px] lg:h-[240px] xl:h-[270px]" />

      <div className="page-shell pt-4 pb-8 sm:pt-5 sm:pb-8">
        <div className="mb-5 hidden sm:mb-6 sm:flex sm:justify-end">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-[156px] rounded-[12px]" />
            <Skeleton className="h-10 w-[210px] rounded-[12px]" />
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
