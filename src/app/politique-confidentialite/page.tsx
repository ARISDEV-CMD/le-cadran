import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Informations sur la collecte, l’utilisation et la protection de vos données sur Le Cadran.',
}

export default function PolitiqueConfidentialitePage() {
  return (
    <main className="min-h-screen bg-dark-700">
      <div className="max-w-3xl mx-auto px-6 pt-28 pb-20">
        <h1 className="font-display text-4xl md:text-5xl text-white">Politique de confidentialité</h1>
        <div className="gold-divider mx-0 mt-4" />

        <p className="mt-6 text-sm md:text-base font-body text-silver-300 leading-relaxed">
          Cette page décrit les informations que nous collectons, comment nous les utilisons, et vos droits. Elle est en
          cours d&apos;édition et sera complétée avec la liste détaillée des cookies et services utilisés.
        </p>

        <div className="mt-10 space-y-8">
          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Données collectées</h2>
            <p className="mt-3 text-sm font-body text-silver-300 leading-relaxed">
              Données de compte (nom, email), informations de commande, et données techniques nécessaires au
              fonctionnement (session, panier, sécurité).
            </p>
          </section>

          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Cookies</h2>
            <p className="mt-3 text-sm font-body text-silver-300 leading-relaxed">
              Les cookies essentiels sont nécessaires au fonctionnement. Les cookies analytiques, marketing et de
              personnalisation ne sont déposés qu&apos;après votre consentement. Nous conservons une preuve de votre choix
              (catégories + date) afin de respecter nos obligations.
            </p>
          </section>

          <section className="border border-dark-50 bg-dark-600 p-6">
            <h2 className="font-display text-2xl text-white">Vos droits</h2>
            <p className="mt-3 text-sm font-body text-silver-300 leading-relaxed">
              Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données, et modifier vos
              préférences cookies à tout moment via le bouton « Préférences cookies ».
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
