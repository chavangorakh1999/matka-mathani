'use client';

import { useEffect, useState } from 'react';
import { useLoadProgress } from './LoadProgress';

/** A clay pot that fills with milk while chapter 1's frames load. */
export function Preloader() {
  const { progress, done } = useLoadProgress();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('is-loading', !done);
    if (!done) return;
    const t = setTimeout(() => setHidden(true), 350);
    return () => clearTimeout(t);
  }, [done]);

  const pct = Math.round(progress * 100);
  // The milk rect rises from y=108 (empty) to y=40 (full).
  const milkY = 108 - 68 * progress;

  return (
    <div className={`preloader${hidden ? ' is-done' : ''}`} role="status" aria-live="polite" aria-hidden={hidden}>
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
