'use client'

import emptyCartAnimation from '@/animations/lottieflow-ecommerce-14-9-000000-easey.json'
import { cn } from '@/lib/utils'

import LottieAnimation from './LottieAnimation'

export default function EmptyCartLottie({
  className,
}: {
  className?: string
}) {
  return (
    <LottieAnimation
      animationData={emptyCartAnimation}
      className={cn('block', className)}
      speed={0.9}
      loop
      autoplay
      ariaHidden
    />
  )
}
