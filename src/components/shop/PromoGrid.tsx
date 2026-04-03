'use client'

import Link from 'next/link';
import { motion } from 'framer-motion';

export default function PromoGrid() {
  return (
    <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="pt-2 pb-[52px] bg-ivory" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Banner 1 - Montres */}
          <Link
            href="/catalogue?categorie=montres"
            className="group rounded-cadran-lg overflow-hidden relative h-[200px] flex items-end cursor-pointer transition-transform hover:-translate-y-[3px] hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, #0F1628 0%, #1C2E5E 60%, #2d3a6e 100%)' }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-playfair text-[80px] font-black text-white/[.04] whitespace-nowrap tracking-tight pointer-events-none select-none">
              WATCHES
            </div>
            <span className="absolute top-5 right-6 text-[56px] opacity-70 pointer-events-none">⌚</span>
            <div className="p-5 relative z-10">
              <span className="inline-block bg-gold-cadran text-midnight text-[10px] font-extrabold tracking-[1.5px] uppercase px-2.5 py-[3px] rounded-[3px] mb-2">
                Tendance
              </span>
              <div className="font-playfair text-[22px] font-bold text-white leading-tight">
                Collection Montres<br />Automatiques
              </div>
              <div className="text-xs text-white/60 mt-1">L&apos;excellence à votre poignet</div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs font-bold text-gold-cadran">
                Découvrir l&apos;offre →
              </div>
            </div>
          </Link>

          {/* Banner 2 - Bijoux */}
          <Link
            href="/catalogue?categorie=bijoux"
            className="group rounded-cadran-lg overflow-hidden relative h-[200px] flex items-end cursor-pointer transition-transform hover:-translate-y-[3px] hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1a0a00 0%, #3d1a00 60%, #5c2800 100%)' }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-playfair text-[80px] font-black text-white/[.04] whitespace-nowrap tracking-tight pointer-events-none select-none">
              BIJOUX
            </div>
            <span className="absolute top-5 right-6 text-[56px] opacity-70 pointer-events-none">📿</span>
            <div className="p-5 relative z-10">
              <span className="inline-block bg-ruby text-white text-[10px] font-extrabold tracking-[1.5px] uppercase px-2.5 py-[3px] rounded-[3px] mb-2">
                Prestige
              </span>
              <div className="font-playfair text-[22px] font-bold text-white leading-tight">
                Bijoux & Or 18K
              </div>
              <div className="text-xs text-white/60 mt-1">Éclat éternel et précision</div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs font-bold text-[#ff9f6b]">
                Découvrir l&apos;offre →
              </div>
            </div>
          </Link>
        </div>
      </div>
    </motion.section>
  )
}
