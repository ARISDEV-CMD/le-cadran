'use client'

import { cn } from '@/lib/utils'
import {
  type HTMLMotionProps,
  type Variants,
  motion,
  useAnimation,
  useReducedMotion,
} from 'framer-motion'
import {
  forwardRef,
  type MouseEvent,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react'

export interface ChevronLeftIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface ChevronLeftMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const ChevronLeftMotionIcon = forwardRef<
  ChevronLeftIconHandle,
  ChevronLeftMotionIconProps
>(function ChevronLeftMotionIcon(
  {
    onMouseEnter,
    onMouseLeave,
    className,
    size = 24,
    duration = 1,
    isAnimated = true,
    active,
    playToken,
    ...props
  },
  ref
) {
  const controls = useAnimation()
  const reduced = useReducedMotion()
  const isRefControlled = useRef(false)
  const isExternallyControlled = typeof active === 'boolean'

  const startAnimation = useCallback(() => {
    if (!isAnimated || reduced) {
      void controls.start('normal')
      return
    }

    void controls.start('animate')
  }, [controls, isAnimated, reduced])

  const stopAnimation = useCallback(() => {
    void controls.start('normal')
  }, [controls])

  useImperativeHandle(
    ref,
    () => {
      isRefControlled.current = true

      return {
        startAnimation,
        stopAnimation,
      }
    },
    [startAnimation, stopAnimation]
  )

  useEffect(() => {
    if (!isExternallyControlled) return

    if (!active) {
      stopAnimation()
      return
    }

    startAnimation()
  }, [active, isExternallyControlled, playToken, startAnimation, stopAnimation])

  const handleEnter = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!isExternallyControlled && !isRefControlled.current) {
        startAnimation()
      }

      onMouseEnter?.(event)
    },
    [isExternallyControlled, onMouseEnter, startAnimation]
  )

  const handleLeave = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!isExternallyControlled && !isRefControlled.current) {
        stopAnimation()
      }

      onMouseLeave?.(event)
    },
    [isExternallyControlled, onMouseLeave, stopAnimation]
  )

  const iconClassName = useMemo(
    () => cn('inline-flex items-center justify-center text-current', className),
    [className]
  )

  const arrowVariants: Variants = {
    normal: { x: 0, opacity: 1 },
    animate: {
      x: [0, -4, 0],
      opacity: [1, 0.6, 1],
      transition: {
        duration: 0.8 * duration,
        repeat: 0,
      },
    },
  }

  const trailVariants: Variants = {
    normal: { x: 0, opacity: 0 },
    animate: {
      x: [-6, -10],
      opacity: [0.4, 0],
      transition: {
        duration: 0.8 * duration,
        repeat: 0,
      },
    },
  }

  return (
    <motion.div
      className={iconClassName}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      {...props}
    >
      <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-full w-full"
        animate={controls}
        initial="normal"
        aria-hidden="true"
      >
        <motion.path d="m15 18-6-6 6-6" variants={trailVariants} stroke="currentColor" />
        <motion.path d="m15 18-6-6 6-6" variants={arrowVariants} />
      </motion.svg>
    </motion.div>
  )
})

ChevronLeftMotionIcon.displayName = 'ChevronLeftMotionIcon'

export default ChevronLeftMotionIcon
