'use client'

import { create } from 'zustand'
import { useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { getPreferredProductImageUrl } from '@/lib/utils'

type WishlistProduct = {
  id: string
  name: string
  description?: string | null
  slug: string
  price: number
  comparePrice?: number | null
  image?: string | null
  images?: string[] | null
  brand?: string | null
  category: string
  stock: number
  featured?: boolean
  gender?: string
}

type WishlistApiItem = {
  product: {
    id: string
    name: string
    description?: string | null
    slug: string
    price: number
    comparePrice?: number | null
    stock: number
    isFeatured?: boolean
    gender?: string
    brand?: { name: string } | null
    category: { name: string }
    images?: Array<{ url: string; isPrimary?: boolean; position?: number }>
  }
}

type WishlistState = {
  items: WishlistProduct[]
  mode: 'guest' | 'user'
  isLoading: boolean
  hasLoaded: boolean
  load: (isAuthenticated: boolean) => Promise<void>
  toggle: (product: WishlistProduct, isAuthenticated: boolean) => Promise<boolean>
}

const WISHLIST_STORAGE_KEY = 'lc_guest_wishlist_v1'

function readGuestWishlist(): WishlistProduct[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeGuestWishlist(items: WishlistProduct[]) {
  if (typeof window === 'undefined') return
  if (items.length === 0) {
    window.localStorage.removeItem(WISHLIST_STORAGE_KEY)
    return
  }
  window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items))
}

function mapApiItems(items: WishlistApiItem[]): WishlistProduct[] {
  return items.map(({ product }) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    slug: product.slug,
    price: product.price,
    comparePrice: product.comparePrice,
    image: getPreferredProductImageUrl(product.images ?? []) ?? null,
    images: (product.images ?? []).map((item) => item.url),
    brand: product.brand?.name ?? null,
    category: product.category.name,
    stock: product.stock,
    featured: product.isFeatured,
    gender: product.gender,
  }))
}

async function fetchServerWishlist() {
  const res = await fetch('/api/wishlist', { method: 'GET' })
  if (res.status === 401) {
    return { items: [] as WishlistProduct[], isAuthenticated: false }
  }

  const data = await res.json().catch(() => null)
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Impossible de charger les favoris')
  }

  return {
    items: mapApiItems((data.items ?? []) as WishlistApiItem[]),
    isAuthenticated: true,
  }
}

const useWishlistStore = create<WishlistState>((set) => ({
  items: [],
  mode: 'guest',
  isLoading: false,
  hasLoaded: false,

  load: async (isAuthenticated) => {
    set({ isLoading: true })

    try {
      if (!isAuthenticated) {
        set({
          items: readGuestWishlist(),
          mode: 'guest',
          hasLoaded: true,
        })
        return
      }

      let { items } = await fetchServerWishlist()
      const guestItems = readGuestWishlist()

      if (guestItems.length > 0) {
        const serverIds = new Set(items.map((item) => item.id))
        const missingGuestItems = guestItems.filter((item) => !serverIds.has(item.id))
        let mergedSuccessfully = true

        for (const item of missingGuestItems) {
          const mergeResponse = await fetch('/api/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: item.id }),
          }).catch(() => null)

          if (!mergeResponse?.ok) {
            mergedSuccessfully = false
          }
        }

        if (mergedSuccessfully) {
          writeGuestWishlist([])
          ;({ items } = await fetchServerWishlist())
        }
      }

      set({
        items,
        mode: 'user',
        hasLoaded: true,
      })
    } catch {
      set({
        items: isAuthenticated ? [] : readGuestWishlist(),
        mode: isAuthenticated ? 'user' : 'guest',
        hasLoaded: true,
      })
    } finally {
      set({ isLoading: false })
    }
  },

  toggle: async (product, isAuthenticated) => {
    if (!isAuthenticated) {
      const currentItems = readGuestWishlist()
      const exists = currentItems.some((item) => item.id === product.id)
      const nextItems = exists
        ? currentItems.filter((item) => item.id !== product.id)
        : [product, ...currentItems]

      writeGuestWishlist(nextItems)
      set({
        items: nextItems,
        mode: 'guest',
        hasLoaded: true,
      })
      return !exists
    }

    const res = await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id }),
    })

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      throw new Error(data?.error || 'Erreur favoris')
    }

    const added = Boolean(data?.added)

    set((state) => ({
      items: added
        ? [product, ...state.items.filter((item) => item.id !== product.id)]
        : state.items.filter((item) => item.id !== product.id),
      mode: 'user',
      hasLoaded: true,
    }))

    return added
  },
}))

export function useWishlist() {
  const { data: session, status } = useSession()
  const isAuthenticated = Boolean(session?.user?.id)
  const items = useWishlistStore((state) => state.items)
  const mode = useWishlistStore((state) => state.mode)
  const isLoading = useWishlistStore((state) => state.isLoading)
  const hasLoaded = useWishlistStore((state) => state.hasLoaded)
  const loadStore = useWishlistStore((state) => state.load)
  const toggleStore = useWishlistStore((state) => state.toggle)

  useEffect(() => {
    if (status === 'loading') return
    if (hasLoaded && mode === (isAuthenticated ? 'user' : 'guest')) return
    void loadStore(isAuthenticated)
  }, [hasLoaded, isAuthenticated, loadStore, mode, status])

  const toggleProduct = useCallback(
    (product: WishlistProduct) => toggleStore(product, isAuthenticated),
    [isAuthenticated, toggleStore]
  )

  const itemIds = new Set(items.map((item) => item.id))

  return {
    items,
    itemIds,
    itemCount: items.length,
    mode,
    isLoading,
    hasLoaded,
    isAuthenticated,
    load: () => loadStore(isAuthenticated),
    toggleProduct,
  }
}

export type { WishlistProduct }
