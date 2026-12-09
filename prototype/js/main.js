import { FrameSequence } from './frame-sequence.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- Preloader ---------- */
const preloader = document.getElementById('preloader');
const potMilk = document.getElementById('pot-milk');
const pctLabel = document.getElementById('preload-pct');
document.body.classList.add('is-loading');

function setPreload(fraction) {
  const pct = Math.round(fraction * 100);
  pctLabel.textContent = String(pct);
  // The milk rect rises from y=108 (empty) to y=40 (full).
  potMilk.setAttribute('y', String(108 - 68 * fraction));
}

function finishPreload() {
  setPreload(1);
  setTimeout(() => {
    preloader.classList.add('is-done');
    document.body.classList.remove('is-loading');
  }, reduceMotion ? 0 : 350);
}

/* ---------- Scroll chapters ---------- */
function setupChapter(section) {
  const canvas = section.querySelector('.chapter-canvas');
  const copy = section.querySelector('.chapter-copy');
  const veil = section.querySelector('.chapter-veil');
  const hint = section.querySelector('.scroll-hint');
  const count = Number(section.dataset.frames);
  const pattern = isDesktop() ? section.dataset.srcDesktop : section.dataset.srcMobile;
  const seq = new FrameSequence(canvas, { pattern, count });

  const progress = () => {
    const rect = section.getBoundingClientRect();
    const travel = section.offsetHeight - window.innerHeight;
    return travel > 0 ? clamp(-rect.top / travel) : 1;
  };

  const render = () => {
    if (reduceMotion) {
      seq.draw(count - 1, true);
      return;
    }
    const p = progress();
    // The film plays over the first 85% of the scroll; the rest holds the last frame under the text.
    seq.draw(clamp(p / 0.85) * (count - 1));
    // Text arrives over the last third, as Gauri opens her eyes.
    const t = easeOut(clamp((p - 0.62) / 0.22));
    copy.style.opacity = String(t);
    copy.style.translate = `0 ${(1 - t) * 24}px`;
    veil.style.opacity = String(t);
    if (hint) hint.style.opacity = String(1 - clamp(p / 0.08));
  };

  return { seq, render };
}

const chapters = [...document.querySelectorAll('.chapter')].map(setupChapter);
const first = chapters[0];

let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    chapters.forEach((c) => c.render());
    ticking = false;
  });
};

const onResize = () => {
  chapters.forEach((c) => c.seq.resize());
  onScroll();
};

// Size canvases before the first draw.
chapters.forEach((c) => c.seq.resize());

first.seq
  .load((loaded, total) => setPreload(loaded / total))
  .then(() => {
    finishPreload();
    onResize();
    // Later chapters load in the background once chapter 1 is ready.
    chapters.slice(1).forEach((c) => c.seq.load());
  });

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onResize);
