// Loads a numbered image sequence and draws one frame at a time on a canvas,
// scaled like `object-fit: cover`.

const pad = (n: number, width = 3) => String(n).padStart(width, '0');

export type FrameSequenceOptions = {
  /** URL pattern containing `{n}`, e.g. "/frames/ch1-desktop/frame_{n}.webp" (1-based, zero-padded to 3). */
  pattern: string;
  count: number;
  /** Horizontal focus for the cover crop, 0 = left edge, 0.5 = centre, 1 = right edge. */
  focusX?: number;
  /** Optional second canvas that gets a tiny copy of every frame, for a blurred ambient glow. */
  ambient?: HTMLCanvasElement | null;
};

export class FrameSequence {
  private ctx: CanvasRenderingContext2D | null;
  private images: (HTMLImageElement | undefined)[];
  private current = -1;
  private cancelled = false;
  private observer: ResizeObserver | null = null;
  private ambientCtx: CanvasRenderingContext2D | null = null;

  constructor(private canvas: HTMLCanvasElement, private options: FrameSequenceOptions) {
    this.ctx = canvas.getContext('2d');
    this.images = new Array(options.count);
    if (options.ambient) {
      // A small buffer is enough: it is blurred heavily by CSS.
      options.ambient.width = 64;
      options.ambient.height = 36;
      this.ambientCtx = options.ambient.getContext('2d');
    }
  }

  get count() {
    return this.options.count;
  }

  url(index: number) {
    return this.options.pattern.replace('{n}', pad(index + 1));
  }

  /** Loads every frame; `onProgress(loaded, total)` fires as each one arrives. Frame 1 is loaded first and drawn. */
  async load(onProgress: (loaded: number, total: number) => void = () => {}) {
    let loaded = 0;
    const one = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => {
          if (this.cancelled) return resolve();
          if (img.naturalWidth) this.images[i] = img;
          loaded += 1;
          onProgress(loaded, this.count);
          resolve();
        };
        img.src = this.url(i);
      });

    await one(0);
    this.draw(0, true);
    await Promise.all(Array.from({ length: this.count - 1 }, (_, k) => one(k + 1)));
  }

  /**
   * Matches the canvas buffer to its laid-out size (capped at 2x pixel ratio) and redraws.
   * Skips while the canvas has no size yet, so the 300x150 default buffer is never stretched.
   */
  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    if (this.ctx) this.ctx.imageSmoothingQuality = 'high';
    this.draw(Math.max(this.current, 0), true);
  }

  /** Keeps the buffer in step with the canvas's CSS size (layout changes, rotation, zoom). */
  observe() {
    this.observer?.disconnect();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.canvas);
    this.resize();
  }

  /**
   * Draws the picture at a fractional `index`: the frame below it, with the next frame blended on
   * top by the fraction, so slow scrolling glides between frames instead of stepping. Falls back to
   * the closest loaded frame while the sequence is still loading.
   */
  draw(index: number, force = false) {
    const x = Math.max(0, Math.min(this.count - 1, index));
    const key = Math.round(x * 16) / 16;
    if (key === this.current && !force) return;
    const i = Math.floor(x);
    const f = x - i;
    let img = this.images[i];
    for (let d = 1; !img && d < this.count; d++) img = this.images[i - d] ?? this.images[i + d];
    if (!img || !this.ctx) return;
    this.current = key;
    this.paint(img, 1);
    const next = f > 0.03 ? this.images[i + 1] : undefined;
    if (next) this.paint(next, f);
    if (this.ambientCtx) this.ambientCtx.drawImage(f > 0.5 && next ? next : img, 0, 0, 64, 36);
  }

  private paint(img: HTMLImageElement, alpha: number) {
    if (!this.ctx) return;
    const { width: cw, height: ch } = this.canvas;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const focusX = this.options.focusX ?? 0.5;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(img, (cw - w) * focusX, (ch - h) / 2, w, h);
    this.ctx.globalAlpha = 1;
  }

  destroy() {
    this.observer?.disconnect();
    this.cancelled = true;
    this.images = [];
  }
}
