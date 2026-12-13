'use client';

import { ThreeGuard } from './three/ThreeGuard';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { formatPrice, packImage } from '@/lib/catalog';
import { useBasket } from './Basket';

const BasketSpin = dynamic(() => import('./three/BasketSpin'), { ssr: false });

/**
 * The basket as a drawer from the right: lines with quantity steppers, the total, and checkout (which
 * opens with the backend). Esc or the scrim closes it; focus moves in when it opens and back after.
 */
export function BasketDrawer() {
  const { lines, total, count, setQty, isOpen, close } = useBasket();
  const [motion, setMotion] = useState(false);
  useEffect(() => setMotion(!window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    returnTo.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      // Keep Tab inside the open drawer: from the last control to the first and back.
      if (e.key !== 'Tab') return;
      const panel = closeRef.current?.closest('.drawer-panel');
      if (!panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      (returnTo.current as HTMLElement | null)?.focus?.();
    };
  }, [isOpen, close]);

  return (
    <div className={`drawer${isOpen ? ' is-open' : ''}`} aria-hidden={!isOpen}>
      <div className="drawer-scrim" onClick={close} />
      <aside className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title" inert={!isOpen}>
        <header className="drawer-head">
          <h2 id="drawer-title">
            Your basket <span>{count === 1 ? '1 item' : `${count} items`}</span>
          </h2>
          <button ref={closeRef} type="button" className="drawer-close" onClick={close} aria-label="Close basket">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="drawer-empty">
            <div className="drawer-empty-basket" aria-hidden="true">{isOpen && motion && (
              <ThreeGuard decorative>
                <BasketSpin />
              </ThreeGuard>
            )}</div>
            <p className="drawer-empty-title">Abhi khaali hai.</p>
            <p>Pick something from the dairy shelf.</p>
            <a className="btn" href="#shop" onClick={close}>
              Go to the shelf
            </a>
          </div>
        ) : (
          <ul className="drawer-lines">
            {lines.map((l) => (
              <li key={l.variant.id} className="drawer-line" style={{ '--liquid': l.product.liquid } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="drawer-thumb" src={packImage(l.variant.model)} alt="" width={56} height={56} loading="lazy" decoding="async" />
                <div className="drawer-line-text">
                  <p className="drawer-line-name">{l.product.name}</p>
                  <p className="drawer-line-meta">
                    {l.variant.label} · {formatPrice(l.variant.price)}
                  </p>
                </div>
                <div className="stepper" role="group" aria-label={`Quantity of ${l.product.name}, ${l.variant.label}`}>
                  <button type="button" onClick={() => setQty(l.variant.id, l.qty - 1)} aria-label="One fewer">
                    −
                  </button>
                  <span aria-live="polite">{l.qty}</span>
                  <button type="button" onClick={() => setQty(l.variant.id, l.qty + 1)} aria-label="One more">
                    +
                  </button>
                </div>
                <p className="drawer-line-total">{formatPrice(l.qty * l.variant.price)}</p>
              </li>
            ))}
          </ul>
        )}

        <footer className="drawer-foot">
          <p className="drawer-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </p>
          <button type="button" className="btn btn-lg drawer-checkout" disabled={lines.length === 0} aria-describedby="drawer-note">
            Checkout
          </button>
          <p id="drawer-note" className="drawer-note">
            Concept shop: payment and delivery open with the backend. Prices are placeholders.
          </p>
        </footer>
      </aside>
    </div>
  );
}
