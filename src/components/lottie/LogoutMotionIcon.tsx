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
import useParentHoverActivation from './useParentHoverActivation'

export interface LogoutIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface LogoutMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const LogoutMotionIcon = forwardRef<LogoutIconHandle, LogoutMotionIconProps>(
  function LogoutMotionIcon(
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 28,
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
    const containerRef = useRef<HTMLDivElement | null>(null)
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

    useParentHoverActivation({
      containerRef,
      isExternallyControlled,
      isRefControlled,
      startAnimation,
      stopAnimation,
    })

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

    const iconVariants: Variants = {
      normal: { scale: 1, rotate: 0 },
      animate: {
        scale: [1, 1.1, 0.95, 1],
        rotate: [0, 3, -2, 0],
        transition: {
          duration: 0.9 * duration,
          ease: 'easeInOut',
        },
      },
    }

    const arrowVariants: Variants = {
      normal: { x: 0, opacity: 1 },
      animate: {
        x: [8, -2, 0],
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
        ref={containerRef}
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
          <motion.path d="m16 17 5-5-5-5" variants={arrowVariants} />
          <motion.path d="M21 12H9" variants={arrowVariants} />
          <motion.path
            d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
            variants={doorVariants}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

LogoutMotionIcon.displayName = 'LogoutMotionIcon'

export default LogoutMotionIcon
