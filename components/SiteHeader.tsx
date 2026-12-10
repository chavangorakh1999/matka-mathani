'use client';

import { useEffect, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useBasket } from './Basket';

const links = [
  { href: '#story', label: 'Our story' },
  { href: '#shop', label: 'Shop' },
  { href: '#lab', label: 'Lab report' },
  { href: '#faq', label: 'FAQ' },
];

/**
 * Full-width header that belongs to the page: transparent with cream text over the story (with a thin
 * line showing story progress, fed by Story through the --story-progress custom property), and a solid
 * milk-white bar once the story is behind you.
 */
export function SiteHeader() {
  const { count, open } = useBasket();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const story = document.getElementById('story');
    if (!story) {
      setSolid(true);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: story,
      start: 'bottom top+=72',
      onEnter: () => setSolid(true),
      onLeaveBack: () => setSolid(false),
    });
    return () => st.kill();
  }, []);

  return (
    <header className={`site-header${solid ? ' is-solid' : ''}`}>
      <div className="site-header-inner">
        <a className="wordmark" href="#top" aria-label="Matka & Mathani, home">
          Matka <span>&amp;</span> Mathani
        </a>
        <nav className="site-nav" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="site-actions">
          <button type="button" className="basket-btn" onClick={open} aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M5 8h14l-1.5 11a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="basket-count">{count}</span>
          </button>
          <a className="btn btn-lime btn-sm" href="#shop">
            Shop
          </a>
        </div>
      </div>
      <div className="story-line" aria-hidden="true" />
    </header>
  );
}
