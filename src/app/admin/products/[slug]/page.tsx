import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import ProductForm from '@/components/admin/ProductForm'

export default async function EditProductPage({ params }: { params?: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  if (!resolvedParams?.slug) notFound()

  const product = await prisma.product.findUnique({
    where: { slug: resolvedParams.slug },
    include: { images: true, variants: true, specs: true, tags: true, category: true, brand: true },
  })
  if (!product) notFound()
  return <ProductForm initialData={product} isEdit />
}
