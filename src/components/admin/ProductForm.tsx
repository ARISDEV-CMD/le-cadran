'use client'

import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Plus, ArrowLeft, Film, Box, Upload, Link2, Sparkles } from 'lucide-react'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import Trash2MotionIcon from '@/components/lottie/Trash2MotionIcon'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { normalizeProductDescription, normalizeProductVariants, parseProductDescriptionBlocks } from '@/lib/product-format'
import ProductDescriptionRichText from '@/components/ui/ProductDescriptionRichText'
import {
  filterOutHomeSectionTags,
  hasHomeSectionTag,
  HOME_FEATURED_TAG,
  HOME_PROMO_TAG,
  HOME_SELECTION_TAG,
  HOME_SPOTLIGHT_TAG,
  HOME_TOP_SELLING_TAG,
  mergeHomeSectionTags,
  STOREFRONT_PLACEMENT_DEFINITIONS,
} from '@/lib/home-sections'

interface Category { id: string; name: string; slug: string }
interface Brand    { id: string; name: string; slug: string }

type ProductImageDraft = {
  url: string
  alt: string
  isPrimary: boolean
  position: number
}

type VariantDraft = {
  value: string
  price: string
  stock: number
}

interface ProductFormProps {
  initialData?: any
  isEdit?:      boolean
}

