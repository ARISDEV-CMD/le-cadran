import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import CategoryForm from '@/components/admin/CategoryForm'

export const metadata = { title: 'Nouvelle catégorie' }

export default async function AdminNewCategoryPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true, parentId: true },
  })

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <Link href="/admin/categories" className="text-xs text-silver-500 hover:text-gold-400 transition-colors tracking-widest uppercase">
          ← Catégories
        </Link>
        <h1 className="text-2xl font-display text-white mt-2">Créer une catégorie</h1>
        <p className="text-xs text-silver-500 font-sans mt-2">
          Organisez votre catalogue (ex: Montres → Homme/Femme).
        </p>
      </div>

      <div className="bg-dark-500 border border-dark-200 p-6">
        <CategoryForm mode="create" categories={categories} />
      </div>
    </div>
  )
}

