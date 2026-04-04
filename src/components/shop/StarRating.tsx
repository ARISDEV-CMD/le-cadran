'use client'

import { Star, StarHalf } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  rating: number
  maxRating?: number
  size?: number
  className?: string
  showLabel?: boolean
  reviewCount?: number
}

/**
 * Returns a consistent mock rating based on a string ID.
 * Returns 4.0, 4.5, or 5.0.
 */
export function getMockRating(id: string) {
  const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const choices = [4, 4.5, 5]
  const rating = choices[sum % choices.length]
  const count = (sum % 40) + 8 // Random count between 8 and 47
  return { rating, count }
}

export default function StarRating({
  rating,
  maxRating = 5,
  size = 14,
  className,
  showLabel = false,
  reviewCount
}: StarRatingProps) {
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 !== 0

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <div className="flex items-center gap-0.5">
        {[...Array(maxRating)].map((_, i) => {
          if (i < fullStars) {
            return (
              <Star
                key={i}
                size={size}
                className="fill-[#fbbf24] text-[#fbbf24]"
              />
            )
          }
          if (i === fullStars && hasHalfStar) {
            return (
              <StarHalf
                key={i}
                size={size}
                className="fill-[#fbbf24] text-[#fbbf24]"
              />
            )
          }
          return (
            <Star
              key={i}
              size={size}
              className="text-[#e2e8f0]"
            />
          )
        })}
      </div>
      
      {(showLabel || reviewCount !== undefined) && (
        <span className="text-[11px] font-bold text-[#7b849b] pt-0.5">
          {rating.toFixed(1)}
          {reviewCount !== undefined && <span className="ml-1 font-medium text-[#c7d2e3]">({reviewCount})</span>}
        </span>
      )}
    </div>
  )
}
