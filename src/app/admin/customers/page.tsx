import { prisma } from '@/lib/prisma'
import { formatPrice, cn } from '@/lib/utils'
import { Search } from 'lucide-react'

export const metadata = { title: 'Clients' }

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string }>
}) {
  const resolved = (await searchParams) ?? {}
  const page = Number(resolved.page ?? 1)
  const pageSize = 20
  const q = resolved.q?.trim()

  const where: any = { role: 'CUSTOMER' }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
    ]
  }

  const [total, customers] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    }),
  ])

  const customerIds = customers.map((c) => c.id)
  const [paidAgg, lastOrderAgg] = customerIds.length
    ? await Promise.all([
      prisma.order.groupBy({
        by: ['userId'],
        where: { userId: { in: customerIds }, paymentStatus: 'PAID' },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ['userId'],
        where: { userId: { in: customerIds } },
        _max: { createdAt: true },
      }),
    ])
    : [[], []]

  const paidByUserId = new Map(
    paidAgg.map((row) => [row.userId, { total: row._sum.total ?? 0, count: row._count._all }])
  )
  const lastOrderByUserId = new Map(lastOrderAgg.map((row) => [row.userId, row._max.createdAt]))

  const totalPages = Math.ceil(total / pageSize)

  const pageHref = (p: number) => {
    const params = new URLSearchParams()
    params.set('page', String(p))
    if (q) params.set('q', q)
    return `?${params.toString()}`
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Gestion</p>
          <h1 className="text-2xl font-display text-white">Clients</h1>
        </div>
        <p className="text-xs text-silver-500 font-sans">
          {total} client{total > 1 ? 's' : ''}
        </p>
      </div>

      {/* Search */}
      <form className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-silver-500 pointer-events-none z-10" />
          <input
            name="q"
            defaultValue={q}
            className="input-luxury !pl-10"
            placeholder="Rechercher (nom, email, téléphone)"
          />
        </div>
        <button type="submit" className="btn-outline-gold px-5">
          Rechercher
        </button>
      </form>

      {/* Table */}
      <div className="bg-dark-500 border border-dark-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-200">
              {['Client', 'Contact', 'Commandes', 'Dépenses', 'Dernière commande', 'Inscription', 'Actions'].map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-3 text-[10px] tracking-[0.2em] uppercase text-silver-500 font-sans whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-silver-500 font-body">
                  Aucun client trouvé
                </td>
              </tr>
            )}

            {customers.map((c) => {
              const paid = paidByUserId.get(c.id)
              const last = lastOrderByUserId.get(c.id)

              return (
                <tr key={c.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                  <td className="px-4 py-3">
                    <p className="text-white text-sm">
                      {c.name || <span className="text-silver-500">-</span>}
                    </p>
                    <p className="text-[10px] text-silver-500 font-mono">{c.id.slice(-8)}</p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-xs text-silver-300">{c.email}</p>
                    <p className="text-[10px] text-silver-600 font-mono mt-1">{c.phone || '-'}</p>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-white">{c._count.orders}</span>
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-sm font-display text-white">{formatPrice(paid?.total ?? 0)}</p>
                    <p className="text-[10px] text-silver-600 font-sans">
                      {paid?.count ?? 0} paiement{(paid?.count ?? 0) > 1 ? 's' : ''} validé{(paid?.count ?? 0) > 1 ? 's' : ''}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-silver-500">
                      {last ? new Date(last).toLocaleDateString('fr-FR') : '-'}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-silver-500">
                      {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a
                        href={`mailto:${c.email}`}
                        className="text-xs text-gold-500 hover:text-gold-300 transition-colors"
                      >
                        Email
                      </a>
                      {c.phone && (
                        <a
                          href={`tel:${c.phone}`}
                          className="text-xs text-silver-400 hover:text-white transition-colors"
                        >
                          Appeler
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={pageHref(p)}
              className={cn(
                'w-8 h-8 flex items-center justify-center text-xs border transition-colors',
                p === page
                  ? 'bg-gold-500 text-dark-700 border-gold-500'
                  : 'border-dark-200 text-silver-400 hover:border-gold-500/50 hover:text-gold-400'
              )}
            >
              {p}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
