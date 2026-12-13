'use client';

import { useEffect } from 'react';
import { useLoadProgress } from './LoadProgress';
import { markLoadingDone, markModelsReady, MODEL_ORDER } from '@/lib/model-queue';

const idle = () =>
  new Promise<void>((resolve) => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 1500 });
    else setTimeout(resolve, 200);
  });

/**
 * Once the loading screen is done, downloads every model in the background, one at a time in the order
 * they appear, then loads the 3D scenes' code so the models are parsed and cached before they are
 * scrolled to. Skipped when the visitor asked to save data.
 */
export function ModelPrefetch() {
  const { done } = useLoadProgress();
  useEffect(() => {
    if (!done) return;
    markLoadingDone();
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) {
      markModelsReady();
      return;
    }
    let cancelled = false;
    (async () => {
      await idle();
      for (const url of MODEL_ORDER) {
        if (cancelled) return;
        try {
          const r = await fetch(url, { priority: 'low' } as RequestInit);
          await r.arrayBuffer(); // into the HTTP cache
        } catch {
          // A failed prefetch only means the scene loads it when it appears.
        }
      }
      if (cancelled) return;
      markModelsReady();
      // The scenes' code; their useGLTF.preload calls parse the models from the cache.
      await Promise.allSettled([
        import('./three/MathaniScene'),
        import('./three/DairyShelf'),
        import('./three/BasketFlight'),
        import('./three/GauriScene'),
        import('./three/BasketSpin'),
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, [done]);
  return null;
}
