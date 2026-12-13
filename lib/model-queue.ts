// Models download in the background, after the loading screen, so they never slow chapter 1's frames
// and are ready (downloaded and parsed) before the visitor scrolls to them.
//
// 1. `afterLoadingScreen(fn)` holds a load until the loading screen has finished (lib/pour3d.ts and
//    lib/ghee3d.ts use it for the bucket, the ladle and the ghee jar).
// 2. `components/ModelPrefetch.tsx` then fetches every model one by one, in the order they appear on
//    the page, and imports the 3D scenes' code, whose `useGLTF.preload` calls parse the models from
//    the browser cache.

export const LOADING_DONE = 'mm:loading-done';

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
  // The bucket, ladle and ghee jar are loaded by the pours themselves (afterLoadingScreen).
  '/models/rack.glb', // section 02, the shelf
  '/models/milk-bottle.glb',
  '/models/makkhan-dish.glb',
  '/models/chaas-bottle.glb',
  '/models/ghee-dolchi.glb',
  '/models/wicker-basket.glb', // add to basket
  '/models/gauri.glb', // the closing band
];
