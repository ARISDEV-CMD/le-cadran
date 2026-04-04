import { create } from 'zustand'
import type { CartItem, CartSummary } from '@/types'

type OptimisticCartProduct = {
  id: string
  name: string
  slug: string
  price: number
  stock: number
  brand?: { name: string; slug: string } | null
  images?: Array<{ url: string; isPrimary?: boolean; position?: number }>
}

type OptimisticCartVariant = {
  id: string
  name: string
  value: string
  price?: number | null
  stock: number
}

type AddItemOptimisticData = {
  product: OptimisticCartProduct
  variant?: OptimisticCartVariant | null
}

type CartState = CartSummary & {
  isOpen: boolean
  isLoading: boolean
  hasLoaded: boolean
  mode: 'guest' | 'user'
  load: () => Promise<void>
  addItem: (
    productId: string,
    variantId?: string | null,
    quantity?: number,
    optimistic?: AddItemOptimisticData
  ) => Promise<void>
  addItems: (
    itemsToAdd: Array<{
      productId: string
      variantId?: string | null
      quantity: number
      optimistic?: AddItemOptimisticData
    }>
  ) => Promise<void>
  updateItem: (itemId: string, quantity: number) => Promise<void>
  removeItem: (itemId: string) => Promise<void>
  clearCart: () => Promise<void>
  toggleCart: () => void
  openCart: () => void
  closeCart: () => void
}

const GUEST_CART_STORAGE_KEY = 'lc_guest_cart_v1'

const pendingUpdateVersions = new Map<string, number>()

async function safeJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T
  } catch {
    return null
  }
}

function recalc(items: CartItem[]) {
  const subtotal = items.reduce((sum, item) => {
    const price = item.variant?.price ?? item.product.price
    return sum + price * item.quantity
  }, 0)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  return { subtotal, itemCount }
}

function readGuestCart(): CartItem[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeGuestCart(items: CartItem[]) {
  if (typeof window === 'undefined') return

  if (items.length === 0) {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY)
    return
  }

  window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items))
}

async function getServerCart() {
  const res = await fetch('/api/cart', { method: 'GET' })
  const data = await safeJson<CartSummary & { isAuthenticated?: boolean }>(res)
  return { res, data }
}

