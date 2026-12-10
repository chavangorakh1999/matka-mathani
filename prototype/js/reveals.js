// GENERATED from lib/reveals.ts — do not edit.
// Entrance and parallax choreography for the sections after the story. tagReveals() marks the
// elements (data-reveal plus a stagger index --i); the app toggles `is-in` with GSAP
// ScrollTrigger.batch and the prototype with IntersectionObserver. CSS does the motion.
export const REVEALS = [
    { selector: '.section-num' },
    { selector: '.section-title' },
    { selector: '.section-lede' },
    { selector: '.step-card', stagger: true },
    { selector: '.shop-stage' },
    { selector: '.shop-copy > *:not(.section-head)', stagger: true },
    { selector: '.lab-card' },
    { selector: '.lab-list > li', stagger: true },
    { selector: '.faq-item', stagger: true },
    { selector: '.closing-band > *', stagger: true },
    { selector: '.footer-grid > *', stagger: true },
];
/** Scrubbed parallax: [property, from, to] across the section's pass through the viewport. */
export const PARALLAX = [
    { selector: '.ghost-word', prop: 'xPercent', from: 8, to: -10 },
    { selector: '.step-img', prop: 'bgY', from: 30, to: 70 },
];
export function tagReveals(root = document) {
    const out = [];
    for (const { selector, stagger } of REVEALS) {
        const els = Array.from(root.querySelectorAll(selector)).filter((el) => !el.closest('.story'));
        els.forEach((el) => {
            if (el.dataset.reveal !== undefined)
                return;
            const siblings = stagger && el.parentElement ? Array.from(el.parentElement.children).filter((s) => s.matches(selector)) : [];
            el.dataset.reveal = '';
            el.style.setProperty('--i', String(stagger ? Math.max(0, siblings.indexOf(el)) : 0));
            out.push(el);
        });
    }
    return out;
}
/** Applies a parallax value directly (prototype; the app uses GSAP for these). */
export function applyParallax(el, prop, value) {
    if (prop === 'bgY')
        el.style.backgroundPosition = `50% ${value}%`;
    else if (prop === 'xPercent')
        el.style.transform = `translateX(${value}%)`;
    else
        el.style.transform = `translateY(${value}%)`;
}
