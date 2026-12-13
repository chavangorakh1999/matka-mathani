// Chapter frames for the WebGL story stage, loaded and decoded so scrolling never waits on the main
// thread.
//
// Loading: one queue for every chapter, in order, six requests at a time. Each chapter loads coarse
// first (every 6th frame and the last, then every 3rd, then the rest), so a chapter can play as soon
// as its first pass is in; `load()` resolves then, and the loading screen waits only for chapter 1's
// first pass. A chapter needed on screen before its turn jumps the queue.
//
// Decoding: the compressed files are kept as Blobs; only a window of frames around the one on screen
// is decoded, with createImageBitmap (off the main thread), already flipped for WebGL. Frames outside
// the window, and chapters no longer on screen, are closed, so memory stays flat however far the
// visitor scrolls. Each chapter keeps its first frame decoded so a seam never shows an empty slot.

const pad = (n: number) => String(n).padStart(3, '0');

// Decode window, in the direction of travel: wide enough that a fast scroll still lands on decoded
// frames (showing a stand-in frame, then the right one, reads as flicker). About 30 frames per
// chapter on screen stay decoded (~110 MB on desktop, a third of that on phones).
const AHEAD = 18; // frames decoded ahead of the one on screen, in the scroll direction
const BEHIND = 6;
const KEEP_AHEAD = 24; // decoded frames are kept this far before being closed
const KEEP_BEHIND = 10;
const FETCHES = 6;
const DECODES = 3;

type Chapter = { pattern: string; count: number };

/** Frame order for a chapter: every 6th and the last, then every 3rd, then the rest. */
function coarseFirst(count: number) {
  const out: number[] = [];
  const seen = new Set<number>();
  const push = (i: number) => {
    if (i < count && !seen.has(i)) {
      seen.add(i);
      out.push(i);
    }
  };
  for (let i = 0; i < count; i += 6) push(i);
  push(count - 1);
  const first = out.length;
  for (let i = 0; i < count; i += 3) push(i);
  for (let i = 0; i < count; i++) push(i);
  return { order: out, first };
}

export class FrameStore {
  private blobs: (Blob | undefined)[][];
  private bitmaps: (ImageBitmap | undefined)[][];
  private decoding: Set<number>[];
  private queue: { ch: number; i: number }[] = [];
  private fetching = 0;
  private decodesRunning = 0;
  private decodeWanted: { ch: number; i: number; d: number }[] = [];
  private requested = new Set<number>();
  private firstPass: { left: number; total: number; resolve: () => void; onProgress: (l: number, t: number) => void }[] = [];
  private cancelled = false;
  private size: { w: number; h: number } = { w: 1280, h: 720 };

  constructor(
    private chapters: Chapter[],
    /** Called when a frame of a chapter becomes available to draw. */
    private onFrame: (ch: number) => void,
  ) {
    this.blobs = chapters.map((c) => new Array(c.count));
    this.bitmaps = chapters.map((c) => new Array(c.count));
    this.decoding = chapters.map(() => new Set());
    if (typeof window !== 'undefined') (window as unknown as { __mmFrameStats: unknown }).__mmFrameStats = this.stats;
  }

  get frameSize() {
    return this.size;
  }

  isRequested(ch: number) {
    return this.requested.has(ch);
  }

  /** Queues a chapter; resolves when its first (coarse) pass has loaded. */
  load(ch: number, onProgress: (loaded: number, total: number) => void = () => {}, urgent = false) {
    if (this.requested.has(ch)) {
      if (urgent) this.bump(ch);
      return Promise.resolve();
    }
    this.requested.add(ch);
    const { order, first } = coarseFirst(this.chapters[ch].count);
    const tasks = order.map((i) => ({ ch, i }));
    if (urgent) this.queue.unshift(...tasks);
    else this.queue.push(...tasks);
    return new Promise<void>((resolve) => {
      this.firstPass[ch] = { left: first, total: first, resolve, onProgress };
      this.pump();
    });
  }

  private bump(ch: number) {
    const mine = this.queue.filter((t) => t.ch === ch);
    if (!mine.length) return;
    this.queue = [...mine, ...this.queue.filter((t) => t.ch !== ch)];
  }

