import { prisma } from '@/lib/prisma'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { Plus, Search, Edit } from 'lucide-react'
import DeleteCategoryButton from '@/components/admin/DeleteCategoryButton'

export const metadata = { title: 'Catégories' }

export default async function AdminCategoriesPage({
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
      { slug: { contains: q, mode: 'insensitive' } },
    ]
  }

  const [total, categories] = await Promise.all([
    prisma.category.count({ where }),
    prisma.category.findMany({
      where,
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        parent: true,
        _count: { select: { products: true, children: true } },
      },
    }),
  ])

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
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Catalogue</p>
          <h1 className="text-2xl font-display text-white">Catégories</h1>
        </div>
        <Link href="/admin/categories/new" className="btn-gold">
          <Plus size={14} /> Ajouter
        </Link>
      </div>

      {/* Search */}
      <form className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-silver-500 pointer-events-none z-10" />
          <input
            name="q"
            defaultValue={q}
            className="input-luxury !pl-10"
            placeholder="Rechercher (nom, slug)"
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
              {['Nom', 'Slug', 'Parent', 'Ordre', 'Produits', 'Sous-catégories', 'Màj', 'Actions'].map((h) => (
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
            {categories.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-silver-500 font-body">
                  Aucune catégorie
                </td>
              </tr>
            )}

            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-dark-200 hover:bg-dark-400 transition-colors group">
                <td className="px-4 py-3">
                  <p className="text-white text-sm">{cat.name}</p>
                  {cat.description && (
                    <p className="text-[10px] text-silver-600 font-body truncate max-w-[340px]">
                      {cat.description}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-gold-400">{cat.slug}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-silver-400">{cat.parent?.name ?? '-'}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-white font-mono">{cat.order}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-white">{cat._count.products}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-white">{cat._count.children}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-silver-500">
                    {new Date(cat.updatedAt).toLocaleDateString('fr-FR')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      href={`/admin/categories/${cat.slug}`}
                      className="p-1.5 text-silver-500 hover:text-gold-400 transition-colors"
                      title="Modifier"
                      aria-label="Modifier"
                    >
                      <Edit size={14} />
                    </Link>

                    <DeleteCategoryButton
                      slug={cat.slug}
                      name={cat.name}
                      disabled={cat._count.products > 0 || cat._count.children > 0}
                    />
                  </div>
                </td>
              </tr>
            ))}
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
