'use client'

import { cn } from '@/lib/utils'
import Loading01MotionIcon from './Loading01MotionIcon'

type WatchLoaderProps = {
  className?: string
  loop?: boolean
  autoplay?: boolean
  speed?: number
  ariaHidden?: boolean
  glow?: boolean
}

export default function WatchLoader({
  className,
  loop = true,
  autoplay = true,
  speed = 1,
  ariaHidden = true,
  glow = false,
}: WatchLoaderProps) {
  return (
    <div className={cn('relative', className)}>
      {glow ? (
        <div className="absolute inset-0 rounded-full bg-[#24bcb8]/12 blur-2xl" aria-hidden="true" />
      ) : null}
      <Loading01MotionIcon
        className="relative h-full w-full text-[#24bcb8]"
        active={autoplay}
        loop={loop}
        duration={speed > 0 ? 1 / speed : 1}
        aria-hidden={ariaHidden}
      />
    </div>
  )
}
