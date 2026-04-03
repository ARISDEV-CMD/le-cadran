'use client'

import Link from 'next/link';
import { motion } from 'framer-motion';

type CategoryNode = {
  id: string
  name: string
  slug: string
  image?: string | null
  children?: CategoryNode[]
}

function categoryHref(slug: string) {
  const params = new URLSearchParams()
  params.set('categorie', slug)
  params.set('page', '1')
  return `/catalogue?${params.toString()}`
}

const CATEGORY_ICONS: Record<string, string> = {
  'montres': '⌚',
  'montres-homme': '⌚',
  'montres-femme': '💍',
  'montres-enfant': '👦',
  'bijoux': '📿',
  'chaines-colliers': '📿',
  'bagues': '💎',
  'bracelets': '✨',
  'accessoires': '📦',
}

const QUICK_CATS = [
  { icon: '⌚', label: 'Automatiques', slug: 'montres-automatiques' },
  { icon: '⚡', label: 'Quartz', slug: 'montres-quartz' },
  { icon: '📱', label: 'Connectées', slug: 'montres-connectees' },
  { icon: '🌊', label: 'Plongée', slug: 'montres-plongee' },
  { icon: '🥇', label: 'Or 18K', slug: 'or-18k' },
  { icon: '💿', label: 'Argent', slug: 'argent' },
  { icon: '💠', label: 'Diamants', slug: 'diamants' },
  { icon: '🎁', label: 'Coffrets cadeau', slug: 'coffrets' },
  { icon: '🏷️', label: 'Promotions', slug: 'promotions' },
]

export default function HomeHighlights({ roots }: { roots: CategoryNode[] }) {
  // Build a flat list of categories for the grid
  const topCategories = roots.length > 0 ? roots.slice(0, 5) : [
    { id: '1', name: 'Montres Homme', slug: 'montres-homme' },
    { id: '2', name: 'Montres Femme', slug: 'montres-femme' },
    { id: '3', name: 'Chaînes & Bijoux', slug: 'bijoux' },
    { id: '4', name: 'Bagues & Pendentifs', slug: 'bagues' },
    { id: '5', name: 'Accessoires', slug: 'accessoires' },
  ]

  return (
    <>
      {/* =================== CATEGORIES GRID =================== */}
      <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="py-[52px] bg-ivory" style={{ fontFamily: 'var(--font-dm)' }}>
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex items-end justify-between mb-7">
            <div>
              <div className="text-[10px] font-extrabold tracking-[2px] uppercase text-gold-cadran mb-1.5">Explorez</div>
              <h2 className="font-playfair text-[28px] font-bold text-midnight leading-tight">Trouvez votre univers</h2>
            </div>
            <Link href="/catalogue" className="text-[13px] font-bold text-midnight flex items-center gap-1.5 px-4 py-2 border-[1.5px] border-border-cadran rounded-cadran-sm hover:border-gold-cadran hover:text-gold-cadran transition-all whitespace-nowrap">
              Tout voir →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={categoryHref(cat.slug)}
                className="group bg-white border-[1.5px] border-border-cadran rounded-cadran-md p-5 text-center cursor-pointer transition-all flex flex-col items-center gap-2.5 relative overflow-hidden hover:border-gold-cadran hover:-translate-y-[3px] hover:shadow-md"
              >
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gold-cadran scale-x-0 origin-left transition-transform group-hover:scale-x-100" />
                <span className="text-[32px] leading-none">{CATEGORY_ICONS[cat.slug] || '📦'}</span>
                <div className="text-[13px] font-bold text-midnight">{cat.name}</div>
              </Link>
            ))}
          </div>
        </div>
      </motion.section>

      {/* =================== QUICK CATS =================== */}
      <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="bg-white py-5 px-6" style={{ fontFamily: 'var(--font-dm)' }}>
        <div className="max-w-[1280px] mx-auto">
          <p className="text-[11px] font-extrabold tracking-[2px] uppercase text-grey mb-3">Accès rapide</p>
          <div className="flex gap-2.5 flex-wrap">
            {QUICK_CATS.map((cat) => (
              <Link
                key={cat.slug}
                href={categoryHref(cat.slug)}
                className="flex items-center gap-2 bg-white border-[1.5px] border-border-cadran rounded-cadran-sm px-4 py-2.5 text-[13px] font-semibold text-midnight transition-all cursor-pointer hover:border-gold-cadran hover:text-gold-cadran hover:bg-gold-pale"
              >
                <span className="text-base">{cat.icon}</span>
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </motion.section>
    </>
  )
}
