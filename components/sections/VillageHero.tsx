'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ThreeGuard } from '../three/ThreeGuard';
import { afterLoadingScreen } from '@/lib/model-queue';

gsap.registerPlugin(ScrollTrigger);

const VillageScene = dynamic(() => import('../three/VillageScene'), { ssr: false });

// The opening: Gauri on the lawn in front of the giant MATKA letters at sunrise. A still of the same
// scene shows at once (and stays for reduced motion or without WebGL); the live 3D mounts after the
// loading screen, warms up off screen and fades in over the still. Scrolling pushes the camera in.

export function VillageHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const invalidate = useRef<(() => void) | null>(null);
  const [mount3d, setMount3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener('change', set);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) afterLoadingScreen(() => setMount3d(true));
    return () => mq.removeEventListener('change', set);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '10% 0px' });
    io.observe(el);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress.current = self.progress;
        el.style.setProperty('--hp', self.progress.toFixed(4));
        invalidate.current?.();
      },
    });
    return () => {
      io.disconnect();
      st.kill();
    };
  }, []);

  return (
    <section ref={sectionRef} className={`village-hero${ready ? ' is-live' : ''}`} aria-labelledby="hero-title">
      <div className="village-hero-stage">
        <picture className="village-hero-still">
          <source media="(max-width: 767px)" srcSet="/hero/hero-still-phone.webp" />
          <img src="/hero/hero-still.webp" alt="Gauri the cow on a green lawn in front of giant MATKA letters at sunrise, a village house and trees behind" fetchPriority="high" />
        </picture>
        {mount3d && (
          <div className="village-hero-canvas">
            <ThreeGuard fallback={null}>
              <VillageScene progress={progress} active={onScreen} phone={phone} invalidateRef={invalidate} onReady={() => setReady(true)} />
            </ThreeGuard>
          </div>
        )}
        <div className="village-hero-scrim" aria-hidden="true" />
        <div className="village-hero-copy">
          <p className="eyebrow">Matka &amp; Mathani · Gaon ki dairy</p>
          <h1 id="hero-title" className="village-hero-title">
            Doodh se ghee tak, <em>haath se.</em>
          </h1>
        </div>
        <p className="village-hero-cue" aria-hidden="true">
          Neeche chaliye
        </p>
      </div>
    </section>
  );
}
