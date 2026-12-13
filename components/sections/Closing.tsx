'use client';

import { ThreeGuard } from '../three/ThreeGuard';
import dynamic from 'next/dynamic';
import { mountEarly } from '@/lib/model-queue';
import { useEffect, useRef, useState } from 'react';

// Gauri (WebGL) loads only when the closing band comes near.
const GauriScene = dynamic(() => import('../three/GauriScene'), { ssr: false });

/** Closing band and footer. The band fades the page into the night field, like the end of the day. */
export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [note, setNote] = useState('');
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
    return mountEarly(el, () => setNear(true));
  }, []);
  return (
    <>
      <section ref={ref} className="section closing field-night" aria-labelledby="closing-title">
        <p className="ghost-word" aria-hidden="true">Kal</p>
        <div className="closing-gauri" aria-hidden="true">{near && (
          <ThreeGuard decorative>
            <GauriScene active={onScreen} />
          </ThreeGuard>
        )}</div>
        <div className="closing-band">
          <div>
            <h2 className="section-title" id="closing-title">
              Kal subah<span className="accent">taaza, aapke darwaze par.</span>
            </h2>
            <p className="section-lede">Get a note when a new batch is churned, and first pick of the small jars.</p>
          </div>
          <form
            className="subscribe"
            onSubmit={(e) => {
              e.preventDefault();
              // No mailing list until the backend; say so plainly instead of pretending it was sent.
              const input = e.currentTarget.querySelector('input');
              setNote(`Thank you. ${input?.value ?? 'Your email'} is noted for the next batch (this concept site doesn't send mail yet).`);
              e.currentTarget.reset();
            }}
          >
            <label htmlFor="email" className="choice-label">
              Email
            </label>
            <div className="subscribe-row">
              <input id="email" type="email" required placeholder="you@example.com" autoComplete="email" />
              <button type="submit" className="btn btn-lime">
                Notify me
              </button>
            </div>
            <p className="subscribe-note" role="status" aria-live="polite">
              {note}
            </p>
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
