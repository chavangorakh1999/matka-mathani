// The DOM elements that ride on top of the story frames: title lines that rise out of masks,
// callouts that draw a line to a point in the picture, sketch scenes that change with scroll,
// a chapter rail that fills as the story moves on, and the exit where the scene shrinks into a
// card while the next section rises over it. Plain DOM writes, so the React component and the
// prototype share it; storyState() supplies the numbers.

import type { StoryState } from './story-timeline';
import type { ParticleMode } from './particles';

export type Callout = {
  /** Point in the 16:9 frame, 0..1 from the left and top. */
  x: number;
  y: number;
  label: string;
  /** Frame progress (0..1) at which it draws in. */
  at: number;
  /** Frame progress at which it retracts again (for a detail that leaves the shot). */
  until?: number;
  /** Which side of the point the label sits on. */
  side?: 'left' | 'right';
};

export type StoryElementRefs = {
  layers: (HTMLElement | null)[];
  marks: (HTMLElement | null)[];
  scenes: (HTMLElement | null)[];
  rail: HTMLElement | null;
  railFill: HTMLElement | null;
  railSteps: (HTMLElement | null)[];
  scene: HTMLElement | null;
  ambient: HTMLElement | null;
  scrim: HTMLElement | null;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function calloutMarkup(c: Callout) {
  const side = c.side ?? 'right';
  return `<div class="callout is-${side}" style="--x:${c.x};--y:${c.y}">
    <span class="callout-dot"></span>
    <svg class="callout-line" viewBox="0 0 90 46" preserveAspectRatio="none"><path d="M0 46 L34 2 H90" pathLength="1"/></svg>
    <span class="callout-label">${c.label}</span>
  </div>`;
}

export function applyStoryElements(st: StoryState, refs: StoryElementRefs, callouts: (Callout[] | undefined)[]) {
  const n = st.chapters.length;
  let railPos = 0;

  st.chapters.forEach((c, i) => {
    if (i > 0) railPos += c.enter;

    const layer = refs.layers[i];
    if (layer) {
      layer.style.setProperty('--te', c.textEnter.toFixed(4));
      layer.style.setProperty('--tl', c.textLeave.toFixed(4));
    }

    const scene = refs.scenes[i];
    if (scene) scene.style.setProperty('--p', c.frame.toFixed(4));

    const marks = refs.marks[i];
    const list = callouts[i];
    if (marks && list) {
      marks.style.opacity = String(i === 0 ? 1 - c.leave : c.visible);
      marks.style.transform = `scale(${1 + 0.07 * c.drift})`;
      const els = marks.children;
      list.forEach((co, k) => {
        const el = els[k] as HTMLElement | undefined;
        if (!el) return;
        let draw = clamp((c.frame - co.at) / 0.14) * (1 - clamp(c.textLeave * 1.6));
        if (co.until !== undefined) draw *= 1 - clamp((c.frame - co.until) / 0.06);
        el.style.setProperty('--draw', draw.toFixed(4));
      });
    }
  });

  if (refs.railFill) refs.railFill.style.transform = `scaleY(${n > 1 ? railPos / (n - 1) : 1})`;
  refs.railSteps.forEach((step, i) => {
    step?.classList.toggle('is-done', railPos >= i - 0.5);
    step?.classList.toggle('is-active', i === st.active);
  });
  if (refs.rail) refs.rail.style.opacity = String(1 - clamp(st.exit * 2));

  // Exit: the picture becomes a rounded card and sinks as the next section rises over it.
  const e = st.exit;
  if (refs.scene) {
    refs.scene.style.clipPath = e > 0 ? `inset(${(e * 9).toFixed(2)}% ${(e * 13).toFixed(2)}% round ${(e * 36).toFixed(1)}px)` : '';
    refs.scene.style.scale = String(1 - 0.1 * e);
    refs.scene.style.opacity = String(1 - clamp((e - 0.55) / 0.45));
  }
  if (refs.ambient) refs.ambient.style.opacity = String(1 - e);
  if (refs.scrim) refs.scrim.style.opacity = String(1 - e);
}

/** Particle weights for the frame: each chapter's mode at its visibility. */
export function particleWeights(st: StoryState, modes: (ParticleMode | undefined)[]) {
  const w: Partial<Record<ParticleMode, number>> = {};
  st.chapters.forEach((c, i) => {
    const m = modes[i];
    if (!m) return;
    const v = (i === 0 ? 1 - c.leave : c.visible) * (1 - st.exit);
    w[m] = Math.max(w[m] ?? 0, v);
  });
  return w;
}
