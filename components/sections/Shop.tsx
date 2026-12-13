'use client';

import { ThreeGuard } from '../three/ThreeGuard';
import { flyToBasket } from '@/lib/basket-fly';
import { mountEarly } from '@/lib/model-queue';
import type { ShelfFrame } from '../three/DairyShelf';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { catalog, formatPrice, packImage } from '@/lib/catalog';
import { useBasket } from '../Basket';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// The WebGL shelf mounts after the loading screen, once the section is within a few screens; its
// models are downloaded in the background by ModelPrefetch before that. A plain field stands in.
const DairyShelf = dynamic(() => import('../three/DairyShelf'), {
  ssr: false,
  loading: () => <div className="shelf-fallback" aria-hidden="true" />,
});

/**
 * Section 02, the dairy shelf: everything made from the same morning's milk, standing on a wooden rack
 * in 3D. The section pins while the products drop in and the camera travels along the shelves. Pick
 * one (on the rack, or from the list, which is the keyboard path) and it flies to the front with its
 * details, sizes and price beside it.
 */
/** The whole rack as a still picture, in the same free area the 3D camera fits it into: shown before
 * the 3D shelf has mounted and wherever it can't be drawn. */
function ShelfStill({ frame }: { frame: ShelfFrame }) {
  return (
    <div className="shelf-fallback" aria-hidden="true">
      <div
        className="shelf-fallback-rack"
        style={{ left: `${frame.x0 * 100}%`, top: `${frame.y0 * 100}%`, width: `${(frame.x1 - frame.x0) * 100}%`, height: `${(frame.y1 - frame.y0) * 100}%` }}
      />
    </div>
  );
}

