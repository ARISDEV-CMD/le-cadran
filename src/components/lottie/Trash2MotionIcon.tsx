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

export interface Trash2IconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface Trash2MotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const Trash2MotionIcon = forwardRef<Trash2IconHandle, Trash2MotionIconProps>(
  function Trash2MotionIcon(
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
    const binControls = useAnimation()
    const lidControls = useAnimation()
    const barControls = useAnimation()
    const reduced = useReducedMotion()
    const isRefControlled = useRef(false)
    const isExternallyControlled = typeof active === 'boolean'

    const startAnimation = useCallback(() => {
      if (!isAnimated || reduced) {
        void binControls.start('normal')
        void lidControls.start('normal')
        void barControls.start('normal')
        return
      }

      void binControls.start('animate')
      void lidControls.start('animate')
      void barControls.start('animate')
    }, [barControls, binControls, isAnimated, lidControls, reduced])

    const stopAnimation = useCallback(() => {
      void binControls.start('normal')
      void lidControls.start('normal')
      void barControls.start('normal')
    }, [barControls, binControls, lidControls])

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

    const binVariants: Variants = {
      normal: { scale: 1, rotate: 0, y: 0 },
      animate: {
        scale: [1, 1.05, 0.97, 1],
        rotate: [0, -2, 2, 0],
        y: [0, -1.5, 0],
        transition: { duration: 0.8 * duration, ease: 'easeInOut' },
      },
    }

    const lidVariants: Variants = {
      normal: { rotate: 0, y: 0, transformOrigin: '12px 4px' },
      animate: {
        rotate: [-15, 5, 0],
        y: [-2, 0],
        transition: { duration: 0.7 * duration, ease: 'easeOut', delay: 0.1 },
      },
    }

    const barVariants: Variants = {
      normal: { scaleY: 1, opacity: 1, transformOrigin: 'center bottom' },
      animate: {
        scaleY: [1, 1.2, 1],
        opacity: [1, 0.9, 1],
        transition: { duration: 0.6 * duration, ease: 'easeInOut', delay: 0.2 },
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
            d="M10 11v6"
            animate={barControls}
            initial="normal"
            variants={barVariants}
          />
          <motion.path
            d="M14 11v6"
            animate={barControls}
            initial="normal"
            variants={barVariants}
          />
          <motion.path
            d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
            animate={binControls}
            initial="normal"
            variants={binVariants}
          />
          <motion.path d="M3 6h18" stroke="currentColor" />
          <motion.path
            d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
            animate={lidControls}
            initial="normal"
            variants={lidVariants}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

Trash2MotionIcon.displayName = 'Trash2MotionIcon'

export default Trash2MotionIcon
