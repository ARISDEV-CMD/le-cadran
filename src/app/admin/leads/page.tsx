import { prisma } from '@/lib/prisma'
import { Search, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Leads WhatsApp' }

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string }>
}) {
  const resolved = (await searchParams) ?? {}
  const page = Number(resolved.page ?? 1)
  const pageSize = 20
  const q = resolved.q?.trim()

  const where: any = {}
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { source: { contains: q, mode: 'insensitive' } }
    ]
  }

  const [total, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  const pageHref = (p: number) => {
    const params = new URLSearchParams()
    params.set('page', String(p))
    if (q) params.set('q', q)
    return `?${params.toString()}`
  }

  // Format the phone number to remove spaces/symbols for WhatsApp link
  const getWaLink = (phone: string, name: string | null) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '')
    const hello = name ? `Bonjour ${name} !` : 'Bonjour !'
    const text = `${hello} J'ai vu que vous étiez intéressé(e) par nos offres exclusives sur Le Cadran.`
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Acquisition</p>
          <h1 className="text-2xl font-display text-white">Leads WhatsApp</h1>
        </div>
        <p className="text-xs text-silver-500 font-sans">
          {total} prospect{total > 1 ? 's' : ''}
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
            placeholder="Rechercher (nom, téléphone, source)"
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
              {['Prospect', 'Téléphone', 'Source', 'Acquis le', 'Statut', 'Actions'].map((h) => (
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
            {leads.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-silver-500 font-body">
                  Aucun prospect trouvé
                </td>
              </tr>
            )}

            {leads.map((lead) => {
              return (
                <tr key={lead.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                  <td className="px-4 py-3">
                    <p className="text-white text-sm">
                      {lead.name || <span className="text-silver-500 italic">Inconnu</span>}
                    </p>
                    <p className="text-[10px] text-silver-500 font-mono mt-0.5">{lead.id.slice(-8)}</p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-sm text-silver-300 font-mono">{lead.phone}</p>
                  </td>

                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-1 bg-dark-600 border border-dark-200 text-[#24bcb8] text-[10px] font-bold rounded-md">
                      {lead.source}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-silver-500">
                      {new Date(lead.createdAt).toLocaleDateString('fr-FR', { 
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit' 
                      })}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-gold-500 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-gold-500" /> À relancer
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <a
                        href={getWaLink(lead.phone, lead.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white border border-[#25D366]/30 rounded-md text-xs font-bold transition-colors"
                      >
                        <MessageCircle size={14} />
                        Contacter
                      </a>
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
