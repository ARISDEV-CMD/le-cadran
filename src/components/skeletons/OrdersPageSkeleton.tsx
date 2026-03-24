import { Skeleton } from '@/components/ui/Skeleton'

export default function OrdersPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-20 pt-24">
      <div className="mx-auto max-w-4xl px-4 md:px-8">
        <div className="py-8">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="mt-3 h-10 w-52 rounded sm:h-12 sm:w-64" />
          <Skeleton className="mt-4 h-0.5 w-12 rounded-full" />
        </div>

        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-lg border border-[#e2e8f0] bg-white p-5">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28 rounded" />
                  <Skeleton className="h-3 w-24 rounded" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-4 w-4 rounded-full" />
                </div>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {Array.from({ length: 4 }).map((__, thumbIndex) => (
                    <Skeleton key={thumbIndex} className="h-12 w-12 rounded-md border-2 border-white" />
                  ))}
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-6 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
