import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Carrito persistente: conserva productos y sucursal elegida entre visitas.
export const useCart = create(
  persist(
    (set, get) => ({
      items: [], // {id, name, emoji, price, qty}
      branchId: null,
      open: false,
      bump: 0, // dispara la animación de bounce del ícono

      add: (p, qty = 1) =>
        set((s) => {
          const ex = s.items.find((i) => i.id === p.id)
          const items = ex
            ? s.items.map((i) => (i.id === p.id ? { ...i, qty: i.qty + qty } : i))
            : [...s.items, { id: p.id, name: p.name, emoji: p.emoji, price: p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price, qty }]
          return { items, bump: s.bump + 1 }
        }),
      setQty: (id, qty) =>
        set((s) => ({ items: qty <= 0 ? s.items.filter((i) => i.id !== id) : s.items.map((i) => (i.id === id ? { ...i, qty } : i)) })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
      setBranch: (branchId) => set({ branchId }),
      setOpen: (open) => set({ open }),

      count: () => get().items.reduce((n, i) => n + i.qty, 0),
      subtotal: () => get().items.reduce((n, i) => n + i.price * i.qty, 0)
    }),
    { name: 'buffhello-cart', partialize: (s) => ({ items: s.items, branchId: s.branchId }) }
  )
)
