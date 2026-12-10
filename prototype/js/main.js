// Prototype of components/Story.tsx without GSAP or Lenis: same DOM, same timing maths.
import { FrameSequence } from './frame-sequence.js';
import { storyState, storyLength, mixHex } from './story-timeline.js';
import { chapters, exitField } from './story-config.js';
import { applyStoryElements, particleWeights, calloutMarkup } from './story-elements.js';
import { Particles } from './particles.js';
import { SKETCHES } from './scene-sketches.js';
import { BRIDGE_SVG, applyBridge, splitFrame } from './bridges.js';
import { tagReveals, PARALLAX, applyParallax } from './reveals.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = window.matchMedia('(min-width: 768px)').matches;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/* Preloader */
const preloader = document.getElementById('preloader');
const potMilk = document.getElementById('pot-milk');
const pct = document.getElementById('preload-pct');
document.body.classList.add('is-loading');
const setPreload = (f) => { pct.textContent = String(Math.round(f * 100)); potMilk.setAttribute('y', String(108 - 68 * f)); };

/* Build the stage */
const story = document.getElementById('story');
const lengths = chapters.map((c) => c.length);
story.style.height = `${(storyLength(lengths) + 1) * 100}vh`;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

const stage = el('div', 'story-stage');
const ambient = el('div', 'story-ambient');
ambient.setAttribute('aria-hidden', 'true');
const ambients = chapters.map((c, i) => { const cv = el('canvas', i === 0 ? 'is-first' : ''); ambient.append(cv); return cv; });
const scene = el('div', 'story-scene');
const canvases = chapters.map((c, i) => {
  const first = i === 0 ? ' is-first' : '';
  const cv = c.frames ? el('canvas', `story-canvas${first}`) : el('div', `story-canvas story-placeholder field-${c.field}${first}`);
  if (!c.frames) {
    if (c.sketch) { const sk = el('div', 'story-sketch'); sk.innerHTML = SKETCHES[c.sketch]; cv.append(sk); }
    cv.append(el('span', 'story-placeholder-tag', 'Sketch · video in production'));
  }
  cv.setAttribute('aria-hidden', 'true'); scene.append(cv); return cv;
});
const scrim = el('div', 'story-scrim');
const particleCanvas = el('canvas', 'story-particles');
const marks = el('div', 'story-marks');
const markSets = chapters.map((c) => { const m = el('div', 'story-mark-set'); m.innerHTML = (c.callouts || []).map(calloutMarkup).join(''); marks.append(m); return m; });
const bridges = el('div', 'story-bridges');
const bridgeEls = chapters.map((c) => { const b = c.intro || c.outro; if (!b) return null; const d = el('div', 'story-bridge'); d.innerHTML = BRIDGE_SVG[b.kind]; bridges.append(d); return d; });
stage.append(ambient, scene, scrim, particleCanvas, bridges, marks);
const ghosts = chapters.map((c) => { const g = el('p', 'chapter-ghost story-ghost', c.ghost); g.setAttribute('aria-hidden', 'true'); stage.append(g); return g; });
const counts = [];
const layers = chapters.map((c, i) => {
  const layer = el('div', `story-layer${i === 0 ? ' is-first' : ''}`);
  const head = el('div', 'chapter-head');
  head.append(el('p', 'chapter-micro', c.eyebrow));
  const h = el(i === 0 ? 'h1' : 'h2', 'chapter-title');
  const masked = (cls, text, k) => { const o = el('span', cls); const inner = el('span', 'line-inner', text); inner.style.setProperty('--i', k); o.append(inner); return o; };
  c.titleLines.forEach((t, k) => h.append(masked('line', t, k)));
  h.append(masked('accent', c.accent, c.titleLines.length));
  head.append(h);
  const note = el('div', 'chapter-note');
  note.append(el('p', 'chapter-micro', c.note.label), el('p', 'chapter-text', c.note.text));
  const stat = el('div', 'chapter-stat');
  const num = el('span', 'chapter-stat-num');
  const value = el('span', '', c.stat.countTo !== undefined ? '0' : c.stat.value);
  counts.push(c.stat.countTo !== undefined ? value : null);
  num.append(value, el('span', 'chapter-stat-unit', c.stat.unit));
  stat.append(num, el('span', 'chapter-stat-caption', c.stat.caption));
  layer.append(head, note, stat);
  stage.append(layer);
  return layer;
});
const rail = el('div', 'story-rail');
const track = el('span', 'story-rail-track'); const railFill = el('span', 'story-rail-fill'); track.append(railFill);
const railList = el('ol');
const railSteps = chapters.map((c) => { const li = el('li', 'story-rail-step'); li.append(el('span', 'story-rail-dot'), el('span', 'story-rail-label', c.ghost)); railList.append(li); return li; });
rail.append(track, railList); stage.append(rail);
story.append(stage);
const particles = new Particles(particleCanvas);

