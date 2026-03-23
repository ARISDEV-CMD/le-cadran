import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { cn } from '@/lib/utils'
import LivePageRefresh from '@/components/live/LivePageRefresh'

export const metadata = { title: 'Support' }

export default async function AdminSupportPage() {
  const conversations = await prisma.supportConversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    take: 200,
    include: {
      user: { select: { name: true, email: true } },
      messages: { take: 1, orderBy: { createdAt: 'desc' }, select: { body: true, sender: true, createdAt: true } },
    },
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <LivePageRefresh resource="support" intervalMs={5000} />

      <div>
        <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Support</p>
        <h1 className="text-2xl font-display text-white">Conversations</h1>
      </div>

      <div className="bg-dark-500 border border-dark-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-200">
              {['Client', 'Dernier message', 'Statut', 'Dernière activité', 'Actions'].map((h) => (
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
            {conversations.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-12 text-silver-500 font-body">
                  Aucune conversation
                </td>
              </tr>
            )}

            {conversations.map((c) => {
              const last = c.messages[0]
              const customerLabel = c.user?.email ?? c.visitorEmail ?? c.visitorName ?? 'Anonyme'
              const secondary = c.user?.name ?? c.visitorPhone ?? ''
              return (
                <tr key={c.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                  <td className="px-4 py-3">
                    <p className="text-white text-xs">{customerLabel}</p>
                    {secondary && <p className="text-[10px] text-silver-500">{secondary}</p>}
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-xs text-silver-300 font-body line-clamp-2 max-w-md">
                      {last ? last.body : '-'}
                    </p>
                    {last && (
                      <p className="text-[10px] text-silver-500 mt-1 font-sans tracking-widest uppercase">
                        {last.sender === 'ADMIN' ? 'Admin' : 'Client'} •{' '}
                        {new Date(last.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'badge',
                        c.status === 'OPEN' ? 'badge-green' : 'badge-silver'
                      )}
                    >
                      {c.status === 'OPEN' ? 'Ouverte' : 'Fermée'}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-silver-500">
                      {new Date(c.lastMessageAt).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/support/${c.id}`}
                      className="text-xs text-gold-500 hover:text-gold-300 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      Ouvrir →
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
