// src/components/ui/TapHintOverlay.tsx
'use client'

import Lottie from 'lottie-react'

import tapHint from '@/animations/lottieflow-attention-03-000000-easey.json'

export default function TapHintOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null

  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
      <Lottie
        animationData={tapHint}
        loop={false}
        autoplay
        style={{ width: 72, height: 72 }}
      />
    </div>
  )
}
