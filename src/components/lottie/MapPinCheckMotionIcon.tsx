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

export interface MapPinCheckIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface MapPinCheckMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'midnight' | 'teal'
  playToken?: number
}

const MapPinCheckMotionIcon = forwardRef<MapPinCheckIconHandle, MapPinCheckMotionIconProps>(
  function MapPinCheckMotionIcon(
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
    const pathControls = useAnimation()
    const circleControls = useAnimation()
    const checkControls = useAnimation()
    const reduced = useReducedMotion()
    const containerRef = useRef<HTMLDivElement | null>(null)
    const isRefControlled = useRef(false)
    const isExternallyControlled = typeof active === 'boolean'

    const startAnimation = useCallback(() => {
      if (reduced || !isAnimated) {
        void pathControls.start('normal')
        void circleControls.start('normal')
        void checkControls.start('normal')
        return
      }

      void pathControls.start('animate')
      void circleControls.start('animate')
      void checkControls.start('animate')
    }, [checkControls, circleControls, isAnimated, pathControls, reduced])

    const stopAnimation = useCallback(() => {
      void pathControls.start('normal')
      void circleControls.start('normal')
      void checkControls.start('normal')
    }, [checkControls, circleControls, pathControls])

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

    const pathVariants: Variants = {
      normal: { strokeDashoffset: 0 },
      animate: {
        strokeDashoffset: [140, 0],
        transition: { duration: 1.5 * duration, ease: 'easeOut' },
      },
    }

    const circleVariants: Variants = {
      normal: { scale: 1, opacity: 1 },
      animate: {
        scale: [1, 1.2, 1],
        opacity: [1, 0.7, 1],
        transition: { duration: 0.9 * duration, ease: 'easeOut', delay: 0.2 },
      },
    }

    const checkVariants: Variants = {
      normal: { strokeDashoffset: 0 },
      animate: {
        strokeDashoffset: [30, 0],
        transition: { duration: 1 * duration, ease: 'easeOut', delay: 0.4 },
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
        <svg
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
            d="M19.43 12.935c.357-.967.57-1.955.57-2.935a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 1.202 0 32.197 32.197 0 0 0 .813-.728"
            initial="normal"
            animate={pathControls}
            variants={pathVariants}
            style={{ strokeDasharray: 140 }}
          />
          <motion.circle
            cx="12"
            cy="10"
            r="3"
            initial="normal"
            animate={circleControls}
            variants={circleVariants}
          />
          <motion.path
            d="m16 18 2 2 4-4"
            initial="normal"
            animate={checkControls}
            variants={checkVariants}
            style={{ strokeDasharray: 30 }}
          />
        </svg>
      </motion.div>
    )
  }
)

MapPinCheckMotionIcon.displayName = 'MapPinCheckMotionIcon'

export default MapPinCheckMotionIcon
