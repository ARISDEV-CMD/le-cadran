import Link from 'next/link';
import { motion } from 'framer-motion';
import { useState } from 'react';
import HeartMotionIcon from '@/components/lottie/HeartMotionIcon';

export default function SpotlightSection() {
  const [isWishlistHovered, setIsWishlistHovered] = useState(false);

  return (
    <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="py-[52px] bg-midnight" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="text-[10px] font-extrabold tracking-[2px] uppercase text-gold-cadran mb-1.5">Pièce Vedette</div>
            <h2 className="font-playfair text-[28px] font-bold text-white leading-tight">L&apos;Éclat en Mouvement</h2>
          </div>
          <Link href="/catalogue" className="text-[13px] font-bold text-gold-cadran flex items-center gap-1.5 px-4 py-2 border-[1.5px] border-gold-cadran/40 rounded-cadran-sm hover:bg-gold-cadran/10 transition-all whitespace-nowrap">
            Explorer →
          </Link>
        </div>

        <div className="bg-midnight rounded-cadran-lg overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[320px]">
          {/* Image side */}
          <div className="relative flex items-center justify-center text-[120px] min-h-[260px]" style={{ background: 'linear-gradient(135deg, #0a1020, #1a2a50)' }}>
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(212,175,55,.15), transparent 70%)' }} />
            <span className="relative z-10">⌚</span>
          </div>
          {/* Content side */}
          <div className="p-10 flex flex-col justify-center">
            <div className="text-[10px] font-extrabold tracking-[2px] uppercase text-gold-cadran mb-3">
              ✦ LE CADRAN · ÉDITION SIGNATURE
            </div>
            <h3 className="font-playfair text-[30px] font-bold text-white leading-tight mb-3">
              Seiko Presage<br /><em className="text-gold-cadran italic">Sharp Edged Series</em>
            </h3>
            <p className="text-[13px] text-white/60 leading-[1.7] mb-5">
              Inspiré de l&apos;art traditionnel japonais Kiriko, le cadran taillé reflète la lumière avec une précision chirurgicale. Un chef-d&apos;œuvre d&apos;horlogerie à l&apos;élégance intemporelle.
            </p>
            <div className="flex gap-2.5 flex-wrap mb-6">
              {['Automatique 4R35', 'Verre Saphir', '40.5mm', '100m', 'Bracelet Acier'].map((spec) => (
                <span key={spec} className="text-[11px] font-semibold text-white/70 bg-white/[.06] border border-white/10 rounded px-2.5 py-1 tracking-wide">
                  {spec}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3.5">
              <span className="font-playfair text-[30px] font-bold text-gold-cadran">185 000 XAF</span>
              <span className="text-sm text-white/35 line-through">220 000 XAF</span>
              <span className="bg-ruby text-white text-xs font-extrabold px-2 py-[3px] rounded">-16%</span>
            </div>
            <div className="flex gap-2.5 mt-5">
              <Link href="/catalogue?search=seiko+presage" className="btn-gold-cadran">
                Voir la fiche produit
              </Link>
              <button
                className="btn-outline-white-cadran inline-flex items-center gap-2"
                onMouseEnter={() => setIsWishlistHovered(true)}
                onMouseLeave={() => setIsWishlistHovered(false)}
                onFocus={() => setIsWishlistHovered(true)}
                onBlur={() => setIsWishlistHovered(false)}
              >
                <HeartMotionIcon
                  active={isWishlistHovered}
                  className="h-4 w-4 text-white"
                  size={16}
                />
                Ajouter aux favoris
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
