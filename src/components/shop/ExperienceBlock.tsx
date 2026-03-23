'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

type ImmersiveProduct = {
  id: string
  name: string
  slug: string
  description: string
  videoUrl: string | null
  model3dUrl: string | null
  price: number
}

interface ExperienceBlockProps {
  products: ImmersiveProduct[]
}

export default function ExperienceBlock({ products }: ExperienceBlockProps) {
  const activeProduct = products.length > 0 ? products[0] : {
    id: 'demo',
    name: 'Audemars Piguet Royal Oak',
    slug: 'audemars-piguet-royal-oak',
    description: 'Une icône de la haute horlogerie, maintenant disponible en immersion totale.',
    videoUrl: null,
    model3dUrl: null,
    price: 45000000
  }

  return (
    <section className="relative w-full h-[70vh] min-h-[500px] overflow-hidden bg-dark-900 flex items-center">
      {/* Background Graphic instead of Video */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="w-full h-full bg-dark-800 flex items-center justify-center relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[150px] md:text-[250px] font-display font-bold text-dark-500/20 whitespace-nowrap select-none pointer-events-none tracking-tighter">
            LE CADRAN
          </div>
        </div>
        {/* Overlay Darkener */}
        <div className="absolute inset-0 bg-gradient-to-r from-dark-900/95 via-dark-900/50 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 w-full">
        <div className="max-w-xl">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="text-gold-500 text-[10px] tracking-[0.4em] uppercase font-bold mb-4 block">
              Innovation & Tradition
            </span>
            <h2 className="text-4xl md:text-6xl font-display text-white mb-4 leading-tight">
              L'Éclat en <span className="text-gold-500 italic">Mouvement</span>
            </h2>
            <p className="text-silver-300 text-lg font-body mb-8 leading-relaxed max-w-sm">
              {activeProduct.description}
            </p>
            
            <div className="flex flex-wrap gap-4 items-center">
              <Link
                href={`/shop/products/${activeProduct.slug}`}
                className="px-8 py-4 bg-gold-500 text-dark-900 text-xs font-bold uppercase tracking-[0.2em] hover:bg-white transition-colors flex items-center gap-3"
              >
                Découvrir la pièce <ArrowRight size={16} />
              </Link>
              
              {activeProduct.model3dUrl && (
                 <button className="px-8 py-4 border border-white/20 text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-white/10 transition-colors flex items-center gap-3">
                   Vue 3D Interactive
                 </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      <style jsx>{`
        section {
          clip-path: inset(0 0 0 0);
        }
      `}</style>
    </section>
  )
}
