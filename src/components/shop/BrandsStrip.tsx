import { motion } from 'framer-motion';
export default function BrandsStrip() {
  const brands = [
    { icon: '⌚', name: 'Seiko' },
    { icon: '⌚', name: 'Rolex' },
    { icon: '⌚', name: 'Casio' },
    { icon: '⌚', name: 'Orient' },
    { icon: '⌚', name: 'Citizen' },
    { icon: '⌚', name: 'Tissot' },
    { icon: '⌚', name: 'Omega' },
  ]

  return (
    <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="py-8 bg-ivory" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="max-w-[1280px] mx-auto px-6">
        <p className="text-center text-[11px] font-extrabold tracking-[2px] uppercase text-grey mb-5">Nos Marques</p>
        <div className="flex border-[1.5px] border-border-cadran rounded-cadran-md overflow-hidden">
          {brands.map((brand, i) => (
            <div
              key={brand.name}
              className={`flex-1 py-[18px] px-3 text-center font-playfair text-base font-bold text-grey transition-all cursor-pointer flex flex-col items-center gap-1 hover:bg-gold-pale hover:text-midnight ${i < brands.length - 1 ? 'border-r border-border-cadran' : ''}`}
            >
              <span className="text-xl">{brand.icon}</span>
              <span className="text-sm sm:text-base">{brand.name}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