export default function ProductForm({ initialData, isEdit }: ProductFormProps) {
  const router = useRouter()

  const initialVariantNames: string[] = Array.from(
    new Set(
      (initialData?.variants ?? [])
        .map((variant: any) => (typeof variant?.name === 'string' ? variant.name.trim() : ''))
        .filter(Boolean)
    )
  )

  const [categories, setCategories] = useState<Category[]>([])
  const [brands,     setBrands]     = useState<Brand[]>([])
  const [isLoading,  setIsLoading]  = useState(false)
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false)
  const [isTypingAiDescription, setIsTypingAiDescription] = useState(false)
  const [lastAiDescriptionStatus, setLastAiDescriptionStatus] = useState<{
    changed: boolean
    model?: string | null
    pipeline?: string | null
    analysisSummary?: string | null
    analysisConfidence?: 'low' | 'medium' | 'high' | null
    timestamp: number
  } | null>(null)
  const descriptionTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const descriptionTypingTimeoutRef = useRef<number | null>(null)

  const [addingBrand,   setAddingBrand]   = useState(false)
  const [newBrandName,  setNewBrandName]  = useState('')
  const [newBrandLogo,  setNewBrandLogo]  = useState('')
  const [creatingBrand, setCreatingBrand] = useState(false)

  const [addingCategory,   setAddingCategory]   = useState(false)
  const [newCategoryName,  setNewCategoryName]  = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)

  const [form, setForm] = useState({
    name:         initialData?.name         ?? '',
    description:  initialData?.description  ?? '',
    price:        initialData?.price        ?? '',
    comparePrice: initialData?.comparePrice ?? '',
    sku:          initialData?.sku          ?? '',
    stock:        initialData?.stock        ?? 0,
    categoryId:   initialData?.categoryId   ?? '',
    brandId:      initialData?.brandId      ?? '',
    isFeatured:   initialData?.isFeatured   ?? false,
    isActive:     initialData?.isActive     ?? true,
    videoUrl:     initialData?.videoUrl     ?? '',
    model3dUrl:   initialData?.model3dUrl   ?? '',
    minVipLevel:  initialData?.minVipLevel  ?? 'NONE',
  })
  const [showInHomeSelection, setShowInHomeSelection] = useState(
    hasHomeSectionTag(initialData?.tags, HOME_SELECTION_TAG)
  )
  const [showInHomeSpotlight, setShowInHomeSpotlight] = useState(
    hasHomeSectionTag(initialData?.tags, HOME_SPOTLIGHT_TAG)
  )
  const [showInHomeFeatured, setShowInHomeFeatured] = useState(
    hasHomeSectionTag(initialData?.tags, HOME_FEATURED_TAG)
  )
  const [showInHomePromo, setShowInHomePromo] = useState(
    hasHomeSectionTag(initialData?.tags, HOME_PROMO_TAG)
  )
  const [showInHomeTopSelling, setShowInHomeTopSelling] = useState(
    hasHomeSectionTag(initialData?.tags, HOME_TOP_SELLING_TAG)
  )

  const [uploadingMedia, setUploadingMedia] = useState<'image' | 'video' | '3d' | null>(null)

  const [images,   setImages]   = useState<ProductImageDraft[]>(
    (initialData?.images ?? []).map((image: any, index: number) => ({
      url: typeof image?.url === 'string' ? image.url : '',
      alt: typeof image?.alt === 'string' ? image.alt : initialData?.name ?? '',
      isPrimary: Boolean(image?.isPrimary),
      position: typeof image?.position === 'number' ? image.position : index,
    }))
  )
  const [specs,    setSpecs]    = useState<Array<{ label: string; value: string }>>(
    initialData?.specs  ?? [{ label: '', value: '' }]
  )
  const [variantGroupName, setVariantGroupName] = useState<string>(initialVariantNames[0] ?? '')
  const [variants, setVariants] = useState<VariantDraft[]>(
    (initialData?.variants ?? []).map((variant: any) => ({
      value: typeof variant?.value === 'string' ? variant.value : '',
      price: variant?.price === null || variant?.price === undefined ? '' : String(variant.price),
      stock: Number(variant?.stock ?? 0),
    }))
  )
  const [tags,     setTags]     = useState<string>(
    filterOutHomeSectionTags(initialData?.tags).join(', ')
  )
  const [imageUrl, setImageUrl] = useState('')
  const descriptionPreviewBlocks = parseProductDescriptionBlocks(form.description)
  const selectedCategory = categories.find((category) => category.id === form.categoryId) ?? null
  const selectedBrand = brands.find((brand) => brand.id === form.brandId) ?? null
  const parsedBasePrice = form.price === '' ? null : Number(form.price)
  const parsedComparePrice = form.comparePrice === '' ? null : Number(form.comparePrice)
  const hasPromoPrice = parsedComparePrice !== null && Number.isFinite(parsedComparePrice)
  const hasCoherentComparePrice =
    parsedBasePrice !== null &&
    Number.isFinite(parsedBasePrice) &&
    parsedComparePrice !== null &&
    Number.isFinite(parsedComparePrice) &&
    parsedComparePrice > parsedBasePrice
  const storefrontPlacementStatus = STOREFRONT_PLACEMENT_DEFINITIONS.map((placement) => {
    switch (placement.key) {
      case 'featured':
        return {
          ...placement,
          enabled: form.isActive && showInHomeFeatured,
          summary: form.isActive && showInHomeFeatured
            ? 'Placement manuel actif pour les produits vedettes.'
            : 'Coche "Les produits vedettes" pour alimenter uniquement ce bloc.',
        }
      case 'promo':
        return {
          ...placement,
          enabled: form.isActive && showInHomePromo && hasPromoPrice,
          summary: !form.isActive
            ? 'Le produit doit d’abord etre actif en boutique.'
            : !showInHomePromo
              ? 'Coche "Nos offres du moment" pour autoriser ce produit dans le bloc promo.'
              : hasCoherentComparePrice
                ? 'Placement promo manuel actif avec un vrai prix barre.'
                : hasPromoPrice
                  ? 'Le produit est choisi pour les offres, mais pense a mettre un prix barre superieur au prix principal.'
                  : 'Le placement est coche : ajoute aussi un prix barre pour afficher le produit dans les offres.',
        }
      case 'selection':
        return {
          ...placement,
          enabled: form.isActive && showInHomeSelection,
          summary: form.isActive && showInHomeSelection
            ? 'Placement editorial manuel actif pour la selection maison.'
            : 'Coche "Notre selection maison" pour forcer ce bloc.',
        }
      case 'spotlight':
        return {
          ...placement,
          enabled: form.isActive && showInHomeSpotlight,
          summary: form.isActive && showInHomeSpotlight
            ? 'Placement editorial manuel actif pour le bloc a la une.'
            : 'Coche "A la une" pour mettre ce produit dans ce bloc.',
        }
      case 'topSelling':
        return {
          ...placement,
          enabled: form.isActive && showInHomeTopSelling,
          summary: form.isActive && showInHomeTopSelling
            ? 'Placement manuel actif pour les top ventes.'
            : 'Coche "Nos top ventes" pour afficher ce produit dans ce bloc.',
        }
      case 'latest':
        return {
          ...placement,
          enabled: form.isActive,
          summary: form.isActive
            ? 'Le produit devient eligible aux zones recents / choix du moment.'
            : 'Un produit inactif ne peut pas apparaitre dans les zones recentes.',
        }
      default:
        return {
          ...placement,
          enabled: false,
          summary: placement.rule,
        }
    }
  })

  useEffect(() => {
    const load = async () => {
      try {
        const [catsRes, brandsRes] = await Promise.all([
          fetch('/api/admin/categories'),
          fetch('/api/admin/brands'),
        ])

        const catsData = await catsRes.json().catch(() => null)
        if (catsRes.ok && Array.isArray(catsData)) setCategories(catsData as Category[])

        const brandsData = await brandsRes.json().catch(() => null)
        if (brandsRes.ok && Array.isArray(brandsData)) setBrands(brandsData as Brand[])
      } catch {
        // ignore
      }
    }
    void load()
  }, [])

  useEffect(() => {
    return () => {
      if (descriptionTypingTimeoutRef.current !== null) {
        window.clearTimeout(descriptionTypingTimeoutRef.current)
      }
    }
  }, [])

  const syncImages = (nextImages: ProductImageDraft[]) => {
    const hasPrimary = nextImages.some((image) => image.isPrimary)

    return nextImages.map((image, index) => ({
      ...image,
      alt: image.alt || form.name || `Image produit ${index + 1}`,
      position: index,
      isPrimary: hasPrimary ? image.isPrimary : index === 0,
    }))
  }

  const uploadFileToSupabase = async (file: File, bucketName: string, folder: string) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
    const safeName =
      file.name
        .replace(/\.[^.]+$/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || folder

    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}.${ext}`

    const { data, error } = await supabase.storage.from(bucketName).upload(fileName, file, {
      cacheControl: '3600',
      contentType: file.type || undefined,
      upsert: false,
    })

    if (error) throw error

    const { data: publicData } = supabase.storage.from(bucketName).getPublicUrl(data.path)
    return publicData.publicUrl
  }

  const createBrand = async () => {
    const name = newBrandName.trim()
    if (!name) {
      toast.error('Nom de marque requis')
      return
    }

    setCreatingBrand(true)
    try {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, logo: newBrandLogo.trim() || null }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de créer la marque')

      setBrands((prev) => {
        const next = [...prev, data as Brand]
        next.sort((a, b) => a.name.localeCompare(b.name))
        return next
      })
      setForm((f) => ({ ...f, brandId: (data as Brand).id }))
      setNewBrandName('')
      setNewBrandLogo('')
      setAddingBrand(false)
      toast.success('Marque créée')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur création marque')
    } finally {
      setCreatingBrand(false)
    }
  }

  const createCategory = async () => {
    const name = newCategoryName.trim()
    if (!name) {
      toast.error('Nom de catégorie requis')
      return
    }

    setCreatingCategory(true)
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de créer la catégorie')

      setCategories((prev) => {
        const next = [...prev, data as Category]
        next.sort((a, b) => a.name.localeCompare(b.name))
        return next
      })
      setForm((f) => ({ ...f, categoryId: (data as Category).id }))
      setNewCategoryName('')
      setAddingCategory(false)
      toast.success('Catégorie créée')
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur création catégorie')
    } finally {
      setCreatingCategory(false)
    }
  }

  const addImage = () => {
    if (!imageUrl.trim()) return
    setImages((prev) =>
      syncImages([
        ...prev,
        {
          url: imageUrl.trim(),
          alt: form.name || 'Image produit',
          isPrimary: prev.length === 0,
          position: prev.length,
        },
      ])
    )
    setImageUrl('')
    toast.success('Image ajoutée')
  }

  const setPrimary = (index: number) => {
    setImages((prev) => syncImages(prev.map((img, i) => ({ ...img, isPrimary: i === index }))))
  }

  const removeImage = (index: number) => {
    setImages((prev) => syncImages(prev.filter((_, i) => i !== index)))
  }

  const uploadImagesToSupabase = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    const invalidFile = files.find((file) => !file.type.startsWith('image/'))
    if (invalidFile) {
      toast.error('Seules les images sont acceptées')
      e.target.value = ''
      return
    }

    const oversizedFile = files.find((file) => file.size > 10 * 1024 * 1024)
    if (oversizedFile) {
      toast.error('Chaque image doit faire moins de 10 Mo')
      e.target.value = ''
      return
    }

    const bucketName = process.env.NEXT_PUBLIC_SUPABASE_IMAGES_BUCKET || 'images'

    setUploadingMedia('image')
    try {
      const uploadedUrls = await Promise.all(
        files.map((file) => uploadFileToSupabase(file, bucketName, 'products'))
      )

      setImages((prev) =>
        syncImages([
          ...prev,
          ...uploadedUrls.map((url, index) => ({
            url,
            alt: form.name || files[index]?.name.replace(/\.[^.]+$/g, '') || 'Image produit',
            isPrimary: prev.length === 0 && index === 0,
            position: prev.length + index,
          })),
        ])
      )

      toast.success(
        uploadedUrls.length > 1
          ? `${uploadedUrls.length} images importées`
          : 'Image importée'
      )
    } catch (err: any) {
      toast.error(`Erreur d'upload image: ${err.message}`)
    } finally {
      setUploadingMedia(null)
      e.target.value = ''
    }
  }

  const uploadMediaToSupabase = async (e: React.ChangeEvent<HTMLInputElement>, type: 'video' | '3d') => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Fichier trop lourd (max 50Mo)')
      return
    }

    const bucketName =
      type === 'video'
        ? process.env.NEXT_PUBLIC_SUPABASE_VIDEOS_BUCKET || 'videos'
        : process.env.NEXT_PUBLIC_SUPABASE_MODELS_BUCKET || 'models'
    
    setUploadingMedia(type)
    try {
      const publicUrl = await uploadFileToSupabase(file, bucketName, type === 'video' ? 'videos' : 'models')
      
      setForm(f => ({ ...f, [type === 'video' ? 'videoUrl' : 'model3dUrl']: publicUrl }))
      toast.success(`${type === 'video' ? 'Vidéo' : 'Fichier 3D'} prêt(e)`)
    } catch (err: any) {
      toast.error(`Erreur d'upload: ${err.message}`)
    } finally {
      setUploadingMedia(null)
    }
  }

  const stopDescriptionTyping = () => {
    if (descriptionTypingTimeoutRef.current !== null) {
      window.clearTimeout(descriptionTypingTimeoutRef.current)
      descriptionTypingTimeoutRef.current = null
    }
    setIsTypingAiDescription(false)
  }

  const animateDescriptionInsertion = (nextDescription: string) => {
    stopDescriptionTyping()

    const segments = nextDescription.match(/[^\s]+\s*|\n+/g) ?? [nextDescription]
    const totalSegments = segments.length

    if (totalSegments <= 1) {
      setForm((current) => ({ ...current, description: nextDescription }))
      return
    }

    const chunkSize = Math.max(1, Math.ceil(totalSegments / 42))
    let cursor = 0
    setIsTypingAiDescription(true)
    setForm((current) => ({ ...current, description: '' }))

    const tick = () => {
      cursor = Math.min(totalSegments, cursor + chunkSize)
      const partial = segments.slice(0, cursor).join('')

      setForm((current) => ({ ...current, description: partial }))

      if (cursor >= totalSegments) {
        descriptionTypingTimeoutRef.current = null
        setIsTypingAiDescription(false)
        descriptionTextareaRef.current?.focus()
        descriptionTextareaRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
        return
      }

      descriptionTypingTimeoutRef.current = window.setTimeout(tick, 28)
    }

    tick()
  }

  const generateDescriptionWithAi = async () => {
    const productName = form.name.trim()

    const cleanedTags = tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 12)

    const cleanedSpecs = specs
      .map((spec) => ({
        label: spec.label.trim(),
        value: spec.value.trim(),
      }))
      .filter((spec) => spec.label && spec.value)
      .slice(0, 10)

    const aiImageUrls = syncImages(images)
      .filter((image) => image.url)
      .sort((left, right) => Number(right.isPrimary) - Number(left.isPrimary) || left.position - right.position)
      .map((image) => image.url)
      .slice(0, 2)

    const parsedPrice = form.price === '' ? null : Number(form.price)
    const parsedComparePrice = form.comparePrice === '' ? null : Number(form.comparePrice)

    setIsGeneratingDescription(true)

    try {
      const res = await fetch('/api/admin/ai/product-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: productName || null,
          categoryName: selectedCategory?.name ?? null,
          brandName: selectedBrand?.name ?? null,
          price: Number.isFinite(parsedPrice) ? parsedPrice : null,
          comparePrice: Number.isFinite(parsedComparePrice) ? parsedComparePrice : null,
          currentDescription: form.description.trim() || null,
          tags: cleanedTags,
          imageUrls: aiImageUrls,
          specs: cleanedSpecs,
        }),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.error || 'Impossible de générer la description')
      }

      const generatedDescription =
        typeof data?.description === 'string' ? normalizeProductDescription(data.description) : ''

      if (!generatedDescription) {
        throw new Error("L'IA n'a renvoyé aucun texte exploitable")
      }

      const currentDescription = normalizeProductDescription(form.description)
      const changed = generatedDescription !== currentDescription

      setForm((current) => ({
        ...current,
        description: generatedDescription,
      }))

      setLastAiDescriptionStatus({
        changed,
        model: typeof data?.model === 'string' ? data.model : null,
        pipeline: typeof data?.pipeline === 'string' ? data.pipeline : null,
        analysisSummary:
          typeof data?.analysis?.summary === 'string' && data.analysis.summary.trim()
            ? data.analysis.summary.trim()
            : null,
        analysisConfidence:
          data?.analysis?.confidence === 'low' || data?.analysis?.confidence === 'medium' || data?.analysis?.confidence === 'high'
            ? data.analysis.confidence
            : null,
        timestamp: Date.now(),
      })

      if (changed) {
        animateDescriptionInsertion(generatedDescription)
      } else {
        window.setTimeout(() => {
          descriptionTextareaRef.current?.focus()
          descriptionTextareaRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
        }, 40)
      }

      toast.success(
        changed
          ? form.description.trim()
            ? 'Description améliorée, insertion progressive en cours'
            : 'Description générée, insertion progressive en cours'
          : 'La proposition IA est très proche du texte déjà présent'
      )
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur pendant la génération IA')
    } finally {
      setIsGeneratingDescription(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.price || !form.categoryId || !normalizeProductDescription(form.description)) {
      toast.error('Nom, description, prix et catégorie sont requis')
      return
    }

    setIsLoading(true)
    try {
      const normalizedDescription = normalizeProductDescription(form.description)
      const normalizedVariantGroupName = variantGroupName.trim() || 'Variante'

      const payload = {
        ...form,
        name:         form.name.trim(),
        description:  normalizedDescription,
        price:        Number(form.price),
        comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
        stock:        Number(form.stock),
        images:       syncImages(images),
        specs:        specs.filter(s => s.label && s.value),
        variants:     normalizeProductVariants(
          variants.map((variant) => ({
            name: normalizedVariantGroupName,
            value: variant.value,
            price: variant.price,
            stock: variant.stock,
          })),
          normalizedVariantGroupName
        ),
        tags: mergeHomeSectionTags(
          tags.split(',').map(t => t.trim()).filter(Boolean),
          {
            featured: showInHomeFeatured,
            promo: showInHomePromo,
            selection: showInHomeSelection,
            spotlight: showInHomeSpotlight,
            topSelling: showInHomeTopSelling,
          }
        ),
      }

      const url    = isEdit ? `/api/products/${initialData.slug}` : '/api/products'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erreur')
      }

      await res.json()
      toast.success(isEdit ? 'Produit mis à jour' : 'Produit créé')
      router.push('/admin/products')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const field = (label: string, children: React.ReactNode) => (
    <div>
      <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">{label}</label>
      {children}
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/products" className="text-xs text-silver-500 hover:text-gold-400 transition-colors tracking-widest uppercase flex items-center gap-1">
            <ArrowLeft size={12} /> Produits
          </Link>
          <h1 className="text-2xl font-display text-white mt-2">
            {isEdit ? 'Modifier le produit' : 'Nouveau produit'}
          </h1>
        </div>
        <button type="submit" disabled={isLoading} className={cn('btn-gold', isLoading && 'inline-flex items-center gap-2')}>
          {isLoading ? <Loading01MotionIcon active className="h-[14px] w-[14px] text-dark-700" size={14} /> : null}
          {isLoading ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer le produit'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-5">

          <div className="bg-dark-500 border border-dark-200 p-6 space-y-4">
            <h2 className="text-sm font-display text-white">Informations générales</h2>
            {field('Nom du produit *', (
              <input
                className="input-luxury"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Seiko Presage Automatique"
                required
              />
            ))}
            {field('Description *', (
              <div className="space-y-3">
                <div className="flex flex-col gap-2 rounded-[18px] border border-dark-200 bg-dark-600/30 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-500">Assistant rédactionnel</p>
                    <p className="text-[11px] leading-5 text-silver-400">
                      L’IA s’appuie sur le nom, la catégorie, la marque, le prix, les tags et les caractéristiques déjà saisis.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void generateDescriptionWithAi()}
                    disabled={isGeneratingDescription || isLoading}
                    className="btn-outline-gold !px-4 !py-2 text-[10px] uppercase tracking-[0.18em] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-2">
                      {isGeneratingDescription ? <Loading01MotionIcon active className="h-[14px] w-[14px]" size={14} /> : <Sparkles size={14} />}
                      {form.description.trim() ? 'Améliorer avec IA' : 'Générer avec IA'}
                    </span>
                  </button>
                </div>
                {lastAiDescriptionStatus ? (
                  <div className="rounded-[16px] border border-dark-200 bg-dark-600/20 px-4 py-3 text-[11px] leading-5 text-silver-300">
                    <p className="font-semibold text-gold-500">
                      {lastAiDescriptionStatus.changed
                        ? 'La dernière génération IA a bien été injectée dans la description.'
                        : 'La dernière génération IA a renvoyé un texte très proche du contenu actuel.'}
                    </p>
                    <p className="mt-1 text-silver-400">
                      {lastAiDescriptionStatus.model ? `Modèle: ${lastAiDescriptionStatus.model}. ` : ''}
                      {lastAiDescriptionStatus.pipeline ? `Pipeline: ${lastAiDescriptionStatus.pipeline}. ` : ''}
                      {isTypingAiDescription
                        ? 'Insertion progressive en cours dans le champ de description.'
                        : 'Vérifiez le champ juste dessous et l’aperçu du rendu.'}
                    </p>
                    {lastAiDescriptionStatus.analysisSummary ? (
                      <p className="mt-2 text-silver-400">
                        Analyse visuelle
                        {lastAiDescriptionStatus.analysisConfidence
                          ? ` (${lastAiDescriptionStatus.analysisConfidence})`
                          : ''}
                        : {lastAiDescriptionStatus.analysisSummary}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <textarea
                  ref={descriptionTextareaRef}
                  className="input-luxury min-h-[180px] resize-y leading-7"
                  value={form.description}
                  onChange={e => {
                    stopDescriptionTyping()
                    setForm(f => ({ ...f, description: e.target.value }))
                  }}
                  placeholder={`Décrivez le produit de façon lisible.

Exemple:
- Boîtier acier inoxydable
- Bracelet cuir noir
- Étanche 50 m

Ajoutez une ligne vide pour séparer les paragraphes.`}
                />
                <p className="text-[11px] leading-5 text-silver-400">
                  Le rendu reconnait aussi `*gras*` ou `**gras**`, `_italique_`, `~~barre~~`, les titres avec `#`, les citations avec `&gt;` et les listes avec `-` ou `1.`.
                </p>
                <p className="hidden text-[11px] leading-5 text-silver-400">
                  Les retours à la ligne et les listes avec `-`, `*` ou `1.` seront conservés proprement à l’affichage.
                </p>
                <div className="rounded-[18px] border border-dark-200 bg-dark-600/30 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-500">Aperçu du rendu</p>
                  <ProductDescriptionRichText
                    blocks={descriptionPreviewBlocks}
                    variant="admin"
                    className="mt-3"
                    emptyState={<p className="mt-3 italic text-silver-500">L'apercu apparaitra ici des que vous commencez a ecrire.</p>}
                  />
                  <div className="hidden">
                    {descriptionPreviewBlocks.length > 0 ? (
                      descriptionPreviewBlocks.map((block, index) =>
                        block.type === 'list' ? (
                          <ul key={`desc-list-${index}`} className="list-disc space-y-2 pl-5 marker:text-gold-500">
                            {block.items.map((item, itemIndex) => (
                              <li key={`desc-list-item-${index}-${itemIndex}`}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p key={`desc-paragraph-${index}`}>{block.text}</p>
                        )
                      )
                    ) : (
                      <p className="italic text-silver-500">L’aperçu apparaîtra ici dès que vous commencez à écrire.</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              {field('Prix (FCFA) *', (
                <input
                  type="number" className="input-luxury" value={form.price} min="0"
                  onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                  placeholder="185000" required
                />
              ))}
              {field('Prix barré (FCFA)', (
                <input
                  type="number" className="input-luxury" value={form.comparePrice} min="0"
                  onChange={e => setForm(f => ({ ...f, comparePrice: e.target.value }))}
                  placeholder="220000"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {field('SKU', (
                <input
                  className="input-luxury font-mono" value={form.sku}
                  onChange={e => setForm(f => ({ ...f, sku: e.target.value }))}
                  placeholder="SPB-001"
                />
              ))}
              {field('Stock', (
                <input
                  type="number" className="input-luxury" value={form.stock} min="0"
                  onChange={e => setForm(f => ({ ...f, stock: Number(e.target.value) }))}
                />
              ))}
            </div>
          </div>

          {/* Images */}
          <div className="bg-dark-500 border border-dark-200 p-6 space-y-4">
            <h2 className="text-sm font-display text-white">Photos produit</h2>
            <div className="rounded-[18px] border border-dark-200 bg-dark-600/30 p-4 space-y-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <label className="btn-outline-gold cursor-pointer px-4 py-3 text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2">
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    multiple
                    onChange={uploadImagesToSupabase}
                    disabled={uploadingMedia !== null}
                  />
                  {uploadingMedia === 'image' ? <Loading01MotionIcon active className="h-[14px] w-[14px]" size={14} /> : <Upload size={14} />}
                  Importer depuis l’appareil
                </label>

                <div className="flex flex-1 gap-2">
                  <input
                    className="input-luxury flex-1"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="https://... URL de l'image"
                  />
                  <button type="button" onClick={addImage} className="btn-outline-gold px-4 flex items-center gap-2">
                    <Link2 size={14} />
                    Ajouter l’URL
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-5 text-silver-400">
                Importez une ou plusieurs images depuis votre appareil, ou collez une URL. La première image devient automatiquement la photo principale.
              </p>
            </div>
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {images.map((img, i) => (
                  <div key={`${img.url}-${i}`} className="relative group overflow-hidden rounded-[18px] border border-dark-200 bg-dark-600/50">
                    <div className="relative aspect-square overflow-hidden">
                      <Image
                        src={img.url}
                        alt={img.alt || form.name || `Image ${i + 1}`}
                        fill
                        className="object-contain"
                        sizes="(max-width: 768px) 50vw, 25vw"
                      />
                    </div>
                    <div className="border-t border-dark-200 px-3 py-2">
                      <p className="truncate text-[11px] text-silver-300">{img.alt || `Image ${i + 1}`}</p>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-silver-500">
                        {img.isPrimary ? 'Image principale' : `Image ${i + 1}`}
                      </p>
                    </div>
                    <div className="absolute inset-0 bg-dark-700/72 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                      <button
                        type="button" onClick={() => setPrimary(i)}
                        className={`rounded-full border px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase ${img.isPrimary ? 'border-gold-500 text-gold-400' : 'border-silver-500 text-silver-200 hover:border-gold-500 hover:text-gold-400'}`}
                      >
                        {img.isPrimary ? '★ Principale' : 'Définir en principale'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-red-300 hover:border-red-400 hover:text-red-200"
                      >
                        <Trash2MotionIcon className="h-[12px] w-[12px]" size={12} />
                        Supprimer
                      </button>
                    </div>
                    {img.isPrimary && (
                      <span className="absolute left-2 top-2 rounded-full bg-gold-500 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-dark-700">
                        Principale
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Specs */}
          <div className="bg-dark-500 border border-dark-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display text-white">Caractéristiques</h2>
              <button
                type="button"
                onClick={() => setSpecs(s => [...s, { label: '', value: '' }])}
                className="text-xs text-gold-500 hover:text-gold-300 flex items-center gap-1"
              >
                <Plus size={12} /> Ajouter
              </button>
            </div>
            {specs.map((spec, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input
                  className="input-luxury flex-1" value={spec.label}
                  onChange={e => setSpecs(s => s.map((ss, j) => j === i ? { ...ss, label: e.target.value } : ss))}
                  placeholder="Mouvement"
                />
                <input
                  className="input-luxury flex-1" value={spec.value}
                  onChange={e => setSpecs(s => s.map((ss, j) => j === i ? { ...ss, value: e.target.value } : ss))}
                  placeholder="Automatique Swiss"
                />
                <button
                  type="button"
                  onClick={() => setSpecs(s => s.filter((_, j) => j !== i))}
                  className="text-silver-600 hover:text-red-400 transition-colors"
                >
                  <Trash2MotionIcon className="h-[14px] w-[14px]" size={14} />
                </button>
              </div>
            ))}
          </div>

          {/* Variants */}
          <div className="bg-dark-500 border border-dark-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display text-white">Variantes (Déclinaisons)</h2>
              <button
                type="button"
                onClick={() => setVariants(v => [...v, { value: '', price: '', stock: 0 }])}
                className="text-xs text-gold-500 hover:text-gold-300 flex items-center gap-1"
              >
                <Plus size={12} /> Ajouter
              </button>
            </div>
            <div className="grid gap-4 rounded-[18px] border border-dark-200 bg-dark-600/30 p-4 md:grid-cols-[minmax(0,1fr),220px]">
              <div>
                <label className="mb-2 block text-[10px] uppercase tracking-[0.2em] text-silver-400">Type de variante</label>
                <input
                  className="input-luxury"
                  value={variantGroupName}
                  onChange={(e) => setVariantGroupName(e.target.value)}
                  placeholder="Couleur, Taille, Finition..."
                />
              </div>
              <div className="rounded-[14px] border border-dark-200 bg-dark-500/60 px-3 py-3 text-[11px] leading-5 text-silver-300">
                Pour une montre, vous pouvez saisir par exemple `Couleur`, puis créer les options `Noir`, `Rouge`, etc.
              </div>
            </div>
            {variants.length === 0 ? (
              <p className="text-xs text-silver-500 italic">Aucune variante. Le produit sera vendu en modèle unique.</p>
            ) : (
              <div className="space-y-3">
                {variants.map((v, i) => (
                  <div key={i} className="grid gap-2 rounded-[18px] border border-dark-200 bg-dark-600/20 p-3 md:grid-cols-[minmax(0,1.4fr),120px,120px,40px] md:items-center">
                    <input
                      className="input-luxury text-xs"
                      value={v.value}
                      onChange={e => setVariants(arr => arr.map((vv, j) => j === i ? { ...vv, value: e.target.value } : vv))}
                      placeholder="Nom de la variante (ex: Noir)"
                    />
                    <input
                      type="number"
                      className="input-luxury text-xs"
                      value={v.stock ?? 0}
                      onChange={e => setVariants(arr => arr.map((vv, j) => j === i ? { ...vv, stock: Number(e.target.value) } : vv))}
                      placeholder="Quantité"
                      min="0"
                    />
                    <input
                      type="number"
                      className="input-luxury text-xs"
                      value={v.price ?? ''}
                      onChange={e => setVariants(arr => arr.map((vv, j) => j === i ? { ...vv, price: e.target.value } : vv))}
                      placeholder="Prix spécifique"
                      min="0"
                    />
                    <button type="button" onClick={() => setVariants(arr => arr.filter((_, j) => j !== i))} className="text-silver-600 hover:text-red-400 transition-colors justify-self-end">
                      <Trash2MotionIcon className="h-[14px] w-[14px]" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {initialVariantNames.length > 1 ? (
              <p className="text-[10px] leading-5 text-orange-300">
                Ce produit contenait plusieurs groupes de variantes. À la prochaine sauvegarde, il sera harmonisé autour d’un seul type commun.
              </p>
            ) : null}
            <p className="text-[10px] leading-5 text-silver-400">
              Si un prix spécifique est renseigné pour une variante, il remplace le prix du produit pour cette option. Sinon, le prix de base du produit est conservé.
            </p>
          </div>


          {/* Tags */}
          <div className="bg-dark-500 border border-dark-200 p-6">
            <h2 className="text-sm font-display text-white mb-4">Tags</h2>
            <input
              className="input-luxury"
              value={tags}
              onChange={e => setTags(e.target.value)}
              placeholder="automatique, luxe, acier, classique (séparés par des virgules)"
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="bg-dark-500 border border-dark-200 p-5 space-y-4">
            <h2 className="text-sm font-display text-white">Organisation</h2>
            {field('Catégorie *', (
              <div className="space-y-2">
                <select
                  className="input-luxury"
                  value={form.categoryId}
                  onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                  required
                >
                  <option value="">Choisir...</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>

                {!addingCategory ? (
                  <button
                    type="button"
                    onClick={() => setAddingCategory(true)}
                    className="text-xs text-gold-500 hover:text-gold-300 flex items-center gap-1"
                  >
                    <Plus size={12} /> Nouvelle catégorie
                  </button>
                ) : (
                  <div className="border border-dark-200 bg-dark-600/30 p-3 space-y-2">
                    <input
                      className="input-luxury"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nom de la catégorie"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void createCategory()
                        }
                      }}
                      disabled={creatingCategory}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        className="btn-outline-gold !px-4 !py-2 !text-[10px]"
                        onClick={() => {
                          setAddingCategory(false)
                          setNewCategoryName('')
                        }}
                        disabled={creatingCategory}
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        className="btn-gold !px-4 !py-2 !text-[10px]"
                        onClick={() => void createCategory()}
                        disabled={creatingCategory}
                      >
                        {creatingCategory ? 'Création…' : 'Créer'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {field('Marque', (
              <div className="space-y-2">
                <select
                  className="input-luxury"
                  value={form.brandId}
                  onChange={e => setForm(f => ({ ...f, brandId: e.target.value }))}
                >
                  <option value="">Sans marque</option>
                  {brands.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>

                {!addingBrand ? (
                  <button
                    type="button"
                    onClick={() => setAddingBrand(true)}
                    className="text-xs text-gold-500 hover:text-gold-300 flex items-center gap-1"
                  >
                    <Plus size={12} /> Nouvelle marque
                  </button>
                ) : (
                  <div className="border border-dark-200 bg-dark-600/30 p-3 space-y-2">
                    <input
                      className="input-luxury"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      placeholder="Nom de la marque"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void createBrand()
                        }
                      }}
                      disabled={creatingBrand}
                    />
                    <input
                      className="input-luxury"
                      value={newBrandLogo}
                      onChange={(e) => setNewBrandLogo(e.target.value)}
                      placeholder="Logo (URL, optionnel)"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void createBrand()
                        }
                      }}
                      disabled={creatingBrand}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        className="btn-outline-gold !px-4 !py-2 !text-[10px]"
                        onClick={() => {
                          setAddingBrand(false)
                          setNewBrandName('')
                          setNewBrandLogo('')
                        }}
                        disabled={creatingBrand}
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        className="btn-gold !px-4 !py-2 !text-[10px]"
                        onClick={() => void createBrand()}
                        disabled={creatingBrand}
                      >
                        {creatingBrand ? 'Création…' : 'Créer'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-dark-500 border border-dark-200 p-5 space-y-4">
            <h2 className="text-sm font-display text-white mb-2">Accès & Médias Premium</h2>
            
            {field('Niveau VIP Exigé', (
              <select className="input-luxury" value={form.minVipLevel} onChange={e => setForm(f => ({ ...f, minVipLevel: e.target.value }))}>
                <option value="NONE">Public (Pas de restriction)</option>
                <option value="SILVER">Club Silver</option>
                <option value="GOLD">Club Gold</option>
                <option value="PLATINUM">Club Platinum</option>
              </select>
            ))}

            <div className="space-y-3 pt-3 border-t border-dark-200">
              {field('Vidéo du produit (MP4)', (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input className="input-luxury flex-1 text-xs" value={form.videoUrl} onChange={e => setForm(f => ({...f, videoUrl: e.target.value}))} placeholder="URL ou Upload..." />
                    <label className="btn-outline-gold px-3 cursor-pointer flex items-center justify-center">
                      <input type="file" className="hidden" accept="video/mp4,video/webm" onChange={e => uploadMediaToSupabase(e, 'video')} disabled={!!uploadingMedia} />
                      {uploadingMedia === 'video' ? <Loading01MotionIcon active className="h-[14px] w-[14px]" size={14} /> : <Film size={14} />}
                    </label>
                  </div>
                  {form.videoUrl && <p className="text-[10px] text-silver-400 break-all">{form.videoUrl}</p>}
                </div>
              ))}

              {field('Modèle 3D (.glb, .gltf)', (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input className="input-luxury flex-1 text-xs" value={form.model3dUrl} onChange={e => setForm(f => ({...f, model3dUrl: e.target.value}))} placeholder="URL ou Upload..." />
                    <label className="btn-outline-gold px-3 cursor-pointer flex items-center justify-center">
                      <input type="file" className="hidden" accept=".glb,.gltf" onChange={e => uploadMediaToSupabase(e, '3d')} disabled={!!uploadingMedia} />
                      {uploadingMedia === '3d' ? <Loading01MotionIcon active className="h-[14px] w-[14px]" size={14} /> : <Box size={14} />}
                    </label>
                  </div>
                  {form.model3dUrl && <p className="text-[10px] text-silver-400 break-all">{form.model3dUrl}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-dark-500 border border-dark-200 p-5 space-y-3">
            <h2 className="text-sm font-display text-white mb-2">Visibilité</h2>
            <p className="hidden text-[11px] leading-5 text-silver-500">
              “Produits vedettes” dépend de “Mis en avant”, “Offres du moment” dépend du prix barré, “Top ventes” se calcule sur les commandes, et les deux placements ci-dessous sont éditoriaux.
            </p>
            <div className="rounded-[18px] border border-dark-200 bg-dark-600/30 p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-gold-500">Plan de diffusion homepage</p>
              <p className="mt-2 text-[11px] leading-5 text-silver-400">
                Chaque carte te dit si ce produit est deja eligible pour un bloc de la page d&apos;accueil, ou ce qu&apos;il
                manque pour y entrer.
              </p>
              <div className="mt-3 grid gap-2">
                {storefrontPlacementStatus.map((placement) => (
                  <div
                    key={placement.key}
                    className={cn(
                      'rounded-[16px] border px-3 py-3',
                      placement.enabled
                        ? 'border-[#0f8f85]/35 bg-[#0f8f85]/10'
                        : 'border-dark-200 bg-dark-500/60'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-silver-500">
                          {placement.mode === 'manual' ? 'Manuel' : 'Automatique'}
                        </p>
                        <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-silver-200">
                          {placement.adminLabel}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em]',
                          placement.enabled
                            ? 'bg-[#0f8f85] text-white'
                            : 'bg-dark-500 text-silver-400'
                        )}
                      >
                        {placement.enabled ? 'Eligible' : 'En attente'}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-silver-400">{placement.summary}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-1">
              <p className="text-[10px] uppercase tracking-[0.2em] text-gold-500">Reglages directs</p>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${form.isActive ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${form.isActive ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input type="checkbox" className="sr-only" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Visible en boutique</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Condition de base pour tous les blocs homepage.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${form.isFeatured ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${form.isFeatured ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input type="checkbox" className="sr-only" checked={form.isFeatured} onChange={e => setForm(f => ({ ...f, isFeatured: e.target.checked }))} />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Mis en avant catalogue</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Priorise le produit dans les tris et filtres du catalogue.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${showInHomeFeatured ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${showInHomeFeatured ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input
                type="checkbox"
                className="sr-only"
                checked={showInHomeFeatured}
                onChange={e => setShowInHomeFeatured(e.target.checked)}
              />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Les produits vedettes</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Ajoute ce produit uniquement au bloc homepage “Les produits vedettes”.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${showInHomePromo ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${showInHomePromo ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input
                type="checkbox"
                className="sr-only"
                checked={showInHomePromo}
                onChange={e => setShowInHomePromo(e.target.checked)}
              />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Nos offres du moment</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Ajoute ce produit au bloc offres quand un prix barré est renseigné.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${showInHomeTopSelling ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${showInHomeTopSelling ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input
                type="checkbox"
                className="sr-only"
                checked={showInHomeTopSelling}
                onChange={e => setShowInHomeTopSelling(e.target.checked)}
              />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Nos top ventes</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Ajoute ce produit uniquement au bloc homepage “Nos top ventes”.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${showInHomeSelection ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${showInHomeSelection ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input
                type="checkbox"
                className="sr-only"
                checked={showInHomeSelection}
                onChange={e => setShowInHomeSelection(e.target.checked)}
              />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">Sélection maison</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Ajoute ce produit à la section éditoriale “Notre sélection maison”.</p>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-9 h-5 rounded-full transition-colors ${showInHomeSpotlight ? 'bg-gold-500' : 'bg-dark-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform ${showInHomeSpotlight ? 'translate-x-4 ml-0.5' : 'ml-0.5'}`} />
              </div>
              <input
                type="checkbox"
                className="sr-only"
                checked={showInHomeSpotlight}
                onChange={e => setShowInHomeSpotlight(e.target.checked)}
              />
              <div>
                <p className="text-xs text-silver-300 uppercase tracking-widest">À la une</p>
                <p className="mt-1 text-[11px] leading-5 text-silver-500">Met le produit dans la section “À la une” sur la page d’accueil.</p>
              </div>
            </label>
          </div>
        </div>
      </div>
    </form>
  )
}
