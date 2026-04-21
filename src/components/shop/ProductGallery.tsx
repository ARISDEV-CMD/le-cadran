'use client'

import ChevronLeftMotionIcon from '@/components/lottie/ChevronLeftMotionIcon'
import ChevronRightMotionIcon from '@/components/lottie/ChevronRightMotionIcon'
import { useState } from 'react'
import Image from 'next/image'
import {
  Play,
  Box,
  Camera,
  ImageOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import Product3DViewer from './Product3DViewer'
import ImageLightbox, { ZoomIcon } from './ImageLightbox'

interface Img {
  id: string
  url: string
  alt?: string | null
  position: number
}

export default function ProductGallery({
  images,
  productName,
  videoUrl,
  model3dUrl,
}: {
  images: Img[]
  productName: string
  videoUrl?: string | null
  model3dUrl?: string | null
}) {
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [viewMode, setViewMode] = useState<'images' | 'video' | '3d'>('images')
  const [imageLoaded, setImageLoaded] = useState(false)

  if (!images.length && !videoUrl && !model3dUrl) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-4 rounded-xl bg-[#fcfdff]">
        <ImageOff size={64} className="text-dark-300" />
        <span className="font-sans text-xs uppercase tracking-[0.2em] text-dark-300">Aucune image</span>
      </div>
    )
  }

  const prev = () => {
    setActive((a) => (a - 1 + images.length) % images.length)
    setImageLoaded(false)
  }

  const next = () => {
    setActive((a) => (a + 1) % images.length)
    setImageLoaded(false)
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {(videoUrl || model3dUrl) && (
        <div className="flex gap-2 overflow-x-auto pb-1 sm:overflow-visible">
          <button
            onClick={() => setViewMode('images')}
            className={cn(
              'flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs',
              viewMode === 'images'
                ? 'bg-gold-500/10 text-gold-500'
                : 'bg-[#fcfdff] text-silver-400 hover:bg-[#f5f7fb] hover:text-slate-700'
            )}
          >
            <Camera size={14} /> Photos
          </button>
          {videoUrl && (
            <button
              onClick={() => setViewMode('video')}
              className={cn(
                'flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs',
                viewMode === 'video'
                  ? 'bg-gold-500/10 text-gold-500'
                  : 'bg-[#fcfdff] text-silver-400 hover:bg-[#f5f7fb] hover:text-slate-700'
              )}
            >
              <Play size={14} /> Video
            </button>
          )}
          {model3dUrl && (
            <button
              onClick={() => setViewMode('3d')}
              className={cn(
                'flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs',
                viewMode === '3d'
                  ? 'bg-gold-500/10 text-gold-500'
                  : 'bg-[#fcfdff] text-silver-400 hover:bg-[#f5f7fb] hover:text-slate-700'
              )}
            >
              <Box size={14} /> 3D
            </button>
          )}
        </div>
      )}

      {viewMode === 'images' && (
        <>
          <div
            className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-[12px] bg-white sm:rounded-xl"
            onClick={() => setZoomed(true)}
          >
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white transition-opacity duration-500',
                imageLoaded ? 'opacity-0' : 'opacity-100'
              )}
            >
              <div className="absolute inset-0 animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-transparent via-dark-400/30 to-transparent" />
              <Camera className="animate-pulse text-gold-500/20" size={54} />
            </div>
            <Image
              src={images[active]?.url || ''}
              alt={images[active]?.alt ?? productName}
              fill
              className={cn('object-contain transition-opacity duration-500', !imageLoaded && 'opacity-0')}
              onLoadingComplete={() => setImageLoaded(true)}
              priority
            />
            <div className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0d1b3e] shadow-lg opacity-100 transition-opacity sm:right-4 sm:top-4 sm:h-11 sm:w-11 sm:opacity-0 sm:group-hover:opacity-100">
              <ZoomIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    prev()
                  }}
                  className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronLeftMotionIcon className="h-4 w-4 text-white" size={16} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    next()
                  }}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronRightMotionIcon className="h-4 w-4 text-white" size={16} />
                </button>
                <div className="absolute bottom-3 right-3 rounded-full bg-dark-700/60 px-2 py-1 sm:bottom-4 sm:right-4">
                  <span className="font-mono text-[10px] text-silver-300">
                    {active + 1} / {images.length}
                  </span>
                </div>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActive(i)}
                  className={cn(
                    'relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-md transition-all sm:h-16 sm:w-16',
                    i === active ? 'ring-2 ring-emerald opacity-100' : 'bg-slate-50 opacity-60 hover:opacity-100'
                  )}
                >
                  <Image src={img.url} alt="" fill className="object-contain" />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {viewMode === 'video' && videoUrl && (
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#fcfdff]">
          <video src={videoUrl} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-contain" />
        </div>
      )}

      {viewMode === '3d' && model3dUrl && (
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#fcfdff]">
          <Product3DViewer url={model3dUrl} />
        </div>
      )}

      <ImageLightbox
        isOpen={zoomed}
        onClose={() => setZoomed(false)}
        images={images.map(img => img.url)}
        initialIndex={active}
        productName={productName}
      />
    </div>
  )
}
