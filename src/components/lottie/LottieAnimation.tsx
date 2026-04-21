'use client'

import { useEffect, useRef } from 'react'
import Lottie, { type LottieRefCurrentProps } from 'lottie-react'
import { useReducedMotion } from 'framer-motion'

import { cn } from '@/lib/utils'

type LottieAnimationProps = {
  animationData: unknown
  className?: string
  loop?: boolean
  autoplay?: boolean
  speed?: number
  onComplete?: () => void
  ariaHidden?: boolean
}

export default function LottieAnimation({
  animationData,
  className,
  loop = true,
  autoplay = true,
  speed = 1,
  onComplete,
  ariaHidden = true,
}: LottieAnimationProps) {
  const prefersReducedMotion = useReducedMotion()
  const lottieRef = useRef<LottieRefCurrentProps | null>(null)

  useEffect(() => {
    lottieRef.current?.setSpeed(prefersReducedMotion ? Math.min(speed, 0.75) : speed)
  }, [prefersReducedMotion, speed])

  return (
    <Lottie
      lottieRef={lottieRef}
      animationData={animationData}
      loop={prefersReducedMotion ? false : loop}
      autoplay={autoplay}
      className={cn('pointer-events-none select-none', className)}
      rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
      onComplete={onComplete ?? null}
      aria-hidden={ariaHidden}
    />
  )
}
