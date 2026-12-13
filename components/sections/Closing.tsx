'use client';

import dynamic from 'next/dynamic';
import { afterLoadingScreen } from '@/lib/model-queue';
import { useEffect, useRef, useState } from 'react';

// Gauri (WebGL) loads only when the closing band comes near.
const GauriScene = dynamic(() => import('../three/GauriScene'), { ssr: false });

/** Closing band and footer. The band fades the page into the night field, like the end of the day. */
export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let io: IntersectionObserver | null = null;
    afterLoadingScreen(() => {
      io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '150% 0px' });
      io.observe(el);
    });
    return () => io?.disconnect();
  }, []);
  return (
    <>
      <section ref={ref} className="section closing field-night" aria-labelledby="closing-title">
        <p className="ghost-word" aria-hidden="true">Kal</p>
        <div className="closing-gauri" aria-hidden="true">{near && <GauriScene active={onScreen} />}</div>
        <div className="closing-band">
          <div>
            <h2 className="section-title" id="closing-title">
              Kal subah<span className="accent">taaza, aapke darwaze par.</span>
            </h2>
            <p className="section-lede">Get a note when a new batch is churned, and first pick of the small jars.</p>
          </div>
          <form className="subscribe" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="email" className="choice-label">
              Email
            </label>
            <div className="subscribe-row">
              <input id="email" type="email" required placeholder="you@example.com" autoComplete="email" />
              <button type="submit" className="btn btn-lime">
                Notify me
              </button>
            </div>
          </form>
        </div>
      </section>
      <footer className="site-footer field-night">
        <div className="footer-grid">
          <div>
            <p className="wordmark">
              Matka <span>&amp;</span> Mathani
            </p>
            <p className="footer-note">Slow dairy, set in clay and churned by hand. A concept brand.</p>
          </div>
          <nav aria-label="Footer">
            <a href="#story">Our story</a>
            <a href="#shop">Shop</a>
            <a href="#lab">Lab report</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
