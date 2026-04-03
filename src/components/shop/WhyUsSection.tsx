import { motion } from 'framer-motion';
export default function WhyUsSection() {
  const reasons = [
    {
      icon: '◈',
      title: 'Authenticité Garantie',
      desc: 'Chaque pièce est soigneusement sélectionnée, vérifiée et authentifiée par nos experts horlogers avant la mise en vente.',
    },
    {
      icon: '◎',
      title: 'Livraison à Douala',
      desc: 'Livraison sécurisée à domicile ou en bureau partout à Douala et au Cameroun en 24h ouvrées, emballage luxe inclus.',
    },
    {
      icon: '◇',
      title: 'Service Premium',
      desc: 'Un conseiller dédié disponible sur WhatsApp pour vous accompagner dans votre choix et répondre à toutes vos questions.',
    },
  ]

  return (
    <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.5, ease: 'easeOut' }} className="py-[52px] bg-gold-pale" style={{ fontFamily: 'var(--font-dm)' }}>
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="text-center mb-8">
          <div className="text-[10px] font-extrabold tracking-[2px] uppercase text-gold-cadran mb-1.5">Pourquoi nous choisir</div>
          <h2 className="font-playfair text-[28px] font-bold text-midnight leading-tight">L&apos;Excellence à votre Service</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {reasons.map((r) => (
            <div
              key={r.title}
              className="bg-white border-[1.5px] border-border-cadran rounded-cadran-md p-7 text-center transition-all hover:border-gold-cadran hover:shadow-md hover:-translate-y-[3px]"
            >
              <div className="w-[52px] h-[52px] rounded-[14px] bg-gold-pale border-[1.5px] border-gold-cadran-light flex items-center justify-center text-2xl mx-auto mb-4">
                {r.icon}
              </div>
              <div className="font-playfair text-[17px] font-bold text-midnight mb-2">{r.title}</div>
              <div className="text-[13px] text-grey leading-relaxed">{r.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
