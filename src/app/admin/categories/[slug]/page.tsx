import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import CategoryForm from '@/components/admin/CategoryForm'

export const metadata = { title: 'Modifier catégorie' }

export default async function AdminEditCategoryPage({
  params,
}: {
  params?: Promise<{ slug: string }>
}) {
  const resolvedParams = await params
  if (!resolvedParams?.slug) notFound()

  const [category, categories] = await Promise.all([
    prisma.category.findUnique({
      where: { slug: resolvedParams.slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        image: true,
        order: true,
        parentId: true,
      },
    }),
    prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, parentId: true },
    }),
  ])

  if (!category) notFound()

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <Link href="/admin/categories" className="text-xs text-silver-500 hover:text-gold-400 transition-colors tracking-widest uppercase">
          ← Catégories
        </Link>
        <h1 className="text-2xl font-display text-white mt-2">Modifier la catégorie</h1>
        <p className="text-xs text-silver-500 font-sans mt-2">
          {category.name} <span className="text-silver-600 font-mono">({category.slug})</span>
        </p>
      </div>

      <div className="bg-dark-500 border border-dark-200 p-6">
        <CategoryForm mode="edit" initial={category} categories={categories} />
      </div>
    </div>
  )
}

