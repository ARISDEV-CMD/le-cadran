'use client'

import WatchLoader from './WatchLoader'

export default function ActionLottieBurst() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-16 w-16 -translate-x-1/2 -translate-y-1/2 opacity-90">
      <WatchLoader loop={false} speed={1.25} glow />
    </div>
  )
}
