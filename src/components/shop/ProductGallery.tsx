'use client'
import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, ZoomIn, Play, Box, Camera, Watch, ImageOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import Product3DViewer from './Product3DViewer'

interface Img { id:string; url:string; alt?:string|null; position:number }
export default function ProductGallery({ images, productName, videoUrl, model3dUrl }: { images: Img[]; productName: string; videoUrl?: string | null; model3dUrl?: string | null }) {
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [viewMode, setViewMode] = useState<'images' | 'video' | '3d'>('images')
  const [imageLoaded, setImageLoaded] = useState(false)
  if (!images.length && !videoUrl && !model3dUrl) return (
    <div className="aspect-square bg-[#fcfdff] rounded-xl flex flex-col items-center justify-center gap-4">
      <ImageOff size={64} className="text-dark-300" />
      <span className="text-xs tracking-[0.2em] uppercase text-dark-300 font-sans">Aucune image</span>
    </div>
  )
  const prev = () => { setActive(a => (a-1+images.length)%images.length); setImageLoaded(false) }
  const next = () => { setActive(a => (a+1)%images.length); setImageLoaded(false) }
  return (
    <div className="space-y-3 sm:space-y-4">
      {(videoUrl || model3dUrl) && (
        <div className="flex gap-2 overflow-x-auto pb-1 sm:overflow-visible">
            <button onClick={() => setViewMode('images')} className={cn("flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs", viewMode === 'images' ? 'text-gold-500 bg-gold-500/10' : 'bg-[#fcfdff] text-silver-400 hover:text-slate-700 hover:bg-[#f5f7fb]')}>
              <Camera size={14} /> Photos
            </button>
          {videoUrl && (
            <button onClick={() => setViewMode('video')} className={cn("flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs", viewMode === 'video' ? 'text-gold-500 bg-gold-500/10' : 'bg-[#fcfdff] text-silver-400 hover:text-slate-700 hover:bg-[#f5f7fb]')}>
              <Play size={14} /> Vidéo
            </button>
          )}
          {model3dUrl && (
            <button onClick={() => setViewMode('3d')} className={cn("flex min-w-max flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-[11px] uppercase tracking-wider transition-colors sm:py-3 sm:text-xs", viewMode === '3d' ? 'text-gold-500 bg-gold-500/10' : 'bg-[#fcfdff] text-silver-400 hover:text-slate-700 hover:bg-[#f5f7fb]')}>
              <Box size={14} /> 3D
            </button>
          )}
        </div>
      )}

      {viewMode === 'images' && (
        <>
          <div className="relative aspect-square overflow-hidden rounded-[12px] bg-white group cursor-zoom-in sm:rounded-xl" onClick={() => setZoomed(true)}>
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 z-10 pointer-events-none bg-white flex items-center justify-center transition-opacity duration-500',
                imageLoaded ? 'opacity-0' : 'opacity-100'
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-dark-400/30 to-transparent bg-[length:200%_100%] animate-shimmer" />
              <Camera className="text-gold-500/20 animate-pulse" size={54} />
            </div>
            <Image
              src={images[active]?.url || ''}
              alt={images[active]?.alt??productName}
              fill
              className={cn(
                "object-contain transition-opacity duration-500",
                !imageLoaded && "opacity-0"
              )}
              onLoadingComplete={() => setImageLoaded(true)}
              priority
            />
            <div className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:right-4 sm:top-4 sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"><ZoomIn size={16} className="text-white" /></div>
            {images.length > 1 && <>
              <button onClick={e=>{e.stopPropagation();prev()}} className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"><ChevronLeft size={16} className="text-white" /></button>
              <button onClick={e=>{e.stopPropagation();next()}} className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-dark-700/60 opacity-100 transition-opacity sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover:opacity-100"><ChevronRight size={16} className="text-white" /></button>
              <div className="absolute bottom-3 right-3 rounded-full bg-dark-700/60 px-2 py-1 sm:bottom-4 sm:right-4"><span className="text-[10px] font-mono text-silver-300">{active+1} / {images.length}</span></div>
            </>}
          </div>
          {images.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {images.map((img,i) => (
                <button key={img.id} onClick={() => setActive(i)}
                  className={cn('relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-md transition-all sm:h-16 sm:w-16', i===active ? 'ring-2 ring-emerald opacity-100' : 'opacity-60 hover:opacity-100 bg-slate-50')}>
                  <Image src={img.url} alt="" fill className="object-contain" />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {viewMode === 'video' && videoUrl && (
        <div className="relative aspect-square bg-[#fcfdff] rounded-xl overflow-hidden">
          <video src={videoUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-contain" />
        </div>
      )}

      {viewMode === '3d' && model3dUrl && (
        <div className="relative aspect-square bg-[#fcfdff] rounded-xl overflow-hidden">
          <Product3DViewer url={model3dUrl} />
        </div>
      )}
      {zoomed && (
        <div className="fixed inset-0 z-50 bg-dark-700/95 flex items-center justify-center p-4" onClick={() => setZoomed(false)}>
          <div className="relative max-w-3xl max-h-[90vh] w-full aspect-square" onClick={e=>e.stopPropagation()}>
            <Image src={images[active].url} alt={productName} fill className="object-contain" />
          </div>
          <button onClick={() => setZoomed(false)} className="absolute top-6 right-6 text-white text-2xl hover:text-gold-400">✕</button>
          {images.length > 1 && <>
            <button onClick={prev} className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-dark-500 rounded-full flex items-center justify-center transition-colors hover:bg-dark-400"><ChevronLeft className="text-white" /></button>
            <button onClick={next} className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-dark-500 rounded-full flex items-center justify-center transition-colors hover:bg-dark-400"><ChevronRight className="text-white" /></button>
          </>}
        </div>
      )}
    </div>
  )
}
