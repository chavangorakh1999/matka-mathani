// Prototype of components/Story.tsx without GSAP or Lenis: same DOM, same timing maths.
import { FrameSequence } from './frame-sequence.js';
import { storyState, storyLength, mixHex } from './story-timeline.js';
import { chapters, exitField } from './story-config.js';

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
  if (!c.frames) cv.append(el('span', 'story-placeholder-tag', `Scene in production · ${c.pending}`));
  cv.setAttribute('aria-hidden', 'true'); scene.append(cv); return cv;
});
const scrim = el('div', 'story-scrim');
stage.append(ambient, scene, scrim);
const ghosts = chapters.map((c) => { const g = el('p', 'chapter-ghost story-ghost', c.ghost); g.setAttribute('aria-hidden', 'true'); stage.append(g); return g; });
const counts = [];
const layers = chapters.map((c, i) => {
  const layer = el('div', `story-layer${i === 0 ? ' is-first' : ''}`);
  const head = el('div', 'chapter-head');
  head.append(el('p', 'chapter-micro', c.eyebrow));
  const h = el(i === 0 ? 'h1' : 'h2', 'chapter-title');
  c.titleLines.forEach((t) => h.append(el('span', 'line', t)));
  h.append(el('span', 'accent', c.accent));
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
story.append(stage);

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
  ambient.style.opacity = String(1 - st.exit);
  scene.style.opacity = String(1 - st.exit);
  scrim.style.opacity = String(1 - st.exit);
  st.chapters.forEach((c, i) => {
    const o = String(i === 0 ? 1 : c.enter);
    canvases[i].style.opacity = o;
    ambients[i].style.opacity = o;
    canvases[i].style.transform = `scale(${1 + 0.07 * c.drift})`;
    seqs[i]?.draw(c.frame * ((chapters[i].frames?.count ?? 1) - 1));
    const layer = layers[i];
    layer.style.opacity = String(c.text);
    layer.style.visibility = c.text > 0.001 ? 'visible' : 'hidden';
    layer.style.transform = `translateY(${(1 - c.textEnter) * 36 - c.textLeave * 36}px)`;
    ghosts[i].style.opacity = String(0.5 * c.text);
    ghosts[i].style.translate = `${-50 - 10 + 20 * c.drift}% -50%`;
    if (counts[i]) counts[i].textContent = String(Math.round(chapters[i].stat.countTo * c.frame));
  });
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
addEventListener('resize', () => { seqs.forEach((s) => s?.resize()); render(); });
if (reduceMotion) story.classList.add('is-static');
