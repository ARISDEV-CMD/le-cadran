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

export interface BellRingIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface BellRingMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'midnight' | 'teal' | 'muted' | 'gold'
  playToken?: number
}

const BellRingMotionIcon = forwardRef<BellRingIconHandle, BellRingMotionIconProps>(
  function BellRingMotionIcon(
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
              : tone === 'muted'
                ? 'text-[#cbd5e1]'
                : tone === 'gold'
                  ? 'text-gold-500'
                  : 'text-white',
          className
        ),
      [className, tone]
    )

    const bellVariants: Variants = {
      normal: { rotate: 0 },
      animate: {
        rotate: [0, -15, 13, -9, 6, -3, 0],
        transition: {
          duration: 1.4 * duration,
          ease: 'easeInOut',
          repeat: 0,
        },
      },
    }

    const clapperVariants: Variants = {
      normal: { x: 0 },
      animate: {
        x: [0, -3, 3, -2, 2, 0],
        transition: {
          duration: 1.4 * duration,
          ease: 'easeInOut',
          repeat: 0,
        },
      },
    }

    const waveVariants: Variants = {
      normal: { opacity: 1 },
      animate: {
        opacity: [1, 0.4, 1],
        transition: {
          duration: 1.4 * duration,
          repeat: 0,
          ease: 'easeInOut',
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
          variants={bellVariants}
          aria-hidden="true"
        >
          <motion.path
            d="M10.268 21a2 2 0 0 0 3.464 0"
            variants={clapperVariants}
          />
          <motion.path d="M22 8c0-2.3-.8-4.3-2-6" variants={waveVariants} />
          <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
          <motion.path d="M4 2C2.8 3.7 2 5.7 2 8" variants={waveVariants} />
        </motion.svg>
      </motion.div>
    )
  }
)

BellRingMotionIcon.displayName = 'BellRingMotionIcon'

export default BellRingMotionIcon
