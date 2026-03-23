import { NextRequest, NextResponse } from 'next/server'

import {
  analyticsPercentage,
  formatAnalyticsNumber,
  formatAnalyticsPercent,
  formatAnalyticsSignedPercent,
  getAdminAnalyticsData,
  resolveAnalyticsPeriod,
} from '@/lib/admin-analytics'
import { auth } from '@/lib/auth'
import { formatPrice } from '@/lib/utils'

const isAdmin = (role?: unknown) => role === 'ADMIN' || role === 'SUPER_ADMIN'

function escapeCsv(value: string | number) {
  const normalized = String(value ?? '')
  return `"${normalized.replace(/"/g, '""')}"`
}

function escapeHtml(value: string | number) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export async function GET(req: NextRequest) {
  const session = await auth()

  if (!session?.user || !isAdmin((session.user as any).role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const format = req.nextUrl.searchParams.get('format') ?? 'csv'
  if (!['csv', 'print', 'pdf'].includes(format)) {
    return NextResponse.json({ error: 'Format non pris en charge' }, { status: 400 })
  }

  const period = resolveAnalyticsPeriod(req.nextUrl.searchParams.get('period') ?? undefined)
  const data = await getAdminAnalyticsData(period)

  if (format === 'print' || format === 'pdf') {
    const section = (title: string, rows: Array<{ label: string; value: string; helper?: string }>) => `
      <section class="card">
        <h2>${escapeHtml(title)}</h2>
        <table>
          <thead>
            <tr>
              <th>Libellé</th>
              <th>Valeur</th>
              <th>Lecture</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
                  <tr>
                    <td>${escapeHtml(row.label)}</td>
                    <td>${escapeHtml(row.value)}</td>
                    <td>${escapeHtml(row.helper ?? '—')}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </section>
    `

    const html = `
      <!doctype html>
      <html lang="fr">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Rapport analytique • Le Cadran</title>
          <style>
            :root { color-scheme: light; }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              font-family: Inter, Arial, sans-serif;
              background: #f8fafc;
              color: #0f172a;
            }
            .page {
              max-width: 1120px;
              margin: 0 auto;
              padding: 32px 24px 56px;
            }
            .hero, .card {
              background: white;
              border: 1px solid #e2e8f0;
              padding: 24px;
              margin-bottom: 20px;
            }
            .eyebrow {
              text-transform: uppercase;
              letter-spacing: .24em;
              font-size: 11px;
              color: #a16207;
              margin: 0 0 10px;
            }
            h1 { margin: 0; font-size: 32px; }
            h2 { margin: 0 0 16px; font-size: 20px; }
            p { margin: 0; }
            .sub {
              color: #64748b;
              margin-top: 8px;
              font-size: 14px;
            }
            .metrics {
              display: grid;
              grid-template-columns: repeat(4, minmax(0, 1fr));
              gap: 16px;
              margin-top: 24px;
            }
            .metric {
              border: 1px solid #e2e8f0;
              padding: 16px;
            }
            .metric-label {
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: .18em;
              color: #64748b;
            }
            .metric-value {
              font-size: 24px;
              font-weight: 700;
              margin-top: 10px;
            }
            .metric-helper {
              margin-top: 8px;
              font-size: 12px;
              color: #475569;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 14px;
            }
            thead { background: #f8fafc; }
            th, td {
              text-align: left;
              padding: 12px 14px;
              border-top: 1px solid #e2e8f0;
              vertical-align: top;
            }
            th {
              border-top: none;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: .16em;
              color: #64748b;
            }
            .actions {
              display: flex;
              gap: 12px;
              margin-top: 20px;
            }
            .button {
              display: inline-block;
              border: 1px solid #cbd5e1;
              padding: 10px 14px;
              color: #0f172a;
              text-decoration: none;
              font-size: 12px;
              letter-spacing: .14em;
              text-transform: uppercase;
            }
            @media print {
              body { background: white; }
              .page { padding: 0; }
              .actions { display: none; }
              .hero, .card { border-color: #cbd5e1; margin-bottom: 16px; }
            }
          </style>
        </head>
        <body>
          <div class="page">
            <section class="hero">
              <p class="eyebrow">Le Cadran</p>
              <h1>Rapport analytique</h1>
              <p class="sub">Période analysée : ${escapeHtml(data.formatLabel)} · Fenêtre ${escapeHtml(data.periodLabel.toLowerCase())}</p>
              <div class="actions">
                <a class="button" href="/api/admin/analytics/export?period=${escapeHtml(period)}&format=csv">Télécharger CSV</a>
                <a class="button" href="#" onclick="window.print(); return false;">Imprimer / PDF</a>
              </div>
              <div class="metrics">
                <div class="metric">
                  <div class="metric-label">Chiffre d’affaires</div>
                  <div class="metric-value">${escapeHtml(formatPrice(data.revenueCurrent))}</div>
                  <div class="metric-helper">${escapeHtml(formatAnalyticsSignedPercent(data.revenueGrowth))}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Ticket moyen</div>
                  <div class="metric-value">${escapeHtml(formatPrice(data.averageOrderValue))}</div>
                  <div class="metric-helper">${escapeHtml(`${data.paidOrdersCount} commandes payées`)}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Nouveaux clients</div>
                  <div class="metric-value">${escapeHtml(formatAnalyticsNumber(data.newCustomersCurrent))}</div>
                  <div class="metric-helper">${escapeHtml(formatAnalyticsSignedPercent(data.signupGrowth))}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Paiements aboutis</div>
                  <div class="metric-value">${escapeHtml(formatAnalyticsPercent(data.paymentCompletionRate))}</div>
                  <div class="metric-helper">${escapeHtml(`${formatAnalyticsNumber(data.totalOrdersCurrent)} commandes créées`)}</div>
                </div>
              </div>
            </section>

            ${section(
              'Commandes',
              data.orderStatusSegments.map((segment) => ({
                label: segment.label,
                value: formatAnalyticsNumber(segment.value),
                helper: formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalOrdersCurrent)),
              }))
            )}

            ${section(
              'Moyens de paiement',
              data.paymentSegments.map((segment) => ({
                label: segment.label,
                value: formatAnalyticsNumber(segment.value),
                helper: formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalOrdersCurrent)),
              }))
            )}

            ${section(
              'Clients & fidélisation',
              [
                ...data.customerActivitySegments.map((segment) => ({
                  label: segment.label,
                  value: formatAnalyticsNumber(segment.value),
                  helper: formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalCustomers)),
                })),
                ...data.vipRows.map((segment) => ({
                  label: `VIP ${segment.label}`,
                  value: formatAnalyticsNumber(segment.value),
                  helper: formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalCustomers)),
                })),
              ]
            )}

            ${section(
              'Consentement cookies',
              [
                ...data.consentSegments.map((segment) => ({
                  label: segment.label,
                  value: formatAnalyticsNumber(segment.value),
                  helper: formatAnalyticsPercent(analyticsPercentage(segment.value, data.cookieConsentsCount)),
                })),
                {
                  label: 'Acceptation analytique',
                  value: formatAnalyticsPercent(data.consentAcceptance.analytics),
                  helper: 'Préférence analytique acceptée',
                },
                {
                  label: 'Acceptation marketing',
                  value: formatAnalyticsPercent(data.consentAcceptance.marketing),
                  helper: 'Préférence marketing acceptée',
                },
                {
                  label: 'Acceptation personnalisation',
                  value: formatAnalyticsPercent(data.consentAcceptance.personalization),
                  helper: 'Préférence personnalisation acceptée',
                },
              ]
            )}

            ${section(
              'Support & notifications',
              [
                {
                  label: 'Conversations ouvertes',
                  value: formatAnalyticsNumber(data.openSupportCount),
                  helper: `${data.supportConversationsCurrent} nouvelles sur la période`,
                },
                {
                  label: 'Part visiteurs',
                  value: formatAnalyticsPercent(data.supportVisitorShare),
                  helper: 'Conversations sans compte client',
                },
                {
                  label: 'Notifications générées',
                  value: formatAnalyticsNumber(data.notificationsCurrentCount),
                  helper: `${formatAnalyticsNumber(data.unreadNotificationsCount)} non lues`,
                },
              ]
            )}

            ${section(
              'Top catégories',
              data.topCategories.map((row) => ({
                label: row.label,
                value: row.meta ?? formatPrice(row.value),
                helper: row.helper,
              }))
            )}

            ${section(
              'Top produits',
              data.topProducts.map((row) => ({
                label: row.label,
                value: row.meta ?? formatPrice(row.value),
                helper: row.helper,
              }))
            )}
          </div>

          <script>
            window.setTimeout(() => window.print(), 250);
          </script>
        </body>
      </html>
    `

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    })
  }

  const rows: Array<[string, string, string, string]> = [
    ['Section', 'Label', 'Valeur', 'Détail'],
    ['Résumé', 'Période', data.periodLabel, data.formatLabel],
    ['Résumé', 'Chiffre d’affaires', formatPrice(data.revenueCurrent), formatAnalyticsSignedPercent(data.revenueGrowth)],
    ['Résumé', 'Ticket moyen', formatPrice(data.averageOrderValue), `${data.paidOrdersCount} commandes payées`],
    ['Résumé', 'Nouveaux clients', formatAnalyticsNumber(data.newCustomersCurrent), formatAnalyticsSignedPercent(data.signupGrowth)],
    ['Résumé', 'Clients récurrents', formatAnalyticsNumber(data.repeatCustomers), formatAnalyticsPercent(analyticsPercentage(data.repeatCustomers, data.totalCustomers))],
    ['Résumé', 'Paiements aboutis', formatAnalyticsPercent(data.paymentCompletionRate), `${data.totalOrdersCurrent} commandes créées`],
    ['Résumé', 'Consentements collectés', formatAnalyticsNumber(data.consentsCurrentCount), `${formatAnalyticsNumber(data.cookieConsentsCount)} au total`],
  ]

  data.orderStatusSegments.forEach((segment) => {
    rows.push(['Commandes', segment.label, formatAnalyticsNumber(segment.value), formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalOrdersCurrent))])
  })

  data.paymentSegments.forEach((segment) => {
    rows.push(['Paiements', segment.label, formatAnalyticsNumber(segment.value), formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalOrdersCurrent))])
  })

  data.customerActivitySegments.forEach((segment) => {
    rows.push(['Clients', segment.label, formatAnalyticsNumber(segment.value), formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalCustomers))])
  })

  data.vipRows.forEach((segment) => {
    rows.push(['VIP', segment.label, formatAnalyticsNumber(segment.value), formatAnalyticsPercent(analyticsPercentage(segment.value, data.totalCustomers))])
  })

  data.consentSegments.forEach((segment) => {
    rows.push(['Cookies', segment.label, formatAnalyticsNumber(segment.value), formatAnalyticsPercent(analyticsPercentage(segment.value, data.cookieConsentsCount))])
  })

  rows.push(
    ['Cookies', 'Acceptation analytique', formatAnalyticsPercent(data.consentAcceptance.analytics), ''],
    ['Cookies', 'Acceptation marketing', formatAnalyticsPercent(data.consentAcceptance.marketing), ''],
    ['Cookies', 'Acceptation personnalisation', formatAnalyticsPercent(data.consentAcceptance.personalization), ''],
    ['Support', 'Conversations ouvertes', formatAnalyticsNumber(data.openSupportCount), `${data.supportConversationsCurrent} nouvelles sur la période`],
    ['Support', 'Part visiteurs', formatAnalyticsPercent(data.supportVisitorShare), 'Conversations sans compte client'],
    ['Notifications', 'Volume émis', formatAnalyticsNumber(data.notificationsCurrentCount), `${formatAnalyticsNumber(data.unreadNotificationsCount)} non lues`]
  )

  data.topCategories.forEach((row) => {
    rows.push(['Top catégories', row.label, row.meta ?? formatPrice(row.value), row.helper ?? ''])
  })

  data.topProducts.forEach((row) => {
    rows.push(['Top produits', row.label, row.meta ?? formatPrice(row.value), row.helper ?? ''])
  })

  const csv = `\uFEFF${rows.map((row) => row.map(escapeCsv).join(';')).join('\n')}`
  const filename = `analytics-${period}-${new Date().toISOString().slice(0, 10)}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
