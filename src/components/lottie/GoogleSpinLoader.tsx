'use client'

import { cn } from '@/lib/utils'

export default function GoogleSpinLoader({
  className,
  size = 48,
}: {
  className?: string
  size?: number
}) {
  return (
    <div className={cn('inline-flex items-center justify-center', className)} aria-hidden="true">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid"
        width={size}
        height={size}
        className="block"
      >
        {[
          { x: 80, y: 50, rotate: 0, opacity: 1, begin: '-0.875s' },
          { x: 71.2132, y: 71.2132, rotate: 45, opacity: 0.875, begin: '-0.75s' },
          { x: 50, y: 80, rotate: 90, opacity: 0.75, begin: '-0.625s' },
          { x: 28.7868, y: 71.2132, rotate: 135, opacity: 0.625, begin: '-0.5s' },
          { x: 20, y: 50, rotate: 180, opacity: 0.5, begin: '-0.375s' },
          { x: 28.7868, y: 28.7868, rotate: 225, opacity: 0.375, begin: '-0.25s' },
          { x: 50, y: 20, rotate: 270, opacity: 0.25, begin: '-0.125s' },
          { x: 71.2132, y: 28.7868, rotate: 315, opacity: 0.125, begin: '0s' },
        ].map((dot) => (
          <g key={`${dot.rotate}-${dot.begin}`} transform={`translate(${dot.x},${dot.y})`}>
            <g transform={`rotate(${dot.rotate})`}>
              <circle fillOpacity={dot.opacity} fill="#7f72ff" r="6" cy="0" cx="0">
                <animateTransform
                  repeatCount="indefinite"
                  dur="1s"
                  keyTimes="0;1"
                  values="1.5 1.5;1 1"
                  begin={dot.begin}
                  type="scale"
                  attributeName="transform"
                />
                <animate
                  begin={dot.begin}
                  values="1;0"
                  repeatCount="indefinite"
                  dur="1s"
                  keyTimes="0;1"
                  attributeName="fill-opacity"
                />
              </circle>
            </g>
          </g>
        ))}
      </svg>
    </div>
  )
}
