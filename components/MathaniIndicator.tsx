'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mountEarly } from '@/lib/model-queue';
import { ThreeGuard } from './three/ThreeGuard';

const MathaniScene = dynamic(() => import('./three/MathaniScene'), { ssr: false });

/** The 3D mathani beside section 01's heading, turning with the section's scroll (desktop only). */
export function MathaniIndicator() {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const invalidate = useRef<(() => void) | null>(null);
  const [mount, setMount] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 900px)').matches) return;
    const section = el.closest('section');
    const st = ScrollTrigger.create({
      trigger: section ?? el,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        progress.current = self.progress;
        invalidate.current?.();
      },
    });
    const stop = mountEarly(el, () => setMount(true));
    return () => {
      st.kill();
      stop();
    };
  }, []);

  return (
    <div ref={ref} className="mathani-indicator" aria-hidden="true">
      {mount && (
        <ThreeGuard decorative>
          <MathaniScene progress={progress} invalidateRef={invalidate} />
        </ThreeGuard>
      )}
    </div>
  );
}
