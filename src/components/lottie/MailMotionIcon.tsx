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

export interface MailIconHandle {
  startAnimation: () => void
  stopAnimation: () => void
}

interface MailMotionIconProps extends HTMLMotionProps<'div'> {
  size?: number
  duration?: number
  isAnimated?: boolean
  active?: boolean
  tone?: 'light' | 'midnight' | 'teal'
  playToken?: number
}

const MailMotionIcon = forwardRef<MailIconHandle, MailMotionIconProps>(
  function MailMotionIcon(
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
    const flapControls = useAnimation()
    const bodyControls = useAnimation()
    const containerControls = useAnimation()
    const reduced = useReducedMotion()
    const containerRef = useRef<HTMLDivElement | null>(null)
    const isRefControlled = useRef(false)
    const isExternallyControlled = typeof active === 'boolean'

    const startAnimation = useCallback(() => {
      if (reduced || !isAnimated) {
        void containerControls.start('normal')
        void flapControls.start('normal')
        void bodyControls.start('normal')
        return
      }

      void containerControls.start('animate')
      void flapControls.start('animate')
      void bodyControls.start('animate')
    }, [bodyControls, containerControls, flapControls, isAnimated, reduced])

    const stopAnimation = useCallback(() => {
      void containerControls.start('normal')
      void flapControls.start('normal')
      void bodyControls.start('normal')
    }, [bodyControls, containerControls, flapControls])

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

    const containerVariants: Variants = {
      normal: { scale: 1 },
      animate: {
        scale: [1, 1.04, 1],
        transition: { duration: 0.36 * duration, ease: 'easeOut' },
      },
    }

    const flapVariants: Variants = {
      normal: { rotateX: 0, translateY: 0, transformOrigin: '12px 6px' },
      animate: {
        rotateX: [-0, -12, 2, 0],
        translateY: [0, -1.6, 0.6, 0],
        transition: {
          duration: 0.45 * duration,
          ease: 'easeOut',
          times: [0, 0.5, 0.85, 1],
        },
      },
    }

    const bodyVariants: Variants = {
      normal: { opacity: 1 },
      animate: {
        opacity: [1, 0.95, 1],
        transition: { duration: 0.45 * duration, ease: 'easeOut' },
      },
    }

    return (
      <motion.div
        ref={containerRef}
        className={iconClassName}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        {...props}
        initial="normal"
        animate={containerControls}
        variants={containerVariants}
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
            d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"
            initial="normal"
            animate={flapControls}
            variants={flapVariants}
            style={{ transformStyle: 'preserve-3d' }}
          />
          <motion.rect
            x="2"
            y="4"
            width="20"
            height="16"
            rx="2"
            initial="normal"
            animate={bodyControls}
            variants={bodyVariants}
          />
        </svg>
      </motion.div>
    )
  }
)

MailMotionIcon.displayName = 'MailMotionIcon'

export default MailMotionIcon
