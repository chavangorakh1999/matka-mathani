'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { findVariant, type Product, type Variant } from '@/lib/catalog';

export type Line = { product: Product; variant: Variant; qty: number };

type BasketValue = {
  lines: Line[];
  count: number;
  total: number;
  add: (variantId: string) => void;
  setQty: (variantId: string, qty: number) => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const BasketContext = createContext<BasketValue | null>(null);

/** Front-end basket for the concept; payment and order storage come with the backend. */
export function BasketProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: string; qty: number }[]>([]);
  const [isOpen, setOpen] = useState(false);

  const add = useCallback((id: string) => {
    setItems((prev) => {
      const found = prev.find((l) => l.id === id);
      return found ? prev.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)) : [...prev, { id, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) => (qty <= 0 ? prev.filter((l) => l.id !== id) : prev.map((l) => (l.id === id ? { ...l, qty } : l))));
  }, []);

  const value = useMemo(() => {
    const lines = items.flatMap((l) => {
      const hit = findVariant(l.id);
      return hit ? [{ ...hit, qty: l.qty }] : [];
    });
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const total = lines.reduce((n, l) => n + l.qty * l.variant.price, 0);
    return { lines, count, total, add, setQty, isOpen, open: () => setOpen(true), close: () => setOpen(false) };
  }, [items, add, setQty, isOpen]);

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside <BasketProvider>');
  return ctx;
}
