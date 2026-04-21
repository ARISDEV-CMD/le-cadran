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

export interface WalletHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface WalletMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'midnight' | 'teal'
  playToken?: number
}

const WalletMotionIcon = forwardRef<WalletHandle, WalletMotionIconProps>(
  function WalletMotionIcon(
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 24,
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

    const bodyVariants: Variants = {
      normal: { strokeDashoffset: 0, opacity: 1 },
      animate: {
        strokeDashoffset: [80, 0],
        opacity: [0.4, 1],
        transition: {
          duration: 0.8 * duration,
          ease: 'easeInOut',
        },
      },
    }

    const flapVariants: Variants = {
      normal: { rotate: 0, originX: 0.1, originY: 0.5 },
      animate: {
        rotate: [-6, 0, -3, 0],
        transition: {
          duration: 0.9 * duration,
          ease: 'easeInOut',
          delay: 0.2,
        },
      },
    }

    const swipeVariants: Variants = {
      normal: { x: 0, opacity: 0 },
      animate: {
        x: [0, 6, 0],
        opacity: [0, 1, 0],
        transition: {
          duration: 0.8 * duration,
          ease: 'easeInOut',
          delay: 0.45,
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
          aria-hidden="true"
        >
          <motion.path
            d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"
            strokeDasharray="80"
            strokeDashoffset="80"
            variants={bodyVariants}
            initial="normal"
            animate={controls}
          />
          <motion.g variants={flapVariants} initial="normal" animate={controls}>
            <motion.path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          </motion.g>
          <motion.line
            x1="14"
            y1="12"
            x2="18"
            y2="12"
            variants={swipeVariants}
            initial="normal"
            animate={controls}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

WalletMotionIcon.displayName = 'WalletMotionIcon'

export default WalletMotionIcon