const baseColor = css('--scene-base');
const exitColor = css(`--field-${exitField}`);

const seqs = chapters.map((c, i) => {
  if (!c.frames) return null;
  const useMobile = !desktop && c.frames.mobile;
  return new FrameSequence(canvases[i], {
    pattern: useMobile ? c.frames.mobile : c.frames.desktop,
    count: c.frames.count,
    focusX: desktop || useMobile ? 0.5 : (c.frames.mobileFocusX ?? 0.5),
    ambient: ambients[i],
  });
});

/* Render */
function render() {
  const vh = innerHeight;
  const u = Math.max(0, -story.getBoundingClientRect().top / vh);
  const st = storyState(u, lengths);
  stage.style.backgroundColor = mixHex(baseColor, exitColor, st.exit);
  document.documentElement.style.setProperty('--story-progress', String(Math.min(1, u / storyLength(lengths))));
  document.getElementById('site-header').classList.toggle('is-solid', story.getBoundingClientRect().bottom < 72);
  st.chapters.forEach((c, i) => {
    const o = String(i === 0 ? 1 : c.enter);
    canvases[i].style.opacity = o;
    ambients[i].style.opacity = o;
    canvases[i].style.transform = `scale(${1 + 0.07 * c.drift})`;
    const ch = chapters[i];
    const split = splitFrame(c.frame, ch.intro, ch.outro);
    seqs[i]?.draw(split.frame * ((ch.frames?.count ?? 1) - 1));
    const b = ch.intro || ch.outro;
    if (b && bridgeEls[i]) {
      const live = ch.intro ? split.bridge < 1 : split.bridge > 0;
      bridgeEls[i].style.opacity = String(live ? (i === 0 ? 1 - c.leave : c.visible) : 0);
      canvases[i].style.filter = applyBridge(bridgeEls[i], b.kind, split.bridge);
    }
    const layer = layers[i];
    layer.style.opacity = String(c.text);
    layer.style.visibility = c.text > 0.001 ? 'visible' : 'hidden';
    layer.style.transform = `translateY(${(1 - c.textEnter) * 36 - c.textLeave * 36}px)`;
    ghosts[i].style.opacity = String(0.5 * c.text);
    ghosts[i].style.translate = `${-50 - 10 + 20 * c.drift}% -50%`;
    if (counts[i]) counts[i].textContent = String(Math.round(chapters[i].stat.countTo * c.frame));
  });
  applyStoryElements(st, { layers, marks: markSets, scenes: canvases, rail, railFill, railSteps, scene, ambient, scrim }, chapters.map((c) => c.callouts));
  particles.setWeights(particleWeights(st, chapters.map((c) => c.particles)));
  parallax();
}

let ticking = false;
const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { render(); ticking = false; }); };

seqs.forEach((s) => s?.resize());
seqs[0].load((l, t) => setPreload(l / t)).then(() => {
  setPreload(1);
  setTimeout(() => { preloader.classList.add('is-done'); document.body.classList.remove('is-loading'); }, 300);
  seqs.forEach((s) => s?.resize());
  render();
  seqs.slice(1).forEach((s) => s?.load().then(render));
});
addEventListener('scroll', onScroll, { passive: true });

/* Smooth wheel scrolling, standing in for Lenis (the app uses Lenis on the GSAP ticker) */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let target = scrollY;
  let current = scrollY;
  let raf = 0;
  const step = () => {
    current += (target - current) * 0.09;
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo(0, current);
    raf = current !== target ? requestAnimationFrame(step) : 0;
  };
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || document.body.classList.contains('is-loading')) return;
    e.preventDefault();
    const max = document.documentElement.scrollHeight - innerHeight;
    target = Math.max(0, Math.min(max, (raf ? target : scrollY) + e.deltaY * (e.deltaMode === 1 ? 40 : 1)));
    if (!raf) { current = scrollY; raf = requestAnimationFrame(step); }
  }, { passive: false });
}
particles.start();
addEventListener('resize', () => particles.resize());

/* Section entrances and parallax (the app does these with GSAP ScrollTrigger) */
const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
tagReveals(document).forEach((n) => io.observe(n));
const plx = PARALLAX.flatMap((p) => Array.from(document.querySelectorAll(p.selector)).filter((n) => !n.closest('.story')).map((n) => ({ n, p, sec: n.closest('.section') || n })));
function parallax() {
  for (const { n, p, sec } of plx) {
    const r = sec.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    applyParallax(n, p.prop, p.from + (p.to - p.from) * t);
  }
}
addEventListener('resize', () => { seqs.forEach((s) => s?.resize()); render(); });
if (reduceMotion) story.classList.add('is-static');
