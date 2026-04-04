'use client'

import { AnimatePresence, motion } from 'framer-motion'

type OrderSuccessCelebrationProps = {
  open: boolean
}

const PARTICLES = [
  { left: '6%', delay: 0, duration: 2.2, rotate: -18, type: 'flower', symbol: '✿', size: 22, color: '#f59e0b' },
  { left: '12%', delay: 0.12, duration: 2.4, rotate: 14, type: 'ribbon', size: 18, color: '#24bcb8' },
  { left: '18%', delay: 0.2, duration: 2.1, rotate: -10, type: 'flower', symbol: '❀', size: 18, color: '#f472b6' },
  { left: '24%', delay: 0.28, duration: 2.5, rotate: 22, type: 'ribbon', size: 14, color: '#0d1b3e' },
  { left: '30%', delay: 0.05, duration: 2.3, rotate: -24, type: 'flower', symbol: '✽', size: 16, color: '#22c55e' },
  { left: '36%', delay: 0.18, duration: 2.15, rotate: 8, type: 'ribbon', size: 16, color: '#f59e0b' },
  { left: '42%', delay: 0.3, duration: 2.35, rotate: -16, type: 'flower', symbol: '✿', size: 20, color: '#ec4899' },
  { left: '48%', delay: 0.08, duration: 2.6, rotate: 20, type: 'ribbon', size: 20, color: '#7dd3fc' },
  { left: '54%', delay: 0.14, duration: 2.18, rotate: -6, type: 'flower', symbol: '❀', size: 18, color: '#f97316' },
  { left: '60%', delay: 0.24, duration: 2.45, rotate: 16, type: 'ribbon', size: 14, color: '#34d399' },
  { left: '66%', delay: 0.1, duration: 2.25, rotate: -20, type: 'flower', symbol: '✽', size: 17, color: '#fde047' },
  { left: '72%', delay: 0.22, duration: 2.32, rotate: 24, type: 'ribbon', size: 18, color: '#f43f5e' },
  { left: '78%', delay: 0.04, duration: 2.5, rotate: -14, type: 'flower', symbol: '✿', size: 20, color: '#a78bfa' },
  { left: '84%', delay: 0.16, duration: 2.2, rotate: 12, type: 'ribbon', size: 16, color: '#38bdf8' },
  { left: '90%', delay: 0.26, duration: 2.4, rotate: -8, type: 'flower', symbol: '❀', size: 18, color: '#fb7185' },
]

export default function OrderSuccessCelebration({ open }: OrderSuccessCelebrationProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
        >
          <div className="absolute inset-0 bg-[#0d1b3e]/12 backdrop-blur-[1px]" />

          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/70 via-white/25 to-transparent" />

          {PARTICLES.map((particle, index) => {
            const horizontalDrift = index % 2 === 0 ? 34 : -34

            return (
              <motion.div
                key={`${particle.left}-${index}`}
                initial={{ y: -120, opacity: 0, x: 0, rotate: 0, scale: 0.7 }}
                animate={{
                  y: ['0vh', '26vh', '58vh', '100vh'],
                  x: [0, horizontalDrift * 0.45, horizontalDrift, horizontalDrift * 0.3],
                  rotate: [0, particle.rotate, particle.rotate * -0.65, particle.rotate * 1.2],
                  opacity: [0, 1, 1, 0.12],
                  scale: [0.7, 1, 1, 0.86],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: particle.duration,
                  delay: particle.delay,
                  ease: 'easeInOut',
                  times: [0, 0.28, 0.72, 1],
                }}
                className="absolute top-0"
                style={{ left: particle.left }}
              >
                {particle.type === 'flower' ? (
                  <span
                    style={{
                      color: particle.color,
                      fontSize: `${particle.size}px`,
                      textShadow: '0 4px 18px rgba(255,255,255,0.35)',
                    }}
                  >
                    {particle.symbol}
                  </span>
                ) : (
                  <span
                    className="block rounded-full"
                    style={{
                      width: `${particle.size * 0.42}px`,
                      height: `${particle.size * 2.2}px`,
                      background: `linear-gradient(180deg, ${particle.color}, rgba(255,255,255,0.95))`,
                      boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                    }}
                  />
                )}
              </motion.div>
            )
          })}

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="absolute inset-x-4 top-24 mx-auto max-w-sm rounded-[28px] border-white/70 bg-white/92 px-6 py-5 text-center shadow-[0_28px_70px_rgba(13,27,62,0.22)]"
          >
            {/* <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-[#24bcb8]">
              Commande validee
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-[#0d1b3e]">
              Merci pour votre commande
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#51607b]">
              Les fleurs et rubans tombent pendant que nous vous emmenons vers le suivi de commande.
            </p> */}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
