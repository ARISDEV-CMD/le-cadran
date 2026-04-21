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

export interface SlidersHorizontalHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface SlidersHorizontalMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'teal' | 'midnight'
  playToken?: number
}

const SlidersHorizontalMotionIcon = forwardRef<
  SlidersHorizontalHandle,
  SlidersHorizontalMotionIconProps
>(function SlidersHorizontalMotionIcon(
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
        tone === 'teal'
          ? 'text-[#24bcb8]'
          : tone === 'midnight'
            ? 'text-[#0d1b3e]'
            : 'text-white',
        className
      ),
    [className, tone]
  )

  const trackVariants: Variants = {
    normal: { opacity: 1 },
    animate: {
      opacity: [1, 0.6, 1],
      transition: {
        duration: 0.6 * duration,
        ease: 'easeInOut',
      },
    },
  }

  const knobVariants: Variants = {
    normal: { x: 0 },
    animate: (distance: number) => ({
      x: [0, distance * 3, 0],
      transition: {
        duration: 0.7 * duration,
        ease: 'easeInOut',
        delay: Math.abs(distance) * 0.05,
      },
    }),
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
        <motion.path d="M10 5H3" variants={trackVariants} initial="normal" animate={controls} />
        <motion.path d="M21 5h-7" variants={trackVariants} initial="normal" animate={controls} />
        <motion.path d="M12 19H3" variants={trackVariants} initial="normal" animate={controls} />
        <motion.path d="M21 19h-5" variants={trackVariants} initial="normal" animate={controls} />
        <motion.path d="M21 12h-9" variants={trackVariants} initial="normal" animate={controls} />
        <motion.path d="M8 12H3" variants={trackVariants} initial="normal" animate={controls} />

        <motion.path
          d="M14 3v4"
          variants={knobVariants}
          custom={1}
          initial="normal"
          animate={controls}
        />
        <motion.path
          d="M16 17v4"
          variants={knobVariants}
          custom={-1}
          initial="normal"
          animate={controls}
        />
        <motion.path
          d="M8 10v4"
          variants={knobVariants}
          custom={1}
          initial="normal"
          animate={controls}
        />
      </motion.svg>
    </motion.div>
  )
})

SlidersHorizontalMotionIcon.displayName = 'SlidersHorizontalMotionIcon'

export default SlidersHorizontalMotionIcon
