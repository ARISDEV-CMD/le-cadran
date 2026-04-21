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

export interface UserCheckHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface UserCheckMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const UserCheckMotionIcon = forwardRef<UserCheckHandle, UserCheckMotionIconProps>(
  function UserCheckMotionIcon(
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
        strokeDashoffset: [40, 0],
        opacity: [0.3, 1],
        transition: {
          duration: 0.6 * duration,
          delay: 0.2,
          ease: 'easeInOut',
        },
      },
    }

    const headVariants: Variants = {
      normal: { scale: 1, opacity: 1 },
      animate: {
        scale: [0.5, 1.2, 1],
        opacity: [0, 1],
        transition: { duration: 0.6 * duration, ease: 'easeOut' },
      },
    }

    const tickVariants: Variants = {
      normal: { strokeDashoffset: 0, opacity: 1 },
      animate: {
        strokeDashoffset: [20, 0],
        opacity: [0.3, 1],
        transition: {
          duration: 0.5 * duration,
          ease: 'easeInOut',
          delay: 0.5,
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
          aria-hidden="true"
        >
          <motion.path
            d="m16 11 2 2 4-4"
            strokeDasharray="20"
            strokeDashoffset="20"
            variants={tickVariants}
            initial="normal"
            animate={controls}
          />
          <motion.path
            d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
            strokeDasharray="40"
            strokeDashoffset="40"
            variants={bodyVariants}
            initial="normal"
            animate={controls}
          />
          <motion.circle
            cx="9"
            cy="7"
            r="4"
            variants={headVariants}
            initial="normal"
            animate={controls}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

UserCheckMotionIcon.displayName = 'UserCheckMotionIcon'

export default UserCheckMotionIcon
