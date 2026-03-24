import ProductCardSkeleton from '@/components/skeletons/ProductCardSkeleton'
import { Skeleton } from '@/components/ui/Skeleton'

export default function ProfilePageSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-20 pt-24">
      <div className="mx-auto max-w-5xl px-4 md:px-8">
        <div className="py-8">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="mt-3 h-10 w-44 rounded sm:h-12 sm:w-56" />
          <Skeleton className="mt-4 h-0.5 w-12 rounded-full" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-lg border border-[#e2e8f0] bg-white p-6">
              <Skeleton className="mb-5 h-5 w-32 rounded" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Skeleton className="mb-2 h-3 w-20 rounded" />
                  <Skeleton className="h-11 w-full rounded-md" />
                </div>
                <div>
                  <Skeleton className="mb-2 h-3 w-16 rounded" />
                  <Skeleton className="h-11 w-full rounded-md" />
                </div>
                <div>
                  <Skeleton className="mb-2 h-3 w-24 rounded" />
                  <Skeleton className="h-11 w-full rounded-md" />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Skeleton className="h-10 w-36 rounded-md" />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#e2e8f0] bg-white p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <Skeleton className="h-5 w-32 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>

              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="rounded-[14px] border border-[#e2e8f0] bg-white p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <Skeleton className="h-3 w-28 rounded" />
                        <Skeleton className="h-3 w-20 rounded" />
                        <Skeleton className="h-5 w-24 rounded-full" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-5 w-20 rounded" />
                        <Skeleton className="h-4 w-4 rounded-full" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-lg border border-[#e2e8f0] bg-white p-5">
              <Skeleton className="mb-4 h-4 w-24 rounded" />
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-11 w-full rounded-lg" />
                ))}
                <Skeleton className="mt-3 h-11 w-full rounded-lg" />
              </div>
            </div>

            <div className="rounded-lg border border-[#e2e8f0] bg-white p-5">
              <Skeleton className="mb-4 h-4 w-36 rounded" />
              <div className="grid grid-cols-2 gap-2.5">
                {Array.from({ length: 4 }).map((_, index) => (
                  <ProductCardSkeleton key={index} />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
