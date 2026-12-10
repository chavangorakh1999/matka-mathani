// Loads a numbered image sequence and draws one frame at a time on a canvas,
// scaled like `object-fit: cover`. No dependencies; ports directly to a React hook later.

const pad = (n, width = 3) => String(n).padStart(width, '0');

export class FrameSequence {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ pattern: string, count: number }} options  pattern contains `{n}`, e.g. "frames/frame_{n}.webp"
   */
  constructor(canvas, { pattern, count, focusX = 0.5, ambient = null }) {
    this.focusX = focusX;
    this.ambientCtx = null;
    if (ambient) { ambient.width = 64; ambient.height = 36; this.ambientCtx = ambient.getContext('2d'); }
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pattern = pattern;
    this.count = count;
    this.images = new Array(count);
    this.current = -1;
    this.resize = this.resize.bind(this);
  }

  url(index) {
    return this.pattern.replace('{n}', pad(index + 1));
  }

  /** Loads every frame; `onProgress(loaded, total)` fires as each one arrives. */
  load(onProgress = () => {}) {
    let loaded = 0;
    const one = (i) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => {
          if (img.naturalWidth) this.images[i] = img;
          loaded += 1;
          onProgress(loaded, this.count);
          resolve();
        };
        img.src = this.url(i);
      });
    // First frame first, so something can be shown immediately; then the rest in parallel.
    return one(0).then(() => {
      this.draw(0, true);
      return Promise.all(Array.from({ length: this.count - 1 }, (_, k) => one(k + 1)));
    });
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.imageSmoothingQuality = 'high';
    this.draw(Math.max(this.current, 0), true);
  }

  /** Draws the nearest loaded frame to `index`. */
  draw(index, force = false) {
    // Blends the next frame on top by the fractional part (same as lib/frame-sequence.ts).
    const x = Math.max(0, Math.min(this.count - 1, index));
    const key = Math.round(x * 16) / 16;
    if (key === this.current && !force) return;
    const i = Math.floor(x);
    const f = x - i;
    let img = this.images[i];
    for (let d = 1; !img && d < this.count; d++) img = this.images[i - d] || this.images[i + d];
    if (!img) return;
    this.current = key;
    this.paint(img, 1);
    const next = f > 0.03 ? this.images[i + 1] : undefined;
    if (next) this.paint(next, f);
    if (this.ambientCtx) this.ambientCtx.drawImage(f > 0.5 && next ? next : img, 0, 0, 64, 36);
  }

  paint(img, alpha) {
    const { width: cw, height: ch } = this.canvas;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(img, (cw - w) * this.focusX, (ch - h) / 2, w, h);
    this.ctx.globalAlpha = 1;
  }

}
