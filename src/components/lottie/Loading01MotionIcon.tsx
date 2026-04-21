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

export interface Loading01IconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface Loading01MotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  playToken?: number
  loop?: boolean
}

const Loading01MotionIcon = forwardRef<Loading01IconHandle, Loading01MotionIconProps>(
  function Loading01MotionIcon(
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 24,
      duration = 1,
      isAnimated = true,
      active,
      playToken,
      loop = true,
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
      () => cn('inline-flex items-center justify-center text-current', className),
      [className]
    )

    const loaderVariants: Variants = {
      normal: {
        rotate: 0,
        scale: 1,
        transition: { duration: 0.3 * duration },
      },
      animate: {
        rotate: 360,
        scale: [1, 1.1, 1],
        transition: {
          rotate: {
            duration: 1 * duration,
            ease: 'linear',
            repeat: loop ? Infinity : 0,
          },
          scale: {
            duration: 0.6 * duration,
            repeat: loop ? Infinity : 0,
            repeatType: 'mirror',
          },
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
          className="h-full w-full"
          initial="normal"
          animate={controls}
          variants={loaderVariants}
          style={{ transformOrigin: 'center' }}
          aria-hidden="true"
        >
          <path d="M12 3V6" />
          <path d="M12 18V21" />
          <path d="M21 12L18 12" />
          <path d="M6 12L3 12" />
          <path d="M18.3635 5.63672L16.2422 7.75804" />
          <path d="M7.75804 16.2422L5.63672 18.3635" />
          <path d="M18.3635 18.3635L16.2422 16.2422" />
          <path d="M7.75804 7.75804L5.63672 5.63672" />
        </motion.svg>
      </motion.div>
    )
  }
)

Loading01MotionIcon.displayName = 'Loading01MotionIcon'

export default Loading01MotionIcon
