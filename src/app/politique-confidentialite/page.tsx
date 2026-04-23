import type { Metadata } from 'next'

import { buildRobots } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Politique de confidentialite',
  description: 'Informations sur la collecte, l utilisation et la protection de vos donnees sur Le Cadran.',
  alternates: {
    canonical: '/politique-confidentialite',
  },
  robots: buildRobots(true, true),
}

export default function PolitiqueConfidentialitePage() {
  return (
    <main className="min-h-screen bg-dark-700">
      <div className="mx-auto max-w-3xl px-6 pb-20 pt-28">
        <h1 className="font-display text-4xl text-white md:text-5xl">Politique de confidentialite</h1>
        <div className="gold-divider mx-0 mt-4" />

        <p className="mt-6 text-sm font-body leading-relaxed text-silver-300 md:text-base">
          Cette page decrit les informations que nous collectons, comment nous les utilisons, et vos droits. Elle est en
          cours d edition et sera completee avec la liste detaillee des cookies et services utilises.
        </p>

        <div className="mt-10 space-y-8">
          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Donnees collectees</h2>
            <p className="mt-3 text-sm font-body leading-relaxed text-silver-300">
              Donnees de compte (nom, email), informations de commande, et donnees techniques necessaires au
              fonctionnement (session, panier, securite).
            </p>
          </section>

          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Cookies</h2>
            <p className="mt-3 text-sm font-body leading-relaxed text-silver-300">
              Les cookies essentiels sont necessaires au fonctionnement. Les cookies analytiques, marketing et de
              personnalisation ne sont deposes qu apres votre consentement. Nous conservons une preuve de votre choix
              (categories + date) afin de respecter nos obligations.
            </p>
          </section>

          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Vos droits</h2>
            <p className="mt-3 text-sm font-body leading-relaxed text-silver-300">
              Vous pouvez demander l acces, la rectification ou la suppression de vos donnees, et modifier vos
              preferences cookies a tout moment via le bouton "Preferences cookies".
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
