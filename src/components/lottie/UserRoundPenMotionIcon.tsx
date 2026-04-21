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

export interface UserRoundPenHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface UserRoundPenMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const UserRoundPenMotionIcon = forwardRef<
  UserRoundPenHandle,
  UserRoundPenMotionIconProps
>(function UserRoundPenMotionIcon(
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

  const bodyVariants: Variants = {
    normal: { strokeDashoffset: 0, opacity: 1 },
    animate: {
      strokeDashoffset: [60, 0],
      opacity: [0.3, 1],
      transition: {
        duration: 0.7 * duration,
        delay: 0.2,
        ease: 'easeInOut',
      },
    },
  }

  const headVariants: Variants = {
    normal: { scale: 1, opacity: 1 },
    animate: {
      scale: [0.6, 1.2, 1],
      opacity: [0, 1],
      transition: { duration: 0.6 * duration, ease: 'easeOut' },
    },
  }

  const penVariants: Variants = {
    normal: { rotate: 0, x: 0, y: 0, opacity: 1 },
    animate: {
      rotate: [-8, 8, -4, 0],
      x: [6, -2, 2, 0],
      y: [0, -2, 0, 0],
      opacity: [0.6, 1, 1, 1],
      transition: { duration: 1 * duration, ease: 'easeInOut' },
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
        aria-hidden="true"
      >
        <motion.path
          d="M2 21a8 8 0 0 1 10.821-7.487"
          strokeDasharray="60"
          strokeDashoffset="60"
          variants={bodyVariants}
          initial="normal"
          animate={controls}
        />
        <motion.circle
          cx="10"
          cy="8"
          r="5"
          variants={headVariants}
          initial="normal"
          animate={controls}
        />
        <motion.path
          d="M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"
          variants={penVariants}
          initial="normal"
          animate={controls}
        />
      </motion.svg>
    </motion.div>
  )
})

UserRoundPenMotionIcon.displayName = 'UserRoundPenMotionIcon'

export default UserRoundPenMotionIcon
