import { Skeleton } from '@/components/ui/Skeleton'

export default function OrderDetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-20 pt-24">
      <div className="mx-auto max-w-4xl px-4 md:px-8">
        <div className="py-8">
          <div className="mb-5 flex items-center gap-2">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-28 rounded" />
          </div>
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="mt-3 h-10 w-52 rounded sm:h-12 sm:w-64" />
          <Skeleton className="mt-3 h-4 w-56 rounded" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-lg border border-[#e2e8f0] bg-white p-6">
              <Skeleton className="mb-6 h-4 w-28 rounded" />
              <div className="relative">
                <Skeleton className="absolute left-4 right-4 top-4 h-1 rounded-full" />
                <div className="relative flex justify-between">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex flex-col items-center gap-2">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <Skeleton className="h-3 w-12 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#e2e8f0] bg-white p-6">
              <Skeleton className="mb-5 h-4 w-24 rounded" />
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex gap-4 border-b border-[#f1f5f9] pb-4 last:border-0">
                    <Skeleton className="h-16 w-16 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-[75%] rounded" />
                      <Skeleton className="h-3 w-28 rounded" />
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                    <Skeleton className="h-4 w-20 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-[#e2e8f0] bg-white p-5">
              <Skeleton className="mb-4 h-4 w-28 rounded" />
              <div className="space-y-3 border-b border-[#f1f5f9] pb-3">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <Skeleton className="h-3 w-20 rounded" />
                    <Skeleton className="h-4 w-16 rounded" />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-b border-[#f1f5f9] py-4">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-6 w-24 rounded" />
              </div>
              <div className="mt-4 space-y-2">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <Skeleton className="h-3 w-24 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#e2e8f0] bg-white p-5">
              <Skeleton className="mb-4 h-4 w-24 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-3 w-[82%] rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
              <Skeleton className="mt-5 h-10 w-full rounded-lg" />
            </div>

            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}
