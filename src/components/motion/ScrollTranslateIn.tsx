'use client'

import type { ReactNode } from 'react'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'

type ScrollTranslateInProps = {
  children: ReactNode
  className?: string
  index?: number
  distance?: number
}

export default function ScrollTranslateIn({
  children,
  className,
  index = 0,
  distance = 40,
}: ScrollTranslateInProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['0.95 1', '0.2 0.72'],
  })

  const staggerOffset = Math.min(index, 5) * 6
  const initialY = prefersReducedMotion ? 0 : distance + staggerOffset
  const initialX = prefersReducedMotion ? 0 : index % 2 === 0 ? -12 : 12

  const y = useTransform(scrollYProgress, [0, 1], [initialY, 0])
  const x = useTransform(scrollYProgress, [0, 1], [initialX, 0])
  const opacity = useTransform(scrollYProgress, [0, 0.45, 1], prefersReducedMotion ? [1, 1, 1] : [0.18, 0.76, 1])
  const scale = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [1, 1] : [0.965, 1])

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x, y, opacity, scale, willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  )
}
