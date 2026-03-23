import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import {
  CircleDollarSign,
  Cookie,
  Download,
  FileText,
  ShoppingBag,
  UserRoundPlus,
  Users,
} from 'lucide-react'

import {
  ANALYTICS_PERIODS,
  analyticsPercentage,
  analyticsPluralize,
  formatAnalyticsNumber,
  formatAnalyticsPercent,
  formatAnalyticsSignedPercent,
  getAdminAnalyticsData,
  resolveAnalyticsPeriod,
  type AnalyticsBarDatum,
  type AnalyticsSegment,
  type AnalyticsTimeDatum,
} from '@/lib/admin-analytics'
import { cn, formatPrice } from '@/lib/utils'

export const metadata = { title: 'Analytique' }

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function buildDonutBackground(segments: AnalyticsSegment[]) {
  const total = sum(segments.map((segment) => segment.value))

  if (!total) {
    return 'conic-gradient(#2b333d 0deg 360deg)'
  }

  let offset = 0
  const stops = segments
    .filter((segment) => segment.value > 0)
    .map((segment) => {
      const start = offset
      const end = offset + (segment.value / total) * 360
      offset = end
      return `${segment.color} ${start}deg ${end}deg`
    })

  return `conic-gradient(${stops.join(', ')})`
}

function AnalyticsCard({
  title,
  eyebrow,
  description,
  href,
  children,
  className,
}: {
  title: string
  eyebrow?: string
  description?: string
  href?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('min-w-0 overflow-hidden border border-dark-200 bg-dark-500 p-6 h-full', className)}>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          {eyebrow ? (
            <p className="text-[10px] tracking-[0.25em] uppercase text-gold-500 font-sans mb-2">{eyebrow}</p>
          ) : null}
          <h2 className="text-lg font-display text-white">{title}</h2>
          {description ? (
            <p className="text-xs text-silver-400 font-sans mt-2 max-w-xl">{description}</p>
          ) : null}
        </div>
        {href ? (
          <Link
            href={href}
            className="text-[10px] tracking-[0.22em] uppercase text-gold-500 hover:text-gold-400 transition-colors font-sans"
          >
            Ouvrir
          </Link>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function AnalyticsSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <div className="border-l-2 border-gold-500 pl-4">
        <p className="text-[10px] tracking-[0.24em] uppercase text-gold-500 font-sans">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-display text-white">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-silver-400 font-sans">{description}</p>
      </div>
      {children}
    </section>
  )
}

function KPIStat({
  label,
  value,
  sublabel,
  accent,
  icon: Icon,
}: {
  label: string
  value: string
  sublabel: string
  accent?: 'gold' | 'green' | 'blue'
  icon: LucideIcon
}) {
  const accentClass =
    accent === 'green'
      ? 'text-green-400'
      : accent === 'blue'
        ? 'text-blue-400'
        : 'text-gold-400'

  return (
    <div className="border border-dark-200 bg-dark-500 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <p className="text-[10px] tracking-[0.22em] uppercase text-silver-500 font-sans">{label}</p>
        <Icon size={16} className={accentClass} />
      </div>
      <p className="text-2xl font-display text-white">{value}</p>
      <p className={cn('text-xs font-sans mt-2', accentClass)}>{sublabel}</p>
    </div>
  )
}

function HighlightChip({
  label,
  value,
  tone = 'gold',
}: {
  label: string
  value: string
  tone?: 'gold' | 'green' | 'blue' | 'silver'
}) {
  const toneClass =
    tone === 'green'
      ? 'text-green-400 border-green-500/25 bg-green-500/5'
      : tone === 'blue'
        ? 'text-blue-400 border-blue-500/25 bg-blue-500/5'
        : tone === 'silver'
          ? 'text-silver-300 border-silver-500/25 bg-silver-500/5'
          : 'text-gold-400 border-gold-500/25 bg-gold-500/5'

  return (
    <div className={cn('min-w-0 border px-4 py-3', toneClass)}>
      <p className="text-[10px] tracking-[0.2em] uppercase font-sans break-words">{label}</p>
      <p className="mt-2 text-base sm:text-lg font-display leading-snug break-words">{value}</p>
    </div>
  )
}

function DonutChart({
  segments,
  value,
  valueLabel,
}: {
  segments: AnalyticsSegment[]
  value: string
  valueLabel: string
}) {
  const total = sum(segments.map((segment) => segment.value))
  const background = buildDonutBackground(segments)

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[180px,minmax(0,1fr)] lg:items-center">
      <div className="mx-auto relative h-40 w-40">
        <div className="h-full w-full rounded-full border border-dark-200" style={{ background }} />
        <div className="absolute inset-[18px] border border-dark-200 bg-dark-700 flex flex-col items-center justify-center text-center rounded-full px-2">
          <p className="text-2xl font-display text-white leading-none">{value}</p>
          <p className="text-[10px] tracking-[0.18em] uppercase text-silver-500 font-sans mt-2">{valueLabel}</p>
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        {segments.map((segment) => {
          const share = analyticsPercentage(segment.value, total)
          return (
            <div key={segment.label} className="min-w-0 border border-dark-200 bg-dark-600 px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
                  <p className="min-w-0 flex-1 break-words text-sm leading-5 text-white">{segment.label}</p>
                </div>
                <div className="shrink-0 pl-3 text-right">
                  <p className="text-sm font-display text-white">{formatAnalyticsNumber(segment.value)}</p>
                  <p className="text-[10px] text-silver-500 font-sans">{formatAnalyticsPercent(share)}</p>
                </div>
              </div>
              {segment.helper ? <p className="text-xs text-silver-500 font-sans mt-2">{segment.helper}</p> : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WeeklyBars({
  data,
  formatValue,
  color = 'from-gold-600 to-gold-400',
}: {
  data: AnalyticsTimeDatum[]
  formatValue: (value: number) => string
  color?: string
}) {
  const maxValue = Math.max(...data.map((item) => item.value), 0)

  if (!data.length) {
    return <p className="text-sm text-silver-500 font-sans">Aucune donnée disponible sur la période.</p>
  }

  return (
    <div className="space-y-4">
      <div className={cn('grid gap-3', data.length > 7 ? 'grid-cols-4 md:grid-cols-6 xl:grid-cols-12' : 'grid-cols-4 md:grid-cols-7')}>
        {data.map((item) => {
          const height = maxValue > 0 ? Math.max((item.value / maxValue) * 100, item.value > 0 ? 10 : 0) : 0
          return (
            <div key={item.label} className="flex flex-col gap-3">
              <div className="h-44 border border-dark-200 bg-dark-600 p-2 flex items-end">
                <div className="w-full">
                  <p className="text-[10px] text-silver-500 font-sans mb-2 truncate">{formatValue(item.value)}</p>
                  <div className={cn('w-full bg-gradient-to-t', color)} style={{ height: `${height}%` }} />
                </div>
              </div>
              <div>
                <p className="text-xs text-white font-sans">{item.label}</p>
                <p className="text-[10px] text-silver-500 font-sans">{item.helper}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function HorizontalBarList({
  data,
  emptyMessage,
  valueFormatter = (value: number) => formatAnalyticsNumber(value),
}: {
  data: AnalyticsBarDatum[]
  emptyMessage: string
  valueFormatter?: (value: number) => string
}) {
  const maxValue = Math.max(...data.map((item) => item.value), 0)

  if (!data.length) {
    return <p className="text-sm text-silver-500 font-sans">{emptyMessage}</p>
  }

  return (
    <div className="space-y-4">
      {data.map((item) => {
        const content = (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm leading-5 text-white">{item.label}</p>
                {item.helper ? <p className="text-[11px] text-silver-500 font-sans mt-1">{item.helper}</p> : null}
              </div>
              <div className="shrink-0 pl-3 text-right">
                <p className="text-sm font-display text-white">{item.meta ?? valueFormatter(item.value)}</p>
              </div>
            </div>
            <div className="mt-3 h-2 border border-dark-200 bg-dark-700">
              <div
                className="h-full"
                style={{
                  width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`,
                  backgroundColor: item.color ?? '#C9A84C',
                }}
              />
            </div>
          </>
        )

        if (item.href) {
          return (
            <Link
              key={item.label}
              href={item.href}
              className="block border border-dark-200 bg-dark-600 px-4 py-4 hover:border-gold-500/30 transition-colors"
            >
              {content}
            </Link>
          )
        }

        return (
          <div key={item.label} className="border border-dark-200 bg-dark-600 px-4 py-4">
            {content}
          </div>
        )
      })}
    </div>
  )
}

function MetricStack({ items }: { items: Array<{ label: string; value: string; helper?: string }> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="border border-dark-200 bg-dark-600 px-4 py-4">
          <p className="text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans">{item.label}</p>
          <p className="text-lg font-display text-white mt-2">{item.value}</p>
          {item.helper ? <p className="text-xs text-silver-500 font-sans mt-2">{item.helper}</p> : null}
        </div>
      ))}
    </div>
  )
}

function RateBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-white">{label}</p>
        <p className="text-xs text-silver-400 font-sans">{formatAnalyticsPercent(value)}</p>
      </div>
      <div className="h-2 border border-dark-200 bg-dark-700">
        <div className="h-full" style={{ width: `${Math.min(value, 100)}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<{ period?: string }>
}) {
  const resolved = (await searchParams) ?? {}
  const period = resolveAnalyticsPeriod(resolved.period)
  const data = await getAdminAnalyticsData(period)

  return (
    <div className="space-y-10 overflow-x-hidden animate-fade-in">
      <section className="border border-dark-200 bg-gradient-to-r from-dark-500 via-dark-400 to-dark-500 p-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-2 font-sans">Pilotage avancé</p>
              <h1 className="text-3xl font-display text-white">Analytique enrichie</h1>
              <p className="text-sm text-silver-300 font-sans mt-3 leading-6">
                Lecture consolidée des ventes, des comptes, des préférences cookies et de l’activité opérationnelle.
                Le filtre de période et les exports permettent maintenant d’exploiter ce tableau de bord comme un vrai outil de pilotage.
              </p>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:w-full xl:max-w-[520px]">
              <HighlightChip label="Période" value={data.formatLabel} tone="silver" />
              <HighlightChip
                label="Croissance CA"
                value={formatAnalyticsSignedPercent(data.revenueGrowth)}
                tone={data.revenueGrowth >= 0 ? 'green' : 'gold'}
              />
              <HighlightChip label="Paiements aboutis" value={formatAnalyticsPercent(data.paymentCompletionRate)} tone="gold" />
              <HighlightChip
                label="Consentements complets"
                value={formatAnalyticsPercent(analyticsPercentage(data.consentSegments[0].value, data.cookieConsentsCount))}
                tone="green"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-2">
              {Object.entries(ANALYTICS_PERIODS).map(([key, config]) => (
                <Link
                  key={key}
                  href={`/admin/analytics?period=${key}`}
                  className={cn(
                    'px-3 py-2 text-[10px] tracking-[0.22em] uppercase border font-sans transition-colors',
                    key === period
                      ? 'bg-gold-500 text-dark-700 border-gold-500'
                      : 'border-dark-200 text-silver-400 hover:border-gold-500/50 hover:text-gold-300'
                  )}
                >
                  {config.label}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`/api/admin/analytics/export?period=${period}&format=csv`}
                className="inline-flex items-center gap-2 px-3 py-2 text-[10px] tracking-[0.22em] uppercase border border-dark-200 text-silver-300 hover:border-gold-500/50 hover:text-gold-300 transition-colors font-sans"
              >
                <Download size={14} />
                Export CSV
              </a>
              <Link
                href={`/api/admin/analytics/export?period=${period}&format=pdf`}
                target="_blank"
                className="inline-flex items-center gap-2 px-3 py-2 text-[10px] tracking-[0.22em] uppercase border border-dark-200 text-silver-300 hover:border-gold-500/50 hover:text-gold-300 transition-colors font-sans"
              >
                <FileText size={14} />
                Export PDF
              </Link>
            </div>
          </div>
        </div>
      </section>

      <AnalyticsSection
        eyebrow="Vue d’ensemble"
        title="Indicateurs clés"
        description="Les KPI essentiels pour piloter rapidement le chiffre d’affaires, l’acquisition et la collecte de consentement."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-5">
        <KPIStat
          label={`CA encaissé · ${data.periodLabel}`}
          value={formatPrice(data.revenueCurrent)}
          sublabel={`${data.paidOrdersCount} ${analyticsPluralize(data.paidOrdersCount, 'commande')} payée${data.paidOrdersCount > 1 ? 's' : ''}`}
          accent="gold"
          icon={CircleDollarSign}
        />
        <KPIStat
          label="Ticket moyen"
          value={formatPrice(data.averageOrderValue)}
          sublabel={`${formatAnalyticsSignedPercent(data.revenueGrowth)} vs période précédente`}
          accent={data.revenueGrowth >= 0 ? 'green' : 'gold'}
          icon={ShoppingBag}
        />
        <KPIStat
          label="Nouveaux clients"
          value={formatAnalyticsNumber(data.newCustomersCurrent)}
          sublabel={`${formatAnalyticsSignedPercent(data.signupGrowth)} de croissance acquisition`}
          accent="blue"
          icon={UserRoundPlus}
        />
        <KPIStat
          label="Clients récurrents"
          value={formatAnalyticsNumber(data.repeatCustomers)}
          sublabel={`${formatAnalyticsPercent(analyticsPercentage(data.repeatCustomers, data.totalCustomers))} de la base clients`}
          accent="gold"
          icon={Users}
        />
        <KPIStat
          label="Consentements collectés"
          value={formatAnalyticsNumber(data.consentsCurrentCount)}
          sublabel={`${formatAnalyticsNumber(data.cookieConsentsCount)} préférences stockées au total`}
          accent="green"
          icon={Cookie}
        />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        eyebrow="Business"
        title="Ventes, commandes et merchandising"
        description="Une lecture plus structurée des revenus, des statuts de commandes, des paiements et des familles de produits qui tirent la performance."
      >
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-12">
          <AnalyticsCard
            title="Traction commerciale"
            eyebrow="Revenus"
            description={`Évolution du chiffre d’affaires encaissé sur ${data.periodLabel.toLowerCase()}.`}
            href="/admin/orders"
            className="2xl:col-span-8"
          >
            <WeeklyBars data={data.weeklyRevenue} formatValue={(value) => formatPrice(value)} />
            <div className="mt-6">
              <MetricStack
                items={[
                  {
                    label: 'Commandes suivies',
                    value: formatAnalyticsNumber(data.totalOrdersCurrent),
                    helper: `${data.paidOrdersCount} réglées sur la période`,
                  },
                  {
                    label: 'Catalogue actif',
                    value: formatAnalyticsNumber(data.activeProducts),
                    helper: 'Produits actuellement publiés',
                  },
                  {
                    label: 'Conversion paiement',
                    value: formatAnalyticsPercent(data.paymentCompletionRate),
                    helper: 'Commandes encaissées / commandes créées',
                  },
                  {
                    label: 'Clients récurrents',
                    value: formatAnalyticsNumber(data.repeatCustomers),
                    helper: 'Ont déjà commandé plus d’une fois',
                  },
                ]}
              />
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Répartition des statuts"
            eyebrow="Commandes"
            description={`Photo instantanée des commandes créées sur ${data.periodLabel.toLowerCase()}.`}
            className="2xl:col-span-4"
          >
            <DonutChart
              segments={data.orderStatusSegments}
              value={formatAnalyticsNumber(data.totalOrdersCurrent)}
              valueLabel="commandes"
            />
          </AnalyticsCard>

          <AnalyticsCard
            title="Mix de paiement"
            eyebrow="Encaissements"
            description={`Part de chaque moyen de paiement parmi les commandes de ${data.periodLabel.toLowerCase()}.`}
            className="2xl:col-span-4"
          >
            <DonutChart
              segments={data.paymentSegments}
              value={formatAnalyticsPercent(data.paymentCompletionRate)}
              valueLabel="paiements aboutis"
            />
          </AnalyticsCard>

          <AnalyticsCard
            title="Catégories qui performent"
            eyebrow="Catalogue"
            description={`Top catégories par chiffre d’affaires encaissé sur ${data.periodLabel.toLowerCase()}.`}
            href="/admin/categories"
            className="2xl:col-span-4"
          >
            <HorizontalBarList
              data={data.topCategories}
              emptyMessage="Aucune catégorie n’a encore généré de chiffre d’affaires sur la période."
            />
          </AnalyticsCard>

          <AnalyticsCard
            title="Produits à forte traction"
            eyebrow="Merchandising"
            description={`Les références qui génèrent le plus de valeur sur ${data.periodLabel.toLowerCase()}.`}
            href="/admin/products"
            className="2xl:col-span-4"
          >
            <HorizontalBarList
              data={data.topProducts}
              emptyMessage="Aucun produit n’a encore été vendu sur la période."
            />
          </AnalyticsCard>
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        eyebrow="Clients & préférences"
        title="Acquisition, segmentation et cookies"
        description="Les comptes, leur activité, leur rétention et les signaux de consentement sont maintenant regroupés dans le même parcours de lecture."
      >
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-12">
          <AnalyticsCard
            title="Acquisition"
            eyebrow="Utilisateurs"
            description={`Rythme de création de comptes sur ${data.periodLabel.toLowerCase()}.`}
            href="/admin/customers"
            className="2xl:col-span-8"
          >
            <WeeklyBars
              data={data.weeklyUsers}
              formatValue={(value) => `${formatAnalyticsNumber(value)} ${analyticsPluralize(value, 'compte')}`}
              color="from-silver-500 to-gold-400"
            />
          </AnalyticsCard>

          <AnalyticsCard
            title="Santé de la base clients"
            eyebrow="Utilisateurs"
            description="Segmentation active, à relancer et dormante, avec lecture du niveau VIP."
            href="/admin/customers"
            className="2xl:col-span-4"
          >
            <DonutChart
              segments={data.customerActivitySegments}
              value={formatAnalyticsNumber(data.totalCustomers)}
              valueLabel="clients"
            />

            <div className="mt-6 space-y-3">
              {data.vipRows.map((row) => (
                <div key={row.label} className="border border-dark-200 bg-dark-600 px-4 py-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />
                      <p className="min-w-0 break-words text-sm text-white">{row.label}</p>
                    </div>
                    <p className="shrink-0 text-sm font-display text-white">{formatAnalyticsNumber(row.value)}</p>
                  </div>
                </div>
              ))}
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Intelligence consentement"
            eyebrow="Cookies"
            description="Vision sur le niveau de consentement et l’acceptation de chaque catégorie."
            className="2xl:col-span-6"
          >
            <DonutChart
              segments={data.consentSegments}
              value={formatAnalyticsNumber(data.cookieConsentsCount)}
              valueLabel="consentements"
            />

            <div className="mt-6 space-y-4">
              <RateBar label="Cookies analytiques" value={data.consentAcceptance.analytics} color="#22c55e" />
              <RateBar label="Cookies marketing" value={data.consentAcceptance.marketing} color="#C9A84C" />
              <RateBar label="Personnalisation" value={data.consentAcceptance.personalization} color="#A8B5C1" />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="border border-dark-200 bg-dark-600 px-4 py-4">
                <p className="text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans">Profils identifiés</p>
                <p className="text-lg font-display text-white mt-2">{formatAnalyticsPercent(data.identifiedConsentShare)}</p>
              </div>
              <div className="border border-dark-200 bg-dark-600 px-4 py-4">
                <p className="text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans">Collecte période</p>
                <p className="text-lg font-display text-white mt-2">{formatAnalyticsNumber(data.consentsCurrentCount)}</p>
              </div>
            </div>
          </AnalyticsCard>
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        eyebrow="Opérations"
        title="Support, notifications et charge équipe"
        description="La supervision opérationnelle est isolée du commercial pour éviter le mélange entre pilotage business et activité de traitement."
      >
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-12">
          <AnalyticsCard
            title="Opérations & engagement"
            eyebrow="Surveillance"
            description="Charge support, volume de notifications et part des conversations anonymes."
            href="/admin/support"
            className="2xl:col-span-7"
          >
            <MetricStack
              items={[
                {
                  label: 'Conversations ouvertes',
                  value: formatAnalyticsNumber(data.openSupportCount),
                  helper: `${data.supportConversationsCurrent} nouvelles conversations sur la période`,
                },
                {
                  label: 'Notifications émises',
                  value: formatAnalyticsNumber(data.notificationsCurrentCount),
                  helper: `${formatAnalyticsNumber(data.unreadNotificationsCount)} encore non lues`,
                },
                {
                  label: 'Part visiteurs',
                  value: formatAnalyticsPercent(data.supportVisitorShare),
                  helper: 'Conversations créées sans compte client',
                },
                {
                  label: 'Point d’attention',
                  value: data.unreadNotificationsCount > 0 ? 'À traiter' : 'Sous contrôle',
                  helper: 'Basé sur les notifications non lues actuelles',
                },
              ]}
            />
          </AnalyticsCard>

          <AnalyticsCard
            title="Canaux qui sollicitent l’équipe"
            eyebrow="Charge"
            description={`Vue croisée des notifications et messages support reçus sur ${data.periodLabel.toLowerCase()}.`}
            className="2xl:col-span-5"
          >
            <HorizontalBarList
              data={[
                ...data.notificationSegments.map((segment) => ({
                  label: segment.label,
                  value: segment.value,
                  helper: `Notifications générées sur ${data.periodLabel.toLowerCase()}`,
                  meta: formatAnalyticsNumber(segment.value),
                  color: segment.color,
                })),
                ...data.supportMessageRows,
              ]}
              emptyMessage="Aucune activité opérationnelle notable."
            />
          </AnalyticsCard>
        </div>
      </AnalyticsSection>
    </div>
  )
}
