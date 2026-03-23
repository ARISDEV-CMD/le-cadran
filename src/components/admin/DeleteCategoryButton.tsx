'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function DeleteCategoryButton({
  slug,
  name,
  disabled,
}: {
  slug: string
  name: string
  disabled?: boolean
}) {
  const [deleting, setDeleting] = useState(false)

  const onDelete = async () => {
    if (disabled || deleting) return
    if (!confirm(`Supprimer la catégorie "${name}" ?`)) return

    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/categories/${slug}`, { method: 'DELETE' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de supprimer la catégorie')
      toast.success('Catégorie supprimée')
      window.location.reload()
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur suppression catégorie')
    } finally {
      setDeleting(false)
    }
  }

  const title = disabled
    ? 'Impossible: catégorie utilisée (produits ou sous-catégories)'
    : deleting
      ? 'Suppression…'
      : 'Supprimer'

  return (
    <button
      type="button"
      onClick={() => void onDelete()}
      disabled={disabled || deleting}
      className={cn(
        'p-1.5 transition-colors',
        disabled
          ? 'text-silver-700 cursor-not-allowed'
          : 'text-silver-500 hover:text-red-400',
        deleting && 'opacity-60'
      )}
      title={title}
      aria-label={title}
    >
      <Trash2 size={14} />
    </button>
  )
}

