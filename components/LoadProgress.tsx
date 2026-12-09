'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

// Shares chapter 1's frame-loading progress with the preloader.
type LoadProgress = {
  progress: number; // 0..1
  done: boolean;
  report: (fraction: number) => void;
  finish: () => void;
};

const LoadProgressContext = createContext<LoadProgress | null>(null);

export function LoadProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  const report = useCallback((fraction: number) => setProgress((p) => Math.max(p, fraction)), []);
  const finish = useCallback(() => {
    setProgress(1);
    setDone(true);
  }, []);

  const value = useMemo(() => ({ progress, done, report, finish }), [progress, done, report, finish]);
  return <LoadProgressContext.Provider value={value}>{children}</LoadProgressContext.Provider>;
}

export function useLoadProgress() {
  const ctx = useContext(LoadProgressContext);
  if (!ctx) throw new Error('useLoadProgress must be used inside <LoadProgressProvider>');
  return ctx;
}
