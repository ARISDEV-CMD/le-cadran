import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

export default function ProductCardSkeleton({
  flat = false,
}: {
  flat?: boolean
}) {
  return (
    <div
      className={cn(
        'overflow-hidden bg-white',
        flat ? 'border-0 shadow-none' : 'rounded-lg border border-[#e2e8f0] shadow-sm'
      )}
    >
      <div className="relative m-1 mb-0 aspect-[4/3] overflow-hidden rounded-[8px] bg-white sm:m-1.5 sm:rounded-[10px] sm:aspect-square">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(36,188,184,0.08),transparent_58%)]" />
        <Skeleton className="h-full w-full rounded-[8px] sm:rounded-[10px]" />
        <Skeleton className="absolute left-1/2 top-1/2 h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-[18px]" />
        <div className="absolute left-2 top-2 flex max-w-[42%] flex-col gap-1 sm:left-2.5 sm:top-2.5 sm:max-w-none">
          <Skeleton className="h-4 w-10 rounded sm:h-5 sm:w-12" />
          <Skeleton className="h-4 w-14 rounded sm:h-5 sm:w-20" />
        </div>
        <Skeleton className="absolute right-2 top-2 h-7 w-7 rounded-full sm:right-2.5 sm:top-2.5 sm:h-[30px] sm:w-[30px]" />
        {!flat ? (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-[#0d1b3e]/10 px-3 py-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        ) : null}
      </div>

      <div className={cn('flex flex-col p-2 sm:p-2.5', flat && 'pt-1')}>
        <Skeleton className="mb-1 h-3 w-16 rounded sm:w-20" />
        <Skeleton className="mb-1.5 h-4 w-[88%] rounded" />
        <Skeleton className="mb-2 h-4 w-[70%] rounded" />
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="mt-1 h-3 w-[78%] rounded" />

        <div className="mt-3 flex items-baseline gap-2">
          <Skeleton className="h-5 w-20 rounded sm:h-6 sm:w-24" />
          <Skeleton className="h-4 w-10 rounded sm:w-12" />
          <Skeleton className="h-3 w-12 rounded sm:w-14" />
        </div>

        {!flat ? (
          <Skeleton className="mt-3 h-9 w-full rounded-[10px]" />
        ) : (
          <div className="mt-2 space-y-2">
            <Skeleton className="h-3 w-[80%] rounded" />
            <Skeleton className="h-3 w-[56%] rounded" />
          </div>
        )}
      </div>
    </div>
  )
}
