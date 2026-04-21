'use client'

import HeartMotionIcon from '@/components/lottie/HeartMotionIcon'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function HeroSection() {
  const [stockCount, setStockCount] = useState(0)
  const [clientsCount, setClientsCount] = useState(0)

  useEffect(() => {
    const animateCounter = (setter: (n: number) => void, target: number, duration: number) => {
      let start = 0
      const step = target / (duration / 16)
      const timer = setInterval(() => {
        start += step
        if (start >= target) {
          setter(target)
          clearInterval(timer)
        } else {
          setter(Math.floor(start))
        }
      }, 16)
      return () => clearInterval(timer)
    }

    const cleanups: Array<() => void> = []
    const timeout = setTimeout(() => {
      cleanups.push(animateCounter(setStockCount, 500, 1200))
      cleanups.push(animateCounter(setClientsCount, 1200, 1500))
    }, 400)

    return () => {
      clearTimeout(timeout)
      cleanups.forEach((fn) => fn())
    }
  }, [])

  return (
    <>
      {/* =================== HERO =================== */}
      <section className="hero-redesign">
        <div className="hero-bg-pattern" />
        <div className="hero-grid-lines" />
        <div className="hero-inner-redesign">
          {/* Left content */}
          <div>
            <div className="hero-eyebrow-redesign">Nouvelle Collection 2025</div>
            <h1 className="hero-title-redesign">
              L&apos;Art du<br />
              <em>Temps Précieux</em>
            </h1>
            <p className="hero-sub-redesign">
              Horlogerie & Bijouterie de Luxe au Cameroun.<br />
              Chaque pièce est sélectionnée pour son authenticité, sa finition et son histoire.
            </p>
            <div className="hero-ctas-redesign">
              <Link href="/catalogue?categorie=montres" className="btn-gold-cadran">
                Découvrir les montres →
              </Link>
              <Link href="/catalogue?categorie=bijoux" className="btn-outline-white-cadran">
                Voir les bijoux
              </Link>
            </div>
            <div className="hero-stats-redesign">
              <div className="hero-stat">
                <div className="hero-stat-val">{stockCount}+</div>
                <div className="hero-stat-lbl">Pièces en stock</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-val">2 ans</div>
                <div className="hero-stat-lbl">Garantie</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-val">24h</div>
                <div className="hero-stat-lbl">Livraison Douala</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-val">{clientsCount}+</div>
                <div className="hero-stat-lbl">Clients satisfaits</div>
              </div>
            </div>
          </div>

          {/* Right card */}
          <div className="hero-card-redesign">
            <div className="hero-card-img-redesign">
              ⌚
              <div className="hero-card-badge-redesign">-16%</div>
              <div className="hero-card-fav-motion-redesign">
                <HeartMotionIcon className="h-5 w-5 text-white" size={20} />
              </div>
              <div className="hero-card-fav-redesign">♡</div>
            </div>
            <div className="hero-card-body-redesign">
              <div className="hero-card-brand-redesign">Seiko · Pièce vedette</div>
              <div className="hero-card-name-redesign">Presage Automatique 4R35</div>
              <div className="hero-card-specs-redesign">
                <span className="hero-card-spec-redesign">Automatique</span>
                <span className="hero-card-spec-redesign">Saphir</span>
                <span className="hero-card-spec-redesign">40.5mm</span>
                <span className="hero-card-spec-redesign">100m</span>
              </div>
              <div className="hero-card-price-row-redesign">
                <div>
                  <div className="hero-card-price-redesign">185 000 XAF</div>
                  <div className="hero-card-old-redesign">220 000 XAF</div>
                </div>
                <Link href="/catalogue?search=seiko+presage" className="hero-card-btn-redesign">+ Panier</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================== TRUST STRIP =================== */}
      <div className="trust-strip-redesign">
        <div className="trust-inner-redesign">
          {[
            { icon: '🚚', title: 'Livraison sécurisée', sub: 'Partout à Douala en 24h' },
            { icon: '✅', title: 'Authenticité garantie', sub: 'Chaque pièce certifiée' },
            { icon: '🛡️', title: 'Garantie 2 ans', sub: 'Service après-vente inclus' },
            { icon: '📱', title: 'Paiement Mobile Money', sub: 'Orange & MTN acceptés' },
            { icon: '💬', title: 'Conseil WhatsApp', sub: 'Réponse en moins de 2h' },
          ].map((item) => (
            <div key={item.title} className="trust-item-redesign">
              <span className="trust-icon-redesign">{item.icon}</span>
              <div>
                <div className="trust-text-main-redesign">{item.title}</div>
                <div className="trust-text-sub-redesign">{item.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .hero-redesign {
          background: var(--midnight);
          min-height: 540px;
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: stretch;
          font-family: var(--font-dm);
        }

        .hero-bg-pattern {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse 60% 80% at 70% 50%, rgba(28,46,94,.8), transparent),
            radial-gradient(ellipse 40% 60% at 20% 20%, rgba(212,175,55,.06), transparent),
            radial-gradient(ellipse 30% 40% at 80% 80%, rgba(212,175,55,.04), transparent);
        }

        .hero-grid-lines {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(212,175,55,.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(212,175,55,.04) 1px, transparent 1px);
          background-size: 60px 60px;
        }

        .hero-inner-redesign {
          max-width: 1280px;
          margin: 0 auto;
          padding: 60px 24px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          align-items: center;
          position: relative;
          z-index: 2;
          width: 100%;
        }

        .hero-eyebrow-redesign {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(212,175,55,.12);
          border: 1px solid rgba(212,175,55,.25);
          border-radius: 999px;
          padding: 5px 14px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--gold-cadran);
          margin-bottom: 20px;
          animation: fadeUp .6s .1s both;
        }
        .hero-eyebrow-redesign::before { content: '✦'; font-size: 9px; }

        .hero-title-redesign {
          font-family: var(--font-playfair);
          font-size: clamp(36px, 5vw, 58px);
          font-weight: 700;
          color: #fff;
          line-height: 1.1;
          margin-bottom: 20px;
          animation: fadeUp .6s .2s both;
        }
        .hero-title-redesign em {
          font-style: italic;
          color: var(--gold-cadran);
        }

        .hero-sub-redesign {
          color: rgba(255,255,255,.65);
          font-size: 15px;
          line-height: 1.7;
          margin-bottom: 32px;
          max-width: 440px;
          animation: fadeUp .6s .3s both;
        }

        .hero-ctas-redesign {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          animation: fadeUp .6s .4s both;
        }

        .hero-stats-redesign {
          display: flex;
          gap: 24px;
          margin-top: 36px;
          animation: fadeUp .6s .5s both;
          flex-wrap: wrap;
        }
        .hero-stat-val {
          font-family: var(--font-playfair);
          font-size: 26px;
          font-weight: 700;
          color: var(--gold-cadran);
          line-height: 1;
        }
        .hero-stat-lbl {
          font-size: 11px;
          color: rgba(255,255,255,.5);
          margin-top: 3px;
          font-weight: 500;
        }

        .hero-card-redesign {
          background: rgba(255,255,255,.05);
          border: 1px solid rgba(212,175,55,.2);
          border-radius: 18px;
          overflow: hidden;
          backdrop-filter: blur(10px);
          animation: fadeLeft .7s .3s both;
          max-width: 420px;
          margin-left: auto;
        }
        .hero-card-img-redesign {
          height: 260px;
          background: linear-gradient(135deg, #1a2540 0%, #0a1020 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          font-size: 100px;
        }
        .hero-card-img-redesign::after {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 60% 40%, rgba(212,175,55,.12), transparent 70%);
        }
        .hero-card-badge-redesign {
          position: absolute;
          top: 14px;
          left: 14px;
          z-index: 2;
          background: var(--ruby);
          color: white;
          font-size: 11px;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 4px;
        }
        .hero-card-fav-redesign,
        .hero-card-fav-motion-redesign {
          position: absolute;
          top: 12px;
          right: 14px;
          z-index: 2;
          width: 32px;
          height: 32px;
          background: rgba(255,255,255,.1);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          cursor: pointer;
          border: 1px solid rgba(255,255,255,.15);
          transition: all var(--transition);
        }
        .hero-card-fav-redesign {
          display: none;
        }
        .hero-card-fav-motion-redesign:hover {
          background: rgba(239,68,68,.2);
          border-color: var(--ruby);
        }
        .hero-card-body-redesign { padding: 18px 20px 20px; }
        .hero-card-brand-redesign {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--gold-cadran);
        }
        .hero-card-name-redesign {
          font-family: var(--font-playfair);
          font-size: 18px;
          font-weight: 600;
          color: white;
          margin-top: 4px;
        }
        .hero-card-specs-redesign {
          display: flex;
          gap: 8px;
          margin-top: 10px;
          flex-wrap: wrap;
        }
        .hero-card-spec-redesign {
          font-size: 10px;
          font-weight: 600;
          color: rgba(255,255,255,.6);
          background: rgba(255,255,255,.06);
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 4px;
          padding: 3px 8px;
          letter-spacing: .5px;
        }
        .hero-card-price-row-redesign {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 14px;
        }
        .hero-card-price-redesign {
          font-size: 22px;
          font-weight: 800;
          color: var(--gold-cadran);
        }
        .hero-card-old-redesign {
          font-size: 13px;
          color: rgba(255,255,255,.35);
          text-decoration: line-through;
          margin-top: 2px;
        }
        .hero-card-btn-redesign {
          background: var(--gold-cadran);
          color: var(--midnight);
          border: none;
          border-radius: var(--radius-sm);
          padding: 10px 18px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all var(--transition);
          text-decoration: none;
          display: inline-block;
        }
        .hero-card-btn-redesign:hover {
          background: #E8C447;
          transform: scale(1.03);
        }

        /* Trust strip */
        .trust-strip-redesign {
          background: var(--midnight);
          border-bottom: 1px solid rgba(212,175,55,.1);
          overflow: hidden;
        }
        .trust-inner-redesign {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 24px;
          display: flex;
        }
        .trust-item-redesign {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 16px 20px;
          border-right: 1px solid rgba(255,255,255,.05);
          transition: background var(--transition);
        }
        .trust-item-redesign:last-child { border-right: none; }
        .trust-item-redesign:hover { background: rgba(212,175,55,.05); }
        .trust-icon-redesign { font-size: 20px; flex-shrink: 0; }
        .trust-text-main-redesign { font-size: 12px; font-weight: 700; color: #fff; }
        .trust-text-sub-redesign { font-size: 11px; color: var(--grey); }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeLeft {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @media (max-width: 1024px) {
          .hero-inner-redesign {
            grid-template-columns: 1fr;
            gap: 28px;
            padding: 48px 20px;
          }
          .hero-card-redesign {
            max-width: 100%;
            margin-left: 0;
          }
          .trust-inner-redesign {
            flex-wrap: wrap;
          }
          .trust-item-redesign {
            flex: 0 0 50%;
            border-right: none;
            border-bottom: 1px solid rgba(255,255,255,.05);
          }
        }

        @media (max-width: 640px) {
          .hero-ctas-redesign {
            flex-direction: column;
            align-items: stretch;
          }
          .hero-stats-redesign {
            gap: 16px;
          }
          .trust-item-redesign {
            flex: 0 0 100%;
          }
        }
      `}</style>
    </>
  )
}
