// Models download in the background, after the loading screen, so they never slow chapter 1's frames
// and are ready (downloaded and parsed) before the visitor scrolls to them.
//
// 1. `afterLoadingScreen(fn)` holds a load until the loading screen has finished (lib/pour3d.ts and
//    lib/ghee3d.ts use it for the bucket, the ladle and the ghee jar).
// 2. `components/ModelPrefetch.tsx` then fetches every model one by one, in the order they appear on
//    the page, and imports the 3D scenes' code, whose `useGLTF.preload` calls parse the models from
//    the browser cache.

export const LOADING_DONE = 'mm:loading-done';
export const MODELS_READY = 'mm:models-ready';

type WM = Window & { __mmModelsReady?: boolean };

export function markModelsReady() {
  (window as WM).__mmModelsReady = true;
  window.dispatchEvent(new Event(MODELS_READY));
}

/** Runs fn once the background model downloads are done (or at once if they already are). */
export function afterModelsReady(fn: () => void) {
  if (typeof window === 'undefined') return;
  if ((window as WM).__mmModelsReady) fn();
  else window.addEventListener(MODELS_READY, fn, { once: true });
}

type W = Window & { __mmLoadingDone?: boolean };

export function markLoadingDone() {
  const w = window as W;
  if (w.__mmLoadingDone) return;
  w.__mmLoadingDone = true;
  window.dispatchEvent(new Event(LOADING_DONE));
}

export function afterLoadingScreen(fn: () => void) {
  if (typeof window === 'undefined') return;
  if ((window as W).__mmLoadingDone) fn();
  else window.addEventListener(LOADING_DONE, fn, { once: true });
}

/** Every model the page uses after the loading screen, in the order the visitor meets them. */
export const MODEL_ORDER = [
  // The opening 3D village (components/three/VillageScene.tsx): first, it is the first thing seen.
  '/hero/set.glb',
  '/hero/house.glb',
  '/models/gauri.glb',
  '/hero/tree-front.glb',
  // The bucket, ladle and ghee jar are loaded by the pours themselves (afterLoadingScreen).
  '/models/mathani.glb', // section 01, beside the heading
  '/models/rack.glb', // section 02, the shelf
  '/models/milk-bottle.glb',
  '/models/makkhan-dish.glb',
  '/models/chaas-bottle.glb',
  '/models/ghee-dolchi.glb',
  '/models/paneer-board.glb',
  '/models/wicker-basket.glb', // add to basket (Gauri, for the closing band, is already in from the hero)
];

/**
 * Calls `mount` in the first idle moment after the models have downloaded, or as soon as `el` comes
 * within `margin` of the viewport, whichever is first. 3D scenes use it to set up (and warm up) off
 * screen long before the visitor reaches them. Returns a cleanup.
 */
export function mountEarly(el: Element | null, mount: () => void, margin = '150% 0px') {
  if (typeof window === 'undefined') return () => {};
  let done = false;
  let io: IntersectionObserver | null = null;
  let idle = 0;
  const go = () => {
    if (done) return;
    done = true;
    io?.disconnect();
    mount();
  };
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  afterLoadingScreen(() => {
    if (done || !el) return;
    io = new IntersectionObserver(([e]) => e.isIntersecting && go(), { rootMargin: margin });
    io.observe(el);
  });
  afterModelsReady(() => {
    if (done) return;
    idle = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 4000 }) : window.setTimeout(go, 500);
  });
  return () => {
    done = true;
    io?.disconnect();
    if (w.cancelIdleCallback) w.cancelIdleCallback(idle);
    else window.clearTimeout(idle);
  };
}