export function Shop() {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [passing, setPassing] = useState<string>('milk');
  const [added, setAdded] = useState(false);
  const [compact, setCompact] = useState(false);
  const { add, open } = useBasket();
  const [mount3d, setMount3d] = useState(false);
  // True once the 3D shelf is drawn: until then (or without WebGL) the card shows the pack shot.
  const [shelfReady, setShelfReady] = useState(false);
  // The free part of the stage, measured from the text on top of it: the 3D camera fits the whole
  // rack inside it, so the rack is never cut off or covered.
  const frame = useRef<ShelfFrame>({ x0: 0.4, x1: 0.97, y0: 0.12, y1: 0.86 });
  const [frameBox, setFrameBox] = useState<ShelfFrame>(frame.current);
  useEffect(() => {
    const measure = () => {
      const stage = sectionRef.current?.querySelector<HTMLElement>('.shelf-stage');
      if (!stage) return;
      const S = stage.getBoundingClientRect();
      const r = (sel: string) => {
        const el = stage.querySelector<HTMLElement>(sel);
        if (!el || getComputedStyle(el).display === 'none') return null;
        return el.getBoundingClientRect();
      };
      const head = r('.shelf-head');
      // The list's own box spans its max-width; what covers the stage is its buttons.
      const buttons = [...stage.querySelectorAll<HTMLElement>('.shelf-list button')].map((b) => b.getBoundingClientRect());
      const list = buttons.length
        ? ({ right: Math.max(...buttons.map((b) => b.right)), top: Math.min(...buttons.map((b) => b.top)) } as DOMRect)
        : r('.shelf-list');
      const passing = r('.shelf-passing');
      const gap = 16;
      if (window.matchMedia('(max-width: 767px)').matches) {
        const top = head ? head.bottom - S.top + gap : S.height * 0.22;
        const bottom = list ? list.top - S.top - gap : S.height * 0.8;
        frame.current = { x0: 0.03, x1: 0.97, y0: top / S.height, y1: bottom / S.height };
        setFrameBox(frame.current);
      } else {
        const left = Math.max(head ? head.right : 0, list ? list.right : 0) - S.left + gap * 2;
        const bottom = passing ? passing.top - S.top - gap : S.height - 24;
        frame.current = { x0: left / S.width, x1: 0.975, y0: 84 / S.height, y1: bottom / S.height };
        setFrameBox(frame.current);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    const t = window.setTimeout(measure, 800); // after fonts settle
    return () => {
      window.removeEventListener('resize', measure);
      window.clearTimeout(t);
    };
  }, []);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    // The scene mounts (and warms up off screen) in the first idle moment after the models have
    // downloaded, well before the visitor reaches it, so its setup never lands mid-scroll.
    return mountEarly(sectionRef.current, () => setMount3d(true));
  }, []);

  // The 3D shelf draws only while the section is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const product = catalog.find((p) => p.id === selectedId) ?? null;
  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[product.variants.length > 2 ? 1 : 0] ?? null;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setCompact(mq.matches);
    const on = () => setCompact(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          progress.current = reduced ? 1 : self.progress;
        },
      });
      progress.current = reduced ? 1 : st.progress;
    },
    { scope: sectionRef },
  );

  const pick = useCallback((id: string) => {
    setSelectedId((cur) => (cur === id ? null : id));
    setVariantId(null);
    setAdded(false);
  }, []);

  // Keyboard path: picking from the list moves focus into the card (its selected size), and putting the
  // product back returns focus to the product's list button, so nobody has to hunt for either.
  const focusCard = useRef(false);
  const lastPicked = useRef<string | null>(null);
  const putBack = useCallback(() => {
    const card = document.querySelector('.shelf-card');
    const hadFocus = Boolean(card?.contains(document.activeElement));
    const id = lastPicked.current;
    setSelectedId(null);
    if (hadFocus && id) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.shelf-list button[data-id="${id}"]`)?.focus());
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    lastPicked.current = selectedId;
    if (focusCard.current) {
      focusCard.current = false;
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.shelf-card [role="radio"][aria-checked="true"]')?.focus());
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') putBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, putBack]);

  const passingProduct = catalog.find((p) => p.id === passing);

  return (
    <section ref={sectionRef} className="section shelf" id="shop" aria-labelledby="shelf-title">
      <div className="shelf-stage">
        <div className="shelf-canvas">
          {mount3d ? (
            <ThreeGuard fallback={<ShelfStill frame={frameBox} />}>
              <DairyShelf progress={progress} selected={selectedId} variant={variant} onPick={pick} onPassing={setPassing} compact={compact} active={onScreen} frame={frame} onReady={() => setShelfReady(true)} />
            </ThreeGuard>
          ) : (
            <ShelfStill frame={frameBox} />
          )}
        </div>
        <div className="shelf-shade" aria-hidden="true" />

        <div className="shelf-head">
          <p className="section-num" aria-hidden="true">02</p>
          <h2 className="section-title" id="shelf-title">
            Ek subah ka doodh<span className="accent">aur usse bana sab kuch.</span>
          </h2>
          <p className="section-lede">Milk, dahi, makkhan, chaas, ghee and paneer, each made at its own step of the same morning. Pick one off the shelf.</p>
        </div>

        {!product && passingProduct && (
          <p className="shelf-passing" aria-hidden="true">
            <span className="chapter-micro">From chapter {passingProduct.from.chapter}</span>
            <span className="shelf-passing-name">{passingProduct.local}</span>
            <span className="shelf-passing-step">{passingProduct.from.step}</span>
          </p>
        )}

        <ul className="shelf-list" aria-label="Products">
          {catalog.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={selectedId === p.id ? 'is-on' : undefined}
                aria-pressed={selectedId === p.id}
                data-id={p.id}
                onClick={() => {
                  focusCard.current = selectedId !== p.id;
                  pick(p.id);
                }}
                style={{ '--liquid': p.liquid } as React.CSSProperties}
              >
                <span className="shelf-dot" aria-hidden="true" />
                <span className="shelf-list-name">{p.local}</span>
                <span className="shelf-list-price">from {formatPrice(Math.min(...p.variants.map((v) => v.price)))}</span>
              </button>
            </li>
          ))}
        </ul>

        {product && variant && (
          <div className="shelf-card" role="region" aria-label={product.name} style={{ '--liquid': product.liquid } as React.CSSProperties}>
            <button type="button" className="shelf-card-close" onClick={putBack} aria-label="Put it back on the shelf">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            {!shelfReady && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="shelf-card-img" src={packImage(variant.model)} alt="" width={132} height={132} decoding="async" />
            )}
            <p className="chapter-micro">
              Chapter {product.from.chapter} · {product.from.step}
            </p>
            <h3 className="shelf-card-title">
              {product.name}
              <span className="accent">{product.tagline}</span>
            </h3>
            <p className="shelf-card-text">{product.description}</p>
            <ul className="shelf-facts">
              {product.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="chips" role="radiogroup" aria-label="Size">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={variant.id === v.id}
                  className={variant.id === v.id ? 'is-on' : undefined}
                  onClick={() => {
                    setVariantId(v.id);
                    setAdded(false);
                  }}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="buy-row">
              <p className="price">
                {formatPrice(variant.price)}
                <span>{variant.label}</span>
              </p>
              <button
                type="button"
                className="btn btn-lg"
                onClick={(e) => {
                  if (added) {
                    open();
                    return;
                  }
                  const r = e.currentTarget.getBoundingClientRect();
                  flyToBasket({ kind: variant.model, liquid: product.liquid, x: r.left + r.width / 2, y: r.top + r.height / 2 });
                  add(variant.id);
                  setAdded(true);
                }}
              >
                {added ? 'View basket' : 'Add to basket'}
              </button>
            </div>
          </div>
        )}

        <p className="shelf-hint" aria-hidden="true">{product ? 'Esc to put it back' : 'Scroll along the shelf · click a product'}</p>
      </div>
    </section>
  );
}
