'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  Play,
  Box,
  Camera,
  ImageOff,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import Product3DViewer from './Product3DViewer'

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
            <div className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:right-4 sm:top-4 sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100">
              <ZoomIn size={16} className="text-white" />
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
                  <ChevronLeft size={16} className="text-white" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    next()
                  }}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronRight size={16} className="text-white" />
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

      {zoomed && images.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-700/95 p-4"
          onClick={() => setZoomed(false)}
        >
          <div
            className="relative aspect-square max-h-[90vh] w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image src={images[active].url} alt={productName} fill className="object-contain" />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              setZoomed(false)
            }}
            className="absolute right-6 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-dark-500/80 transition-colors hover:bg-dark-400"
            aria-label="Fermer l'image"
          >
            <X size={20} className="text-white" />
          </button>

          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-dark-500 transition-colors hover:bg-dark-400"
                aria-label="Image precedente"
              >
                <ChevronLeft className="text-white" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-dark-500 transition-colors hover:bg-dark-400"
                aria-label="Image suivante"
              >
                <ChevronRight className="text-white" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
