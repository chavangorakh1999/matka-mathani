'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { containerInfo, formatPrice, ghee, type Container } from '@/lib/products';
import { useBasket } from '../Basket';

// The 3D canvas is client-only and loaded after the page, with a still jar shape as its placeholder.
const GheeModel = dynamic(() => import('../GheeModel'), {
  ssr: false,
  loading: () => <div className="shop-model-fallback" aria-hidden="true" />,
});

/**
 * Section 02: one product, clearly configured. Pick the container, then the size; the 3D model
 * changes with you and the price updates. One price, one button: no stacked badges or offers.
 */
export function GheeShop() {
  const { add } = useBasket();
  const [container, setContainer] = useState<Container>('glass');
  const sizes = useMemo(() => ghee.variants.filter((v) => v.container === container), [container]);
  const [variantId, setVariantId] = useState(sizes[1]?.id ?? sizes[0].id);
  const variant = ghee.variants.find((v) => v.id === variantId && v.container === container) ?? sizes[0];
  const [added, setAdded] = useState(false);

  const chooseContainer = (c: Container) => {
    setContainer(c);
    const next = ghee.variants.filter((v) => v.container === c);
    // Keep the same size if this container has it, otherwise the first one.
    setVariantId((next.find((v) => v.sizeMl === variant.sizeMl) ?? next[0]).id);
  };

  return (
    <section className="section shop" id="ghee" aria-labelledby="shop-title">
      <p className="ghost-word" aria-hidden="true">Ghee</p>
      <div className="shop-grid">
        <div className="shop-copy">
          <p className="section-num" aria-hidden="true">02</p>
          <h2 className="section-title" id="shop-title">
            Bilona ghee<span className="accent">sabr ka sona.</span>
          </h2>
          <p className="section-lede">{ghee.description}</p>

          <fieldset className="choice">
            <legend className="choice-label">Container</legend>
            <div className="segmented" role="radiogroup" aria-label="Container">
              {(Object.keys(containerInfo) as Container[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={container === c}
                  className={container === c ? 'is-on' : undefined}
                  onClick={() => chooseContainer(c)}
                >
                  {containerInfo[c].name}
                </button>
              ))}
            </div>
            <p className="choice-note">{containerInfo[container].note}</p>
          </fieldset>

          <fieldset className="choice">
            <legend className="choice-label">Size</legend>
            <div className="chips" role="radiogroup" aria-label="Size">
              {sizes.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={variant.id === v.id}
                  className={variant.id === v.id ? 'is-on' : undefined}
                  onClick={() => setVariantId(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="buy-row">
            <p className="price" aria-live="polite">
              {formatPrice(variant.price)}
              <span>
                {containerInfo[container].name} · {variant.label}
              </span>
            </p>
            <button
              type="button"
              className="btn btn-lg"
              onClick={() => {
                add(variant);
                setAdded(true);
                window.setTimeout(() => setAdded(false), 1600);
              }}
            >
              {added ? 'Added to basket' : 'Add to basket'}
            </button>
          </div>
          <p className="shop-fineprint">Delivered in 2–4 days · Batch lab report with every jar</p>
        </div>

        <div className="shop-stage">
          <div className="shop-model">
            <GheeModel container={container} sizeMl={variant.sizeMl} />
          </div>
          <p className="shop-stat">
            <span className="stat-num">{ghee.milkPerKg}</span>
            <span className="stat-caption">of milk for every kilo of ghee</span>
          </p>
          <p className="shop-hint" aria-hidden="true">Drag to turn</p>
        </div>
      </div>
    </section>
  );
}
