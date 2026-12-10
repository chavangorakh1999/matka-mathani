'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PARALLAX, tagReveals } from '@/lib/reveals';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Entrances and parallax for the sections after the story. Elements are tagged by lib/reveals.ts;
 * ScrollTrigger.batch adds `is-in` as they come into view (CSS does the motion, staggered by --i),
 * and a few layers move with scroll. Reduced motion shows everything at once.
 */
export function ScrollEffects() {
  useGSAP(() => {
    const els = tagReveals(document);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => batch.forEach((el) => el.classList.add('is-in')),
    });

    for (const { selector, prop, from, to } of PARALLAX) {
      gsap.utils.toArray<HTMLElement>(selector).forEach((el) => {
        if (el.closest('.story')) return;
        const trigger = el.closest('.section') ?? el;
        const scrollTrigger = { trigger, start: 'top bottom', end: 'bottom top', scrub: true };
        if (prop === 'bgY') {
          gsap.fromTo(el, { backgroundPosition: `50% ${from}%` }, { backgroundPosition: `50% ${to}%`, ease: 'none', scrollTrigger });
        } else {
          gsap.fromTo(el, { [prop]: from }, { [prop]: to, ease: 'none', scrollTrigger });
        }
      });
    }
  });
  return null;
}