  private pump() {
    while (!this.cancelled && this.fetching < FETCHES && this.queue.length) {
      const { ch, i } = this.queue.shift()!;
      this.fetching += 1;
      const url = this.chapters[ch].pattern.replace('{n}', pad(i + 1));
      fetch(url)
        .then((r) => (r.ok ? r.blob() : null))
        .catch(() => null)
        .then((blob) => {
          this.fetching -= 1;
          if (this.cancelled) return;
          if (blob) {
            this.blobs[ch][i] = blob;
            // Each chapter's first frame stays decoded.
            if (i === 0) this.decode(ch, 0);
          }
          const fp = this.firstPass[ch];
          if (fp && fp.left > 0) {
            fp.left -= 1;
            fp.onProgress(fp.total - fp.left, fp.total);
            if (fp.left === 0) fp.resolve();
          }
          this.pump();
        });
    }
  }

  private decode(ch: number, i: number) {
    if (this.bitmaps[ch][i] || this.decoding[ch].has(i) || !this.blobs[ch][i]) return;
    this.decoding[ch].add(i);
    this.decodesRunning += 1;
    createImageBitmap(this.blobs[ch][i]!, { imageOrientation: 'flipY' })
      .then((bmp) => {
        if (this.cancelled) return bmp.close();
        this.bitmaps[ch][i] = bmp;
        this.size = { w: bmp.width, h: bmp.height };
        this.onFrame(ch);
      })
      .catch(() => undefined)
      .finally(() => {
        this.decoding[ch].delete(i);
        this.decodesRunning -= 1;
        this.runDecodes();
      });
  }

  private runDecodes() {
    while (this.decodesRunning < DECODES && this.decodeWanted.length) {
      const { ch, i } = this.decodeWanted.shift()!;
      this.decode(ch, i);
    }
  }

  /**
   * Called each draw with the chapters on screen and their frame positions: decodes the window around
   * each, closes what fell outside it and every other chapter's frames (except their first).
   */
  private lastCenter: number[] = [];
  private dir: number[] = []; // last scroll direction through each chapter's frames: 1 forward, -1 back

  want(views: { ch: number; frame: number }[]) {
    const wanted: { ch: number; i: number; d: number }[] = [];
    for (let ch = 0; ch < this.chapters.length; ch++) {
      const v = views.find((x) => x.ch === ch);
      const list = this.bitmaps[ch];
      const n = list.length;
      const c = v ? Math.round(v.frame) : -1;
      // Scrolling up plays the frames backwards: the window then looks the other way.
      if (v && this.lastCenter[ch] !== undefined && c !== this.lastCenter[ch]) this.dir[ch] = c < this.lastCenter[ch] ? -1 : 1;
      if (v) this.lastCenter[ch] = c;
      const back = this.dir[ch] === -1;
      const keepLo = back ? KEEP_AHEAD : KEEP_BEHIND;
      const keepHi = back ? KEEP_BEHIND : KEEP_AHEAD;
      for (let i = 1; i < n; i++) {
        const bmp = list[i];
        if (!bmp) continue;
        if (!v || i < c - keepLo || i > c + keepHi) {
          bmp.close();
          list[i] = undefined;
        }
      }
      if (!v) continue;
      const lo = back ? AHEAD : BEHIND;
      const hi = back ? BEHIND : AHEAD;
      for (let i = Math.max(0, c - lo); i <= Math.min(n - 1, c + hi); i++) {
        if (!list[i] && this.blobs[ch][i] && !this.decoding[ch].has(i)) wanted.push({ ch, i, d: Math.abs(i - c) });
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    this.decodeWanted = wanted;
    this.runDecodes();
  }

  /** How often the exact frame was ready when drawn, versus a stand-in (read by tests via window). */
  readonly stats = { exact: 0, standIn: 0 };

  /** The decoded frame nearest to `index` (the exact one when it is ready). */
  frame(ch: number, index: number): ImageBitmap | null {
    const list = this.bitmaps[ch];
    const n = list.length;
    const i = Math.max(0, Math.min(n - 1, Math.round(index)));
    if (list[i]) {
      this.stats.exact += 1;
      return list[i]!;
    }
    this.stats.standIn += 1;
    // The nearest decoded frame, preferring the side just played (a frame from the past looks like a
    // brief hold; one from ahead and then back again looks like a jump).
    const back = this.dir[ch] === -1;
    for (let d = 1; d < n; d++) {
      const img = back ? (list[i + d] ?? list[i - d]) : (list[i - d] ?? list[i + d]);
      if (img) return img;
    }
    return null;
  }

  /** The frame at exactly `index` if decoded, for blending between two neighbours. */
  exact(ch: number, index: number): ImageBitmap | null {
    return this.bitmaps[ch][index] ?? null;
  }

  destroy() {
    this.cancelled = true;
    this.queue = [];
    this.bitmaps.forEach((list) => list.forEach((b) => b?.close()));
  }
}
