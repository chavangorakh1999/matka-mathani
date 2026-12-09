// Prototype of the app's scroll chapters without GSAP: same timings as components/ScrollChapter.tsx.
import { FrameSequence } from './frame-sequence.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = window.matchMedia('(min-width: 768px)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

const preloader = document.getElementById('preloader');
const potMilk = document.getElementById('pot-milk');
const pct = document.getElementById('preload-pct');
document.body.classList.add('is-loading');
const setPreload = (f) => { pct.textContent = String(Math.round(f * 100)); potMilk.setAttribute('y', String(108 - 68 * f)); };

const chapters = [...document.querySelectorAll('.chapter')].map((section) => {
  const q = (s) => section.querySelector(s);
  const useMobile = !desktop && section.dataset.mobile;
  const seq = new FrameSequence(q('.chapter-canvas'), {
    pattern: useMobile ? section.dataset.mobile : section.dataset.desktop,
    count: Number(section.dataset.frames),
    focusX: desktop || useMobile ? 0.5 : Number(section.dataset.mobileFocus || 0.5),
  });
  const parts = {
    ghost: q('.chapter-ghost'), win: q('.chapter-window'), lines: section.querySelectorAll('.chapter-title > span'),
    micro: q('.chapter-head .chapter-micro'), note: q('.chapter-note'), stat: q('.chapter-stat'), count: q('.js-count'), hint: q('.scroll-hint'),
  };
  const countTo = Number(section.dataset.countTo || 0);

  const render = () => {
    const rect = section.getBoundingClientRect();
    const vh = innerHeight;
    if (reduceMotion) { seq.draw(seq.count - 1, true); return; }
    const enter = clamp((vh - rect.top) / vh);              // section top travelling from the bottom of the screen to the top
    const p = clamp(-rect.top / (section.offsetHeight - vh)); // progress while the stage is pinned
    const e = ease(enter);
    parts.win.style.scale = String(0.86 + 0.14 * e);
    parts.ghost.style.opacity = String(0.28 * e);
    parts.ghost.style.translate = `${-50 - 8 + 16 * p}% -50%`;
    parts.micro.style.opacity = String(e);
    parts.lines.forEach((el, i) => {
      const t = ease(clamp(enter * 1.5 - 0.35 - i * 0.18));
      el.style.opacity = String(t);
      el.style.transform = `translateY(${(1 - t) * 48}px)`;
    });
    const n = ease(clamp((p - 0.3) / 0.2));
    parts.note.style.opacity = String(n);
    parts.stat.style.opacity = String(n);
    if (parts.count) parts.count.textContent = String(Math.round(countTo * clamp(p / 0.85)));
    if (parts.hint) parts.hint.style.opacity = String(1 - clamp(p / 0.06));
    seq.draw(clamp(p / 0.85) * (seq.count - 1));
  };
  return { seq, render };
});

let ticking = false;
const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { chapters.forEach((c) => c.render()); ticking = false; }); };
chapters.forEach((c) => c.seq.resize());
chapters[0].seq.load((l, t) => setPreload(l / t)).then(() => {
  setPreload(1);
  setTimeout(() => { preloader.classList.add('is-done'); document.body.classList.remove('is-loading'); }, 300);
  chapters.forEach((c) => c.seq.resize());
  onScroll();
  chapters.slice(1).forEach((c) => c.seq.load().then(onScroll));
});
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { chapters.forEach((c) => c.seq.resize()); onScroll(); });
