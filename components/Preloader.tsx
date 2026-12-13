'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { useLoadProgress } from './LoadProgress';

// The 3D handi (WebGL) is the loading screen. Its code starts loading as soon as this module runs and
// its models are preloaded from the layout, so it appears straight away. The flat pot is only the
// fallback: for reduced motion, without WebGL, or if the 3D pot is not ready within FALLBACK_MS.
const loadPot = () => import('./three/PreloaderPot');
if (typeof window !== 'undefined') void loadPot();
const PreloaderPot = dynamic(loadPot, { ssr: false });
const FALLBACK_MS = 2500;

/** A clay pot that fills with milk while chapter 1's frames load. */
export function Preloader() {
  const { progress, done } = useLoadProgress();
  const [hidden, setHidden] = useState(false);
  const [use3d, setUse3d] = useState(false);
  const [ready3d, setReady3d] = useState(false);
  const [show2d, setShow2d] = useState(false);
  const onReady = useCallback(() => setReady3d(true), []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = document.createElement('canvas');
    const ok = !reduced && Boolean(c.getContext('webgl2') || c.getContext('webgl'));
    setUse3d(ok);
    if (!ok) {
      setShow2d(true);
      return;
    }
    const t = setTimeout(() => setShow2d(true), FALLBACK_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('is-loading', !done);
    if (!done) return;
    // With the 3D pot, wait for the splash and the lid to land before fading out.
    const t = setTimeout(() => setHidden(true), ready3d ? 1300 : 350);
    return () => clearTimeout(t);
  }, [done, ready3d]);

  const pct = Math.round(progress * 100);
  // The milk rect rises from y=108 (empty) to y=40 (full).
  const milkY = 108 - 68 * progress;

  return (
    <div className={`preloader${hidden ? ' is-done' : ''}${ready3d ? ' has-3d' : ''}${show2d && !ready3d ? ' show-2d' : ''}`} role="status" aria-live="polite" aria-hidden={hidden}>
      {use3d && !hidden && (
        <div className="preloader-3d">
          <PreloaderPot progress={progress} done={done} onReady={onReady} />
        </div>
      )}
      <svg className="preloader-pot" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <clipPath id="pot-inside">
            <path d="M30 40 h60 q6 0 5 8 l-6 46 q-2 14 -16 14 h-26 q-14 0 -16 -14 l-6 -46 q-1 -8 5 -8z" />
          </clipPath>
        </defs>
        <path className="pot-body" d="M30 40 h60 q6 0 5 8 l-6 46 q-2 14 -16 14 h-26 q-14 0 -16 -14 l-6 -46 q-1 -8 5 -8z" />
        <g clipPath="url(#pot-inside)">
          <rect className="pot-milk" x="20" y={milkY} width="80" height="80" />
        </g>
        <rect className="pot-rim" x="24" y="32" width="72" height="10" rx="5" />
      </svg>
      <p className="preloader-count">{pct}%</p>
      <p className="preloader-line narration">Subah ho rahi hai...</p>
    </div>
  );
}
