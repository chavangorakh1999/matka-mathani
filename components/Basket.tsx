'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { GheeVariant } from '@/lib/products';

type Line = { variant: GheeVariant; qty: number };
type BasketValue = { lines: Line[]; count: number; total: number; add: (v: GheeVariant) => void };

const BasketContext = createContext<BasketValue | null>(null);

/** Front-end basket for the concept; checkout and persistence come with the backend. */
export function BasketProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const add = useCallback((variant: GheeVariant) => {
    setLines((prev) => {
      const found = prev.find((l) => l.variant.id === variant.id);
      return found
        ? prev.map((l) => (l.variant.id === variant.id ? { ...l, qty: l.qty + 1 } : l))
        : [...prev, { variant, qty: 1 }];
    });
  }, []);
  const value = useMemo(() => {
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const total = lines.reduce((n, l) => n + l.qty * l.variant.price, 0);
    return { lines, count, total, add };
  }, [lines, add]);
  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside <BasketProvider>');
  return ctx;
}
