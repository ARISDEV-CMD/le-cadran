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

export interface UserRoundCogHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface UserRoundCogMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'gold' | 'midnight'
  playToken?: number
}

const UserRoundCogMotionIcon = forwardRef<
  UserRoundCogHandle,
  UserRoundCogMotionIconProps
>(function UserRoundCogMotionIcon(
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
        tone === 'gold'
          ? 'text-gold-cadran'
          : tone === 'midnight'
            ? 'text-[#0d1b3e]'
            : 'text-white',
        className
      ),
    [className, tone]
  )

  const bodyVariants: Variants = {
    normal: { strokeDashoffset: 0, opacity: 1 },
    animate: {
      strokeDashoffset: [40, 0],
      opacity: [0.3, 1],
      transition: { duration: 0.6 * duration, ease: 'easeInOut' },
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

  const cogVariants: Variants = {
    normal: { rotate: 0, scale: 1, opacity: 1 },
    animate: {
      rotate: 360,
      scale: [0.9, 1.2, 1],
      opacity: 1,
      transition: { duration: 1.2 * duration, ease: 'easeInOut' },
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
          d="M2 21a8 8 0 0 1 10.434-7.62"
          strokeDasharray="40"
          strokeDashoffset="40"
          variants={bodyVariants}
          initial="normal"
          animate={controls}
        />

        <motion.circle
          cx="10"
          cy="8"
          r="5"
          variants={headVariants}
          initial="normal"
          animate={controls}
        />

        <motion.g variants={cogVariants} initial="normal" animate={controls}>
          <motion.circle cx="18" cy="18" r="3" />
          <motion.path d="m14.305 19.53.923-.382" />
          <motion.path d="m15.228 16.852-.923-.383" />
          <motion.path d="m16.852 15.228-.383-.923" />
          <motion.path d="m16.852 20.772-.383.924" />
          <motion.path d="m19.148 15.228.383-.923" />
          <motion.path d="m19.53 21.696-.382-.924" />
          <motion.path d="m20.772 16.852.924-.383" />
          <motion.path d="m20.772 19.148.924.383" />
        </motion.g>
      </motion.svg>
    </motion.div>
  )
})

UserRoundCogMotionIcon.displayName = 'UserRoundCogMotionIcon'

export default UserRoundCogMotionIcon
