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

export interface LoginIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface LoginMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'midnight' | 'teal'
  playToken?: number
}

const LoginMotionIcon = forwardRef<LoginIconHandle, LoginMotionIconProps>(
  function LoginMotionIcon(
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 28,
      duration = 1,
      isAnimated = true,
      active,
      tone = 'light',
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
      () =>
        cn(
          'inline-flex items-center justify-center',
          tone === 'midnight'
            ? 'text-[#0d1b3e]'
            : tone === 'teal'
              ? 'text-[#24bcb8]'
              : 'text-white',
          className
        ),
      [className, tone]
    )

    const iconVariants: Variants = {
      normal: { scale: 1, rotate: 0 },
      animate: {
        scale: [1, 1.1, 0.95, 1],
        rotate: [0, -3, 2, 0],
        transition: {
          duration: 0.9 * duration,
          ease: 'easeInOut',
        },
      },
    }

    const arrowVariants: Variants = {
      normal: { x: 0, opacity: 1 },
      animate: {
        x: [-8, 2, 0],
        opacity: [0, 1, 1],
        transition: {
          duration: 0.6 * duration,
          ease: 'easeOut',
        },
      },
    }

    const doorVariants: Variants = {
      normal: { pathLength: 1 },
      animate: {
        pathLength: [0, 1],
        transition: {
          duration: 0.7 * duration,
          ease: 'easeInOut',
          delay: 0.1,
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
          variants={iconVariants}
          aria-hidden="true"
        >
          <motion.path d="m10 17 5-5-5-5" variants={arrowVariants} />
          <motion.path d="M15 12H3" variants={arrowVariants} />
          <motion.path
            d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"
            variants={doorVariants}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

LoginMotionIcon.displayName = 'LoginMotionIcon'

export default LoginMotionIcon
