'use client'

import { useEffect, useMemo, useRef } from 'react'
import Lottie, { type LottieRefCurrentProps } from 'lottie-react'
import { useReducedMotion } from 'framer-motion'

import menuNavAnimation from '@/animations/lottieflow-menu-nav-06-000000-easey.json'
import { cn } from '@/lib/utils'

const MENU_START_FRAME = 0
const MENU_END_FRAME = Math.max(
  MENU_START_FRAME,
  Math.floor((menuNavAnimation as { op?: number }).op ?? 59) - 1
)

export default function MenuNavLottieIcon({
  open,
  className,
}: {
  open: boolean
  className?: string
}) {
  const prefersReducedMotion = useReducedMotion()
  const lottieRef = useRef<LottieRefCurrentProps | null>(null)
  const hasInitializedRef = useRef(false)

  const iconClassName = useMemo(
    () => cn('pointer-events-none select-none [filter:brightness(0)_invert(1)]', className),
    [className]
  )

  useEffect(() => {
    const instance = lottieRef.current
    if (!instance) return

    const targetFrame = open ? MENU_END_FRAME : MENU_START_FRAME

    if (!hasInitializedRef.current) {
      instance.goToAndStop(targetFrame, true)
      hasInitializedRef.current = true
      return
    }

    if (prefersReducedMotion) {
      instance.goToAndStop(targetFrame, true)
      return
    }

    instance.playSegments(
      open ? [MENU_START_FRAME, MENU_END_FRAME] : [MENU_END_FRAME, MENU_START_FRAME],
      true
    )
  }, [open, prefersReducedMotion])

  return (
    <Lottie
      lottieRef={lottieRef}
      animationData={menuNavAnimation}
      autoplay={false}
      loop={false}
      className={iconClassName}
      rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
      aria-hidden="true"
    />
  )
}
