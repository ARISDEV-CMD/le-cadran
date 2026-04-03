'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

type ScrollFocusInProps = {
  children: ReactNode
  className?: string
  index?: number
}

export default function ScrollFocusIn({
  children,
  className,
  index = 0,
}: ScrollFocusInProps) {
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.4, scale: 0.985, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index, 5) * 0.045,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ willChange: 'opacity, transform, filter' }}
    >
      {children}
    </motion.div>
  )
}