export const useCart = create<CartState>((set, get) => ({
  items: [],
  subtotal: 0,
  itemCount: 0,
  isOpen: false,
  isLoading: false,
  hasLoaded: false,
  mode: 'guest',

  load: async () => {
    set({ isLoading: true })
    try {
      let { res, data } = await getServerCart()

      if (!res.ok || !data) {
        const guestItems = readGuestCart()
        const summary = recalc(guestItems)
        set({
          items: guestItems,
          subtotal: summary.subtotal,
          itemCount: summary.itemCount,
          mode: 'guest',
        })
        return
      }

      if (data.isAuthenticated === false) {
        const guestItems = readGuestCart()
        const summary = recalc(guestItems)
        set({
          items: guestItems,
          subtotal: summary.subtotal,
          itemCount: summary.itemCount,
          mode: 'guest',
        })
        return
      }

      const guestItems = readGuestCart()
      if (guestItems.length > 0) {
        let mergedSuccessfully = true

        for (const item of guestItems) {
          const mergeResponse = await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              productId: item.productId,
              variantId: item.variantId ?? null,
              quantity: item.quantity,
            }),
          }).catch(() => null)

          if (!mergeResponse?.ok) {
            mergedSuccessfully = false
          }
        }

        if (mergedSuccessfully) {
          writeGuestCart([])
          ;({ res, data } = await getServerCart())
        }
      }

      if (!res.ok || !data) {
        set({ items: [], subtotal: 0, itemCount: 0, mode: 'user' })
        return
      }

      set({
        items: data.items ?? [],
        subtotal: data.subtotal ?? 0,
        itemCount: data.itemCount ?? 0,
        mode: 'user',
      })
    } finally {
      set({ isLoading: false, hasLoaded: true })
    }
  },

  addItem: async (productId, variantId, quantity = 1, optimistic) => {
    if (!get().hasLoaded) {
      await get().load()
    }

    const prev = get()
    const normalizedVariantId = typeof variantId === 'string' && variantId.length > 0 ? variantId : null

    const existing = prev.items.find(
      (i) => i.productId === productId && (i.variantId ?? null) === normalizedVariantId
    )
    const maxStock =
      existing?.variant?.stock ??
      existing?.product.stock ??
      optimistic?.variant?.stock ??
      optimistic?.product.stock
    const currentQty = existing?.quantity ?? 0
    if (typeof maxStock === 'number' && currentQty + quantity > maxStock) {
      throw new Error('Stock insuffisant')
    }

    if (prev.mode === 'guest') {
      const nextItems =
        existing
          ? prev.items.map((item) =>
              item.productId === productId && (item.variantId ?? null) === normalizedVariantId
                ? { ...item, quantity: item.quantity + quantity }
                : item
            )
          : optimistic?.product
            ? [
                ...prev.items,
                {
                  id: `guest:${productId}:${normalizedVariantId ?? 'base'}`,
                  userId: 'guest',
                  productId,
                  variantId: normalizedVariantId,
                  quantity,
                  product: {
                    id: optimistic.product.id,
                    name: optimistic.product.name,
                    slug: optimistic.product.slug,
                    price: optimistic.product.price,
                    stock: optimistic.product.stock,
                    brand: optimistic.product.brand ?? null,
                    images: optimistic.product.images ?? [],
                  },
                  variant: optimistic.variant ?? null,
                } as unknown as CartItem,
              ]
            : prev.items

      const summary = recalc(nextItems)
      writeGuestCart(nextItems)
      set({
        items: nextItems,
        subtotal: summary.subtotal,
        itemCount: summary.itemCount,
        isOpen: true,
        hasLoaded: true,
      })
      return
    }

    const optimisticItem =
      optimistic?.product
        ? ({
            id: `optimistic:${productId}:${normalizedVariantId ?? 'base'}:${Date.now()}`,
            userId: prev.items[0]?.userId ?? 'optimistic',
            productId,
            variantId: normalizedVariantId,
            quantity,
            product: {
              id: optimistic.product.id,
              name: optimistic.product.name,
              slug: optimistic.product.slug,
              price: optimistic.product.price,
              stock: optimistic.product.stock,
              brand: optimistic.product.brand ?? null,
              images: optimistic.product.images ?? [],
            },
            variant: optimistic.variant ?? null,
          } as unknown as CartItem)
        : null

    set((state) => {
      const existingIdx = state.items.findIndex(
        (i) => i.productId === productId && (i.variantId ?? null) === normalizedVariantId
      )

      const nextItems =
        existingIdx >= 0
          ? state.items.map((i, index) =>
              index === existingIdx ? { ...i, quantity: i.quantity + quantity } : i
            )
          : optimisticItem
            ? [...state.items, optimisticItem]
            : state.items

      const summary = recalc(nextItems)
      return {
        items: nextItems,
        subtotal: summary.subtotal,
        itemCount: summary.itemCount,
        isOpen: true,
        hasLoaded: true,
      }
    })

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, variantId: normalizedVariantId, quantity }),
      })
      const data = await safeJson<CartItem>(res)
      if (!res.ok) {
        set({ items: prev.items, subtotal: prev.subtotal, itemCount: prev.itemCount })
        throw new Error((data as any)?.error || 'Impossible d’ajouter au panier')
      }
      if (!data) {
        set({ items: prev.items, subtotal: prev.subtotal, itemCount: prev.itemCount })
        throw new Error('Réponse invalide du serveur')
      }

      set((state) => {
        const serverVariantId = data.variantId ?? null
        const idx = state.items.findIndex(
          (i) =>
            i.id === data.id ||
            (i.productId === data.productId && (i.variantId ?? null) === serverVariantId)
        )

        const nextItems =
          idx >= 0
            ? state.items.map((i, index) => (index === idx ? { ...i, ...data } : i))
            : [...state.items, data]

        const summary = recalc(nextItems)
        return {
          items: nextItems,
          subtotal: summary.subtotal,
          itemCount: summary.itemCount,
          hasLoaded: true,
        }
      })
    } catch (err) {
      set({ items: prev.items, subtotal: prev.subtotal, itemCount: prev.itemCount })
      throw err
    }
  },

  addItems: async (itemsToAdd) => {
    if (!get().hasLoaded) {
      await get().load()
    }
    const prev = get()

    if (prev.mode === 'guest') {
      for (const item of itemsToAdd) {
        await get().addItem(item.productId, item.variantId, item.quantity, item.optimistic)
      }
      return
    }

    // Optimistic UI update for bulk mode
    set((state) => {
      const nextItems = [...state.items]

      for (const item of itemsToAdd) {
        const normalizedVariantId = typeof item.variantId === 'string' && item.variantId.length > 0 ? item.variantId : null
        
        const existingIdx = nextItems.findIndex(
          (i) => i.productId === item.productId && (i.variantId ?? null) === normalizedVariantId
        )

        // Stock verification optimistic
        const maxStock =
          (existingIdx >= 0 ? nextItems[existingIdx].variant?.stock ?? nextItems[existingIdx].product.stock : null) ??
          item.optimistic?.variant?.stock ??
          item.optimistic?.product.stock

        const currentQty = existingIdx >= 0 ? nextItems[existingIdx].quantity : 0
        if (typeof maxStock === 'number' && currentQty + item.quantity > maxStock) {
           // Skip optimistic addition for this item or allow it and let server error catch it.
           // Allowing it to proceed because the server will ultimately reject if it's over stock.
        }

        if (existingIdx >= 0) {
          nextItems[existingIdx] = { ...nextItems[existingIdx], quantity: nextItems[existingIdx].quantity + item.quantity }
        } else if (item.optimistic) {
          nextItems.push({
            id: `optimistic:${item.productId}:${normalizedVariantId ?? 'base'}:${Date.now()}-${Math.random()}`,
            userId: state.items[0]?.userId ?? 'optimistic',
            productId: item.productId,
            variantId: normalizedVariantId,
            quantity: item.quantity,
            product: {
              id: item.optimistic.product.id,
              name: item.optimistic.product.name,
              slug: item.optimistic.product.slug,
              price: item.optimistic.product.price,
              stock: item.optimistic.product.stock,
              brand: item.optimistic.product.brand ?? null,
              images: item.optimistic.product.images ?? [],
            },
            variant: item.optimistic.variant ?? null,
          } as unknown as CartItem)
        }
      }

      const summary = recalc(nextItems)
      return {
        items: nextItems,
        subtotal: summary.subtotal,
        itemCount: summary.itemCount,
        isOpen: true,
        hasLoaded: true,
      }
    })

    try {
      const payload = itemsToAdd.map(i => ({
         productId: i.productId,
         variantId: typeof i.variantId === 'string' && i.variantId.length > 0 ? i.variantId : null,
         quantity: i.quantity
      }))

      const res = await fetch('/api/cart/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: payload }),
      })
      const data = await safeJson<{ success: boolean; error?: string }>(res)
      if (!res.ok) {
        throw new Error((data as any)?.error || 'Impossible d’ajouter les articles en masse')
      }

      // Silent reload to get real DB IDs
      await get().load()
    } catch (err) {
      set({ items: prev.items, subtotal: prev.subtotal, itemCount: prev.itemCount })
      throw err
    }
  },

  updateItem: async (itemId, quantity) => {
    if (quantity < 1) return
    if (!get().hasLoaded) {
      await get().load()
    }
    const version = (pendingUpdateVersions.get(itemId) ?? 0) + 1
    pendingUpdateVersions.set(itemId, version)

    const prev = get()
    const prevItems = prev.items
    const target = prevItems.find((i) => i.id === itemId)
    if (!target) return

    const maxStock = target.variant?.stock ?? target.product.stock
    if (quantity > maxStock) {
      throw new Error('Stock insuffisant')
    }

    const optimisticItems = prevItems.map((i) => (i.id === itemId ? { ...i, quantity } : i))
    const optimisticSummary = recalc(optimisticItems)

    set({
      items: optimisticItems,
      subtotal: optimisticSummary.subtotal,
      itemCount: optimisticSummary.itemCount,
      hasLoaded: true,
    })

    if (prev.mode === 'guest') {
      writeGuestCart(optimisticItems)
      return
    }

    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      })
      const data = await safeJson<CartItem>(res)
      if (!res.ok) {
        throw new Error((data as any)?.error || 'Impossible de mettre à jour le panier')
      }
      if (pendingUpdateVersions.get(itemId) !== version) return
      if (data) {
        set((state) => {
          const nextItems = state.items.map((i) => (i.id === itemId ? { ...i, ...data } : i))
          const summary = recalc(nextItems)
          return { items: nextItems, subtotal: summary.subtotal, itemCount: summary.itemCount }
        })
      }
    } catch (err) {
      if (pendingUpdateVersions.get(itemId) !== version) return
      set({ items: prevItems, subtotal: prev.subtotal, itemCount: prev.itemCount })
      throw err
    }
  },

  removeItem: async (itemId) => {
    if (!get().hasLoaded) {
      await get().load()
    }
    const prev = get()
    const prevItems = prev.items
    const optimisticItems = prevItems.filter((i) => i.id !== itemId)
    const optimisticSummary = recalc(optimisticItems)

    set({
      items: optimisticItems,
      subtotal: optimisticSummary.subtotal,
      itemCount: optimisticSummary.itemCount,
      hasLoaded: true,
    })

    if (prev.mode === 'guest') {
      writeGuestCart(optimisticItems)
      return
    }

    try {
      const res = await fetch(`/api/cart/${itemId}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await safeJson<{ error?: string }>(res)
        throw new Error(err?.error || 'Impossible de supprimer l’article')
      }
    } catch (err) {
      set({ items: prevItems, subtotal: prev.subtotal, itemCount: prev.itemCount })
      throw err
    }
  },

  clearCart: async () => {
    if (!get().hasLoaded) {
      await get().load()
    }
    const prev = get()
    const prevItems = prev.items

    set({ items: [], subtotal: 0, itemCount: 0, hasLoaded: true })

    if (prev.mode === 'guest') {
      writeGuestCart([])
      return
    }

    try {
      const res = await fetch('/api/cart', { method: 'DELETE' })
      if (!res.ok) {
        const err = await safeJson<{ error?: string }>(res)
        throw new Error(err?.error || 'Impossible de vider le panier')
      }
    } catch (err) {
      set({ items: prevItems, subtotal: prev.subtotal, itemCount: prev.itemCount })
      throw err
    }
  },

  toggleCart: () => {
    const next = !get().isOpen
    set({ isOpen: next })
    if (next && !get().hasLoaded) void get().load()
  },
  openCart: () => {
    set({ isOpen: true })
    if (!get().hasLoaded) void get().load()
  },
  closeCart: () => set({ isOpen: false }),
}))

export type { CartItem }
