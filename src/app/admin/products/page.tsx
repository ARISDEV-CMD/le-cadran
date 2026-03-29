import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import ProductAdminTable from '@/components/admin/ProductAdminTable'

export const metadata = { title: 'Produits' }

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string }>
}) {
  const resolved = (await searchParams) ?? {}
  const page     = Number(resolved.page ?? 1)
  const pageSize = 20
  const q        = resolved.q

  const where = q
    ? { isActive: true, OR: [
        { name:  { contains: q, mode: 'insensitive' as const } },
        { sku:   { contains: q, mode: 'insensitive' as const } },
        { brand: { name: { contains: q, mode: 'insensitive' as const } } },
      ]}
    : { isActive: true }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip:    (page - 1) * pageSize,
      take:    pageSize,
      include: {
        images:   { orderBy: { position: 'asc' }, take: 1 },
        category: true,
        brand:    true,
        tags:     true,
      },
    }),
  ])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-gold-500 mb-1">Catalogue</p>
          <h1 className="text-2xl font-display text-white">Produits</h1>
        </div>
        <Link href="/admin/products/new" className="btn-gold">
          <Plus size={14} /> Ajouter un produit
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
            placeholder="Rechercher par nom, SKU, marque..."
          />
        </div>
        <button type="submit" className="btn-outline-gold px-5">
          Rechercher
        </button>
      </form>

      <ProductAdminTable products={products as any} total={total} page={page} pageSize={pageSize} />
    </div>
  )
}
