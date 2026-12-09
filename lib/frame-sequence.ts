// Loads a numbered image sequence and draws one frame at a time on a canvas,
// scaled like `object-fit: cover`.

const pad = (n: number, width = 3) => String(n).padStart(width, '0');

export type FrameSequenceOptions = {
  /** URL pattern containing `{n}`, e.g. "/frames/ch1-desktop/frame_{n}.webp" (1-based, zero-padded to 3). */
  pattern: string;
  count: number;
  /** Horizontal focus for the cover crop, 0 = left edge, 0.5 = centre, 1 = right edge. */
  focusX?: number;
};

export class FrameSequence {
  private ctx: CanvasRenderingContext2D | null;
  private images: (HTMLImageElement | undefined)[];
  private current = -1;
  private cancelled = false;

  constructor(private canvas: HTMLCanvasElement, private options: FrameSequenceOptions) {
    this.ctx = canvas.getContext('2d');
    this.images = new Array(options.count);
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

  /** Matches the canvas buffer to its CSS size (capped at 2x pixel ratio) and redraws. */
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.draw(Math.max(this.current, 0), true);
  }

  /** Draws the frame nearest to `index`, falling back to the closest one that has loaded. */
  draw(index: number, force = false) {
    const i = Math.max(0, Math.min(this.count - 1, Math.round(index)));
    if (i === this.current && !force) return;
    let img = this.images[i];
    for (let d = 1; !img && d < this.count; d++) img = this.images[i - d] ?? this.images[i + d];
    if (!img || !this.ctx) return;
    this.current = i;
    const { width: cw, height: ch } = this.canvas;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const focusX = this.options.focusX ?? 0.5;
    this.ctx.drawImage(img, (cw - w) * focusX, (ch - h) / 2, w, h);
  }

  destroy() {
    this.cancelled = true;
    this.images = [];
  }
}
