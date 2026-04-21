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

export interface HandCoinsIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface HandCoinsMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
}

const HandCoinsMotionIcon = forwardRef<HandCoinsIconHandle, HandCoinsMotionIconProps>(
  function HandCoinsMotionIcon(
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
    const groupControls = useAnimation()
    const coinsControls = useAnimation()
    const handControls = useAnimation()
    const reduced = useReducedMotion()
    const containerRef = useRef<HTMLDivElement | null>(null)
    const isRefControlled = useRef(false)
    const isExternallyControlled = typeof active === 'boolean'

    const startAnimation = useCallback(() => {
      if (!isAnimated || reduced) {
        void groupControls.start('normal')
        void coinsControls.start('normal')
        void handControls.start('normal')
        return
      }

      void groupControls.start('animate')
      void coinsControls.start('animate')
      void handControls.start('animate')
    }, [coinsControls, groupControls, handControls, isAnimated, reduced])

    const stopAnimation = useCallback(() => {
      void groupControls.start('normal')
      void coinsControls.start('normal')
      void handControls.start('normal')
    }, [coinsControls, groupControls, handControls])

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

    const groupVariants: Variants = {
      normal: { scale: 1, rotate: 0 },
      animate: {
        scale: [1, 1.06, 0.98, 1],
        rotate: [0, -2, 1, 0],
        transition: {
          duration: 0.9 * duration,
          ease: [0.22, 1, 0.36, 1],
        },
      },
    }

    const coinsVariants: Variants = {
      normal: { scale: 1, opacity: 1, y: 0 },
      animate: {
        scale: [0.7, 1.02, 1],
        opacity: [0, 1, 1],
        y: [-6, 0],
        transition: {
          duration: 0.6 * duration,
          ease: 'easeOut',
          delay: 0.1,
        },
      },
    }

    const handVariants: Variants = {
      normal: { pathLength: 1, opacity: 1, y: 0 },
      animate: {
        pathLength: [0, 1],
        opacity: [0.5, 1],
        y: [2, 0],
        transition: {
          duration: 0.9 * duration,
          ease: 'easeInOut',
          delay: 0.2,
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
          initial="normal"
          animate={groupControls}
          variants={groupVariants}
          aria-hidden="true"
        >
          <motion.path
            d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"
            initial="normal"
            animate={handControls}
            variants={handVariants}
          />
          <motion.path
            d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"
            initial="normal"
            animate={handControls}
            variants={handVariants}
          />
          <motion.path
            d="m2 16 6 6"
            initial="normal"
            animate={handControls}
            variants={handVariants}
          />
          <motion.circle
            cx="16"
            cy="9"
            r="2.9"
            initial="normal"
            animate={coinsControls}
            variants={coinsVariants}
          />
          <motion.circle
            cx="6"
            cy="5"
            r="3"
            initial="normal"
            animate={coinsControls}
            variants={coinsVariants}
          />
        </motion.svg>
      </motion.div>
    )
  }
)

HandCoinsMotionIcon.displayName = 'HandCoinsMotionIcon'

export default HandCoinsMotionIcon
