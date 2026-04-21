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

export interface ShoppingCartIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface EcommerceCartHoverLottieIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'gold'
  playToken?: number
}

const EcommerceCartHoverLottieIcon = forwardRef<
  ShoppingCartIconHandle,
  EcommerceCartHoverLottieIconProps
>(function EcommerceCartHoverLottieIcon(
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
        tone === 'gold' ? 'text-gold-cadran' : 'text-white',
        className
      ),
    [className, tone]
  )

  const cartVariants: Variants = {
    normal: { y: 0, rotate: 0, scale: 1 },
    animate: {
      y: [0, -3, 0, -1, 0],
      rotate: [0, -4, 3, -2, 0],
      transition: {
        duration: 1.8 * duration,
        repeat: 0,
        ease: 'easeInOut',
      },
    },
  }

  const wheelVariants: Variants = {
    normal: { rotate: 0 },
    animate: {
      rotate: [0, 360],
      transition: {
        duration: 1 * duration,
        ease: 'linear',
        repeat: 0,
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
        aria-hidden="true"
      >
        <motion.circle cx="8" cy="21" r="1" variants={wheelVariants} />
        <motion.circle cx="19" cy="21" r="1" variants={wheelVariants} />
        <motion.path
          d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"
          variants={cartVariants}
        />
      </motion.svg>
    </motion.div>
  )
})

EcommerceCartHoverLottieIcon.displayName = 'EcommerceCartHoverLottieIcon'

export default EcommerceCartHoverLottieIcon
