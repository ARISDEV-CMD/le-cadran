'use client'

import { type MutableRefObject, type RefObject, useEffect } from 'react'

type ParentHoverActivationParams = {
  containerRef: RefObject<HTMLElement | null>
  isExternallyControlled: boolean
  isRefControlled: MutableRefObject<boolean>
  startAnimation: () => void
  stopAnimation: () => void
}

export default function useParentHoverActivation({
  containerRef,
  isExternallyControlled,
  isRefControlled,
  startAnimation,
  stopAnimation,
}: ParentHoverActivationParams) {
  useEffect(() => {
    if (isExternallyControlled) return

    const parent = containerRef.current?.parentElement
    if (!parent) return

    const handleEnter = () => {
      if (isRefControlled.current) return
      startAnimation()
    }

    const handleLeave = (event: MouseEvent | FocusEvent) => {
      if (isRefControlled.current) return

      const relatedTarget = 'relatedTarget' in event ? (event.relatedTarget as Node | null) : null
      if (relatedTarget && parent.contains(relatedTarget)) return

      stopAnimation()
    }

    parent.addEventListener('mouseenter', handleEnter)
    parent.addEventListener('mouseleave', handleLeave)
    parent.addEventListener('focusin', handleEnter)
    parent.addEventListener('focusout', handleLeave)

    return () => {
      parent.removeEventListener('mouseenter', handleEnter)
      parent.removeEventListener('mouseleave', handleLeave)
      parent.removeEventListener('focusin', handleEnter)
      parent.removeEventListener('focusout', handleLeave)
    }
  }, [containerRef, isExternallyControlled, isRefControlled, startAnimation, stopAnimation])
}
