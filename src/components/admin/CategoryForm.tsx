'use client'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { slugify } from '@/lib/utils'
import { cn } from '@/lib/utils'

type CategoryOption = { id: string; name: string; slug: string; parentId: string | null }

export default function CategoryForm({
  mode,
  initial,
  categories,
}: {
  mode: 'create' | 'edit'
  initial?: {
    id: string
    name: string
    slug: string
    description: string | null
    image: string | null
    order: number
    parentId: string | null
  }
  categories: CategoryOption[]
}) {
  const router = useRouter()
  const [name, setName] = useState(initial?.name ?? '')
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [image, setImage] = useState(initial?.image ?? '')
  const [order, setOrder] = useState(String(initial?.order ?? 0))
  const [parentId, setParentId] = useState<string>(initial?.parentId ?? '')
  const [loading, setLoading] = useState(false)
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug))

  const parentOptions = useMemo(() => {
    const currentId = initial?.id ?? null
    return categories.filter((c) => c.id !== currentId)
  }, [categories, initial?.id])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanedName = name.trim()
    if (!cleanedName) {
      toast.error('Le nom est obligatoire')
      return
    }

    setLoading(true)
    try {
      const payload = {
        name: cleanedName,
        slug: slug.trim() || undefined,
        description,
        image: image.trim() || null,
        order: Number.isFinite(Number(order)) ? Number(order) : 0,
        parentId: parentId || null,
      }

      const res = await fetch(
        mode === 'create' ? '/api/admin/categories' : `/api/admin/categories/${initial!.slug}`,
        {
          method: mode === 'create' ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible d’enregistrer la catégorie')

      toast.success(mode === 'create' ? 'Catégorie créée' : 'Catégorie mise à jour')
      router.push('/admin/categories')
      router.refresh()
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur catégorie')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Nom *
          </label>
          <input
            value={name}
            onChange={(e) => {
              const next = e.target.value
              setName(next)
              if (!slugTouched) setSlug(slugify(next))
            }}
            className="input-luxury"
            placeholder="Ex: Montres"
          />
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Slug
          </label>
          <input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(slugify(e.target.value))
            }}
            className="input-luxury"
            placeholder="montres"
          />
          <p className="text-[10px] text-silver-600 font-body mt-1">Auto-généré si vide.</p>
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Parent (optionnel)
          </label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="input-luxury"
          >
            <option value="">- Aucun -</option>
            {parentOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Description (optionnel)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-luxury h-24 resize-none"
            placeholder="Description courte…"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Image (URL, optionnel)
          </label>
          <input
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="input-luxury"
            placeholder="https://…"
          />
        </div>

        <div>
          <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
            Ordre
          </label>
          <input
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            className="input-luxury"
            inputMode="numeric"
            placeholder="0"
          />
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="btn-outline-gold px-5"
          disabled={loading}
        >
          Annuler
        </button>
        <button
          type="submit"
          className={cn('btn-gold px-6', loading && 'opacity-80', loading && 'inline-flex items-center gap-2')}
          disabled={loading}
        >
          {loading ? <Loading01MotionIcon active className="h-4 w-4 text-dark-700" size={16} /> : null}
          {loading ? 'Enregistrement…' : mode === 'create' ? 'Créer' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}
