// The story's picture on the GPU: one Three.js full-screen shader draws the chapter frames, the
// feathered edges and the ambient glow, and blends one chapter into the next with a transition that
// belongs to the story: milk flooding the screen from the milking into the boil, smoke into the
// night, a churning swirl into the bilona, a golden melt into the ghee. It also adds a slow
// light-follows-mouse depth, a warm light leak and film grain.
// Frames are uploaded as textures on demand (current frame plus the next one for blending), so GPU
// memory stays at a handful of 1280x720 textures however long the story is.

import * as THREE from 'three';
import { FrameStore } from './frame-store';
import { MilkPour } from './pour3d';
import { GheePour } from './ghee3d';
import { createLive, type LiveChapter, type LiveKind } from './story-live';

export type GLTransition = 'fade' | 'milk' | 'smoke' | 'swirl' | 'gold';
const KIND: Record<GLTransition, number> = { fade: 0, milk: 1, smoke: 2, swirl: 3, gold: 4 };
const EDGE: Record<GLTransition, [number, number, number]> = {
  fade: [1, 0.86, 0.66],
  milk: [0.99, 0.97, 0.92],
  smoke: [0.86, 0.84, 0.82],
  swirl: [0.98, 0.95, 0.86],
  gold: [1, 0.74, 0.25],
};

export type GLChapter = {
  pattern: string;
  count: number;
  /** Horizontal focus when the frame is cropped (phones). */
  focusX: number;
  /** Aspect of the box the frame fills: 16/9 on desktop, 9/16 on phones (as the CSS scene). */
  boxAspect: number;
  /** How this chapter arrives from the previous one. */
  transition: GLTransition;
  /** A 3D pour into a pot in this chapter's first frame (pot mouth in frame-box coordinates, 0..1). */
  pour?: { model: string; mouth: [number, number]; mouthWidth: number };
  /** The 3D ghee pour into a jar, played in front of this chapter's softened last frame. */
  gheePour?: boolean;
  /** Draw this chapter from a live 3D scene (lib/story-live.ts) instead of its frames; frames are the fallback. */
  live?: LiveKind;
};

/** What the stage shows this frame, from storyState(). */
export type GLView = {
  a: number; // chapter index on screen (outgoing during a seam)
  b: number; // incoming chapter index (== a when no seam)
  mix: number; // 0..1 from a to b
  frameA: number; // fractional frame index
  frameB: number;
  driftA: number; // 0..1 slow push-in
  driftB: number;
  /** The 3D pour: which chapter, and its progress 0..1 (0 or 1 = not on screen). */
  pour?: { chapter: number; t: number };
  /** The ghee pour's progress (0 = not started) and how far the picture behind is softened. */
  ghee?: { t: number; veil: number };
};


const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA0; uniform sampler2D uA1; uniform float uABlend; uniform vec4 uAMap; uniform vec4 uABox;
uniform sampler2D uB0; uniform sampler2D uB1; uniform float uBBlend; uniform vec4 uBMap; uniform vec4 uBBox;
uniform float uMix; uniform int uKind; uniform vec3 uEdge; uniform float uVeil;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform vec3 uBase;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

// One chapter at screen position s (0..1, top-left origin): the frame inside its feathered box over
// a blurred, stretched copy of itself (the ambient glow).
vec3 chapter(sampler2D t0, sampler2D t1, float blend, vec4 map, vec4 box, vec2 s, vec2 offset) {
  vec2 uv = s * map.xy + map.zw + offset;
  vec2 b = s * box.xy + box.zw;
  // uVeil softens the picture (a blurrier mip) when a 3D scene plays in front of it.
  vec3 c0 = texture2D(t0, vec2(uv.x, 1.0 - uv.y), uVeil * 4.5).rgb;
  vec3 c1 = texture2D(t1, vec2(uv.x, 1.0 - uv.y), uVeil * 4.5).rgb;
  vec3 frame = mix(c0, c1, blend);
  vec2 au = clamp((s - 0.5) * 0.76 + 0.5, 0.0, 1.0);
  vec3 amb = texture2D(t0, vec2(au.x, 1.0 - au.y), 7.0).rgb;
  amb = mix(vec3(dot(amb, vec3(0.299, 0.587, 0.114))), amb, 1.2) * 0.8;
  float fx = smoothstep(0.0, 0.09, b.x) * smoothstep(0.0, 0.09, 1.0 - b.x);
  float fy = smoothstep(0.0, 0.10, b.y) * smoothstep(0.0, 0.12, 1.0 - b.y);
  return mix(amb, frame, fx * fy);
}

void main() {
  vec2 s = vec2(vUv.x, 1.0 - vUv.y);
  float t = uMix;
  float seam = sin(3.14159 * t);

  // Depth from brightness: bright parts (light, milk, fire) drift a little more with the pointer.
  vec2 par = uMouse * 0.006;

  vec2 sa = s, sb = s;
  float m = t;
  vec3 edgeGlow = vec3(0.0);
  float liq = 0.0;
  vec3 liqCol = vec3(0.0);
  float shade = 0.0;

  if (uKind == 1 || uKind == 4) {
    // A pour: liquid floods down from the top with a soft, wobbling front, then drains to reveal the
    // next chapter. Milk is white, ghee is gold.
    float wob = fbm(vec2(s.x * 3.0, uTime * 0.25)) * 0.25 + fbm(s * 6.0 + uTime * 0.1) * 0.08;
    float flood = smoothstep(0.0, 0.55, t);
    float drain = smoothstep(0.45, 1.0, t);
    float front = s.y - (flood * 1.35 - 0.2) + wob;
    float back = s.y - (drain * 1.35 - 0.2) + wob * 0.8;
    float liquid = (1.0 - smoothstep(-0.02, 0.02, front)) * smoothstep(-0.02, 0.02, back);
    vec2 refr = vec2(fbm(s * 8.0 + uTime * 0.6) - 0.5, fbm(s * 8.0 - uTime * 0.5) - 0.5) * 0.04 * liquid;
    sa += refr; sb += refr;
    m = drain;
    float rim = exp(-abs(front) * 60.0) + exp(-abs(back) * 60.0);
    // Glossy body: mostly flat colour, a darker shade where it is deep, bright streaks running down.
    float depth = smoothstep(0.0, 0.5, -front);
    float streak = pow(noise(vec2(s.x * 38.0, s.y * 1.5 - uTime * 1.4)), 6.0);
    float sheen = pow(fbm(s * 5.0 + vec2(uTime * 0.15, -uTime * 0.35)), 4.0) * 1.6;
    vec3 body = uEdge * mix(1.0, 0.84, depth) + vec3(streak * 0.25 + sheen * 0.35);
    // A bright meniscus right on the edge, and a soft shadow cast on the picture just past it.
    float meniscus = exp(-abs(front) * 140.0) * (1.0 - smoothstep(0.9, 1.0, flood)) + exp(-abs(back) * 140.0) * step(0.001, drain);
    body += vec3(meniscus * 0.45);
    shade = exp(-max(front, 0.0) * 22.0) * step(0.0, front) * 0.45 * seam + exp(-max(-back, 0.0) * 22.0) * step(back, 0.0) * 0.3 * step(0.001, drain);
    liq = liquid;
    liqCol = body;
    edgeGlow = uEdge * rim * 0.2 * seam;
  } else if (uKind == 2) {
    // Smoke: a soft noise dissolve that drifts upward.
    float n = fbm(s * 3.5 + vec2(0.0, uTime * 0.15 + t * 1.5));
    m = smoothstep(n - 0.18, n + 0.18, t * 1.36 - 0.18);
    edgeGlow = uEdge * (1.0 - abs(m * 2.0 - 1.0)) * 0.22 * seam;
  } else if (uKind == 3) {
    // Churn: the picture twists around the centre like curd in the matka, then unwinds into the next.
    vec2 c = vec2(0.58, 0.55);
    vec2 d = s - c;
    float r = length(d);
    float ang = seam * 3.2 * exp(-r * 2.2);
    mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
    sa = c + rot * d; sb = c + rot * d;
    m = smoothstep(0.25, 0.75, t);
  }

  vec3 colA = chapter(uA0, uA1, uABlend, uAMap, uABox, sa, par);
  vec3 colB = chapter(uB0, uB1, uBBlend, uBMap, uBBox, sb, par);
  vec3 col = mix(colA, colB, m);

  // Chromatic fringe on the pictures at the height of a seam (before any liquid is painted on top).
  if (uKind != 0) {
    float ca = 0.004 * seam;
    float rShift = mix(chapter(uA0, uA1, uABlend, uAMap, uABox, sa + vec2(ca, 0.0), par).r,
                       chapter(uB0, uB1, uBBlend, uBMap, uBBox, sb + vec2(ca, 0.0), par).r, m);
    col.r = mix(col.r, rShift, 0.5 * seam);
  }

  col *= 1.0 - shade;
  col = mix(col, liqCol, liq * 0.96) + edgeGlow;

  // Behind a 3D scene: dimmer and warmer, so the props read in front of it.
  col = mix(col, col * vec3(0.62, 0.5, 0.4), uVeil * 0.75);

  // Warm light leak from the top-left window side, vignette, grain.
  float leak = smoothstep(0.9, 0.0, length((s - vec2(-0.05, -0.1)) * vec2(1.0, 1.4)));
  col += vec3(1.0, 0.62, 0.28) * leak * (0.06 + 0.08 * seam);
  float vig = smoothstep(1.15, 0.35, length((s - 0.5) * vec2(1.1, 1.0)));
  col *= mix(0.72, 1.0, vig);
  // Static grain: animated grain re-rolls every drawn frame and shimmers while scrolling.
  col += (hash(s * uRes) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
}
`;

type Slot = { tex: THREE.Texture; src: ImageBitmap | null };

export class StoryGL {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: THREE.ShaderMaterial;
  private frames: FrameStore;
  private slots: Slot[];
  private view: GLView = { a: 0, b: 0, mix: 0, frameA: 0, frameB: 0, driftA: 0, driftB: 0 };
  private mouse = new THREE.Vector2();
  private mouseTarget = new THREE.Vector2();
  private raf = 0;
  // Draw only when something changed: the scroll view, the size, the pointer drift still settling, a
  // frame arriving for a chapter on screen, or a 3D pour playing. Off screen, the loop stops.
  private dirty = true;
  private active = true;
  private looping = false;
  private start = performance.now();
  private cancelled = false;
  private blank: THREE.DataTexture;
  private pour: MilkPour | null = null;
  private ghee: GheePour | null = null;
  private lastDraw = performance.now();
  // Live 3D chapters: the scene once ready, its loading promise, and chapters whose scene failed (they use frames).
  private lives: (LiveChapter | null)[] = [];
  private livePending: (Promise<void> | undefined)[] = [];
  private liveDead = new Set<number>();
  private onPointer = (e: PointerEvent) => {
    this.mouseTarget.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    this.dirty = true;
  };

  static supported() {
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  }

  constructor(
    private canvas: HTMLCanvasElement,
    private chapters: GLChapter[],
    base: string,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // The frame shader writes colours straight out; sRGB output only affects the lit 3D props.
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    this.frames = new FrameStore(chapters, (ch) => {
      if (ch === this.view.a || ch === this.view.b) this.dirty = true;
    });
    this.slots = Array.from({ length: 4 }, () => {
      const tex = new THREE.Texture();
      tex.generateMipmaps = true;
      tex.flipY = false; // ImageBitmaps arrive already flipped (FrameStore)
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.NoColorSpace;
      return { tex, src: null };
    });
    const base3 = new THREE.Color(base);
    this.blank = new THREE.DataTexture(
      new Uint8Array([base3.r * 255, base3.g * 255, base3.b * 255, 255]),
      1,
      1,
    );
    this.blank.needsUpdate = true;
    const v4 = () => new THREE.Vector4(1, 1, 0, 0);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uA0: { value: this.slots[0].tex }, uA1: { value: this.slots[1].tex }, uABlend: { value: 0 }, uAMap: { value: v4() }, uABox: { value: v4() },
        uB0: { value: this.slots[2].tex }, uB1: { value: this.slots[3].tex }, uBBlend: { value: 0 }, uBMap: { value: v4() }, uBBox: { value: v4() },
        uMix: { value: 0 }, uKind: { value: 0 }, uEdge: { value: new THREE.Vector3(1, 1, 1) }, uVeil: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uMouse: { value: this.mouse },
        uBase: { value: new THREE.Color(base) },
      },
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
    const withPour = chapters.find((c) => c.pour);
    if (withPour?.pour) this.pour = new MilkPour(this.renderer, withPour.pour.model);
    if (chapters.some((c) => c.gheePour)) this.ghee = new GheePour(this.renderer);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.resize();
  }

  /**
   * Queues a chapter's frames; resolves when its first, coarse pass is in (see FrameStore). A live
   * chapter loads and warms its 3D scene instead; if that fails, it falls back to its frames.
   */
  load(index: number, onProgress: (loaded: number, total: number) => void = () => {}) {
    const kind = this.chapters[index].live;
    if (kind && !this.liveDead.has(index)) {
      this.livePending[index] ??= createLive(kind, this.renderer, (f) => onProgress(Math.round(f * 100), 100))
        .then((l) => {
          if (this.cancelled) return l.dispose();
          this.lives[index] = l;
          this.dirty = true;
          (window as Window & { __mmLive?: unknown[] }).__mmLive = this.lives; // for headless checks
        })
        .catch((e) => {
          console.warn('Live chapter failed, using its frames:', e);
          this.liveDead.add(index);
          this.dirty = true;
          return this.frames.load(index, onProgress);
        });
      return this.livePending[index]!;
    }
    return this.frames.load(index, onProgress);
  }

  private isLive(ch: number) {
    return Boolean(this.chapters[ch].live) && !this.liveDead.has(ch);
  }

  /** A live chapter's texture size: its frame box in device pixels (at most 1.25x, 1920 px wide). */
  private liveSize(ch: number) {
    const W = this.canvas.clientWidth || window.innerWidth;
    const H = this.canvas.clientHeight || window.innerHeight;
    const boxW = Math.max(W, H * this.chapters[ch].boxAspect);
    const s = Math.min(window.devicePixelRatio || 1, 1.25, 1920 / boxW, 1920 / H);
    return { w: Math.round(boxW * s), h: Math.round(H * s) };
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    (this.material.uniforms.uRes.value as THREE.Vector2).set(w, h);
    this.dirty = true;
  }

  set(view: GLView) {
    this.view = view;
    this.dirty = true;
  }

  /** Pauses the loop while the story is off screen; resuming redraws once. */
  setActive(on: boolean) {
    if (this.active === on) return;
    this.active = on;
    this.dirty = true;
    if (on && this.looping) this.schedule();
    if (!on) cancelAnimationFrame(this.raf);
  }

  private schedule() {
    cancelAnimationFrame(this.raf);
    const tick = () => {
      if (!this.active) return;
      this.raf = requestAnimationFrame(tick);
      const v = this.view;
      const settling = this.mouse.distanceToSquared(this.mouseTarget) > 1e-6;
      const playing = Boolean(v?.pour || v?.ghee);
      if (!this.dirty && !settling && !playing) {
        this.lastDraw = performance.now();
        return;
      }
      this.dirty = false;
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }

  startLoop() {
    this.looping = true;
    if (this.active) this.schedule();
  }

  /** Points a slot at an image; with no image yet, the slot shows the stage colour, never another chapter. */
  private bind(slot: Slot, img: ImageBitmap | null, uniform: { value: THREE.Texture }) {
    if (!img) {
      uniform.value = this.blank;
      slot.src = null;
      return;
    }
    uniform.value = slot.tex;
    if (slot.src === img) return;
    // GPU storage is allocated at the first upload's size; a frame of another size (phones mix the
    // 720x1280 chapter 1 set with 406x720 crops) needs fresh storage, or it lands in a corner.
    const prev = slot.tex.image as ImageBitmap | null | undefined;
    if (prev && (prev.width !== img.width || prev.height !== img.height)) slot.tex.dispose();
    slot.src = img;
    slot.tex.image = img;
    slot.tex.needsUpdate = true;
  }

  /** Screen (0..1) to image-uv and to box-uv affine maps, matching the CSS scene box and cover fit. */
  private maps(ch: number, drift: number, img: { width: number; height: number } | null) {
    const { boxAspect, focusX } = this.chapters[ch];
    const W = this.canvas.clientWidth || window.innerWidth;
    const H = this.canvas.clientHeight || window.innerHeight;
    const boxW = Math.max(W, H * boxAspect);
    const boxH = H;
    const boxL = (W - boxW) / 2;
    const scale = 1 + 0.07 * drift;
    // Push-in around 50% / 55% of the box, as the CSS transform-origin.
    const ox = boxL + boxW * 0.5;
    const oy = boxH * 0.55;
    const iw = img?.width || this.frames.frameSize.w;
    const ih = img?.height || this.frames.frameSize.h;
    const fit = Math.max(boxW / iw, boxH / ih);
    const dw = iw * fit;
    const dh = ih * fit;
    const offX = boxL + (boxW - dw) * focusX;
    const offY = (boxH - dh) / 2;
    // screen px p -> q = o + (p - o) / scale; image uv = (q - off) / d ; box uv = (q - boxOrigin) / box
    const k = 1 / scale;
    const qx = (sx: number) => ox + (sx * W - ox) * k;
    const qy = (sy: number) => oy + (sy * H - oy) * k;
    const lin = (f: (v: number) => number, o: number, d: number) => {
      const a = (f(1) - f(0)) / d;
      const b = (f(0) - o) / d;
      return [a, b];
    };
    const [mx, ax] = lin(qx, offX, dw);
    const [my, ay] = lin(qy, offY, dh);
    const [bx, bax] = lin(qx, boxL, boxW);
    const [by, bay] = lin(qy, 0, boxH);
    return { map: [mx, my, ax, ay], box: [bx, by, bax, bay] };
  }

  private draw() {
    const v = this.view;
    const u = this.material.uniforms;
    this.mouse.lerp(this.mouseTarget, 0.05);
    u.uTime.value = (performance.now() - this.start) / 1000;

    const side = (ch: number, frame: number, drift: number, s0: Slot, s1: Slot, t0: string, t1: string, blendU: string, mapU: string, boxU: string) => {
      if (this.isLive(ch)) {
        // Live 3D: the scene renders into its own texture (only when the progress or size changed);
        // until it is ready the chapter shows the stage colour.
        const live = this.lives[ch];
        if (!live) void this.load(ch); // on screen before its turn: start now (no-op if already loading)
        const { w, h } = this.liveSize(ch);
        const count = this.chapters[ch].count;
        const tex = live ? live.render(this.renderer, Math.min(1, Math.max(0, count > 1 ? frame / (count - 1) : 0)), w, h) : this.blank;
        (u[t0] as { value: THREE.Texture }).value = tex;
        (u[t1] as { value: THREE.Texture }).value = tex;
        u[blendU].value = 0;
        const { map, box } = this.maps(ch, drift, live ? live.size : { width: w, height: h });
        (u[mapU].value as THREE.Vector4).set(map[0], map[1], map[2], map[3]);
        (u[boxU].value as THREE.Vector4).set(box[0], box[1], box[2], box[3]);
        return;
      }
      // A chapter that is on screen before its turn in the queue (a jump via the nav) loads now.
      this.frames.load(ch, undefined, true);
      const i = Math.floor(frame);
      const f = frame - i;
      const exact0 = this.frames.exact(ch, i);
      const img0 = exact0 ? (this.frames.stats.exact++, exact0) : this.frames.frame(ch, frame);
      // Blend into the next frame only when both neighbours are decoded.
      const img1 = f > 0.03 && exact0 ? this.frames.exact(ch, i + 1) : img0;
      this.bind(s0, img0, u[t0] as { value: THREE.Texture });
      this.bind(s1, img1 ?? img0, u[t1] as { value: THREE.Texture });
      u[blendU].value = img1 && img1 !== img0 ? f : 0;
      const { map, box } = this.maps(ch, drift, img0);
      (u[mapU].value as THREE.Vector4).set(map[0], map[1], map[2], map[3]);
      (u[boxU].value as THREE.Vector4).set(box[0], box[1], box[2], box[3]);
    };
    this.frames.want((v.b !== v.a ? [{ ch: v.a, frame: v.frameA }, { ch: v.b, frame: v.frameB }] : [{ ch: v.a, frame: v.frameA }]).filter((w) => !this.isLive(w.ch)));
    side(v.a, v.frameA, v.driftA, this.slots[0], this.slots[1], 'uA0', 'uA1', 'uABlend', 'uAMap', 'uABox');
    if (v.b !== v.a) side(v.b, v.frameB, v.driftB, this.slots[2], this.slots[3], 'uB0', 'uB1', 'uBBlend', 'uBMap', 'uBBox');
    else {
      // No seam: B mirrors A.
      u.uB0.value = u.uA0.value;
      u.uB1.value = u.uA1.value;
      u.uBBlend.value = u.uABlend.value;
      (u.uBMap.value as THREE.Vector4).copy(u.uAMap.value);
      (u.uBBox.value as THREE.Vector4).copy(u.uABox.value);
    }
    const kind = v.b !== v.a ? this.chapters[v.b].transition : 'fade';
    u.uMix.value = v.b !== v.a ? v.mix : 0;
    u.uVeil.value = v.ghee?.veil ?? 0;
    u.uKind.value = KIND[kind];
    const e = EDGE[kind];
    (u.uEdge.value as THREE.Vector3).set(e[0], e[1], e[2]);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // 3D props over the frames: the milk pour into chapter 3's handi.
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastDraw) / 1000);
    this.lastDraw = now;
    if (this.pour && v.pour) {
      const ch = v.pour.chapter;
      const cfg = this.chapters[ch].pour!;
      const W = this.canvas.clientWidth || window.innerWidth;
      const H = this.canvas.clientHeight || window.innerHeight;
      const drift = ch === v.a ? v.driftA : v.driftB;
      const { box } = this.maps(ch, drift, this.frames.frame(ch, 0));
      // box uv = screen uv * box.xy + box.zw, so screen uv = (box uv - box.zw) / box.xy
      const target = {
        x: ((cfg.mouth[0] - box[2]) / box[0]) * W,
        y: ((cfg.mouth[1] - box[3]) / box[1]) * H,
        width: (cfg.mouthWidth / box[0]) * W,
      };
      if (this.pour.update(v.pour.t, target, W, H, dt, now / 1000)) {
        this.renderer.clearDepth();
        this.renderer.render(this.pour.scene, this.pour.camera);
      }
    }
    // 3D in front of the video: the ghee pour into the jar at the end of the story.
    if (this.ghee) {
      const W = this.canvas.clientWidth || window.innerWidth;
      const H = this.canvas.clientHeight || window.innerHeight;
      if (this.ghee.update(v.ghee?.t ?? 0, W, H, W < 768, dt, now / 1000)) {
        this.renderer.clearDepth();
        this.renderer.render(this.ghee.scene, this.ghee.camera);
      }
    }
  }

  destroy() {
    this.cancelled = true;
    this.frames.destroy();
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onPointer);
    this.slots.forEach((s) => s.tex.dispose());
    this.blank.dispose();
    this.pour?.dispose();
    this.ghee?.dispose();
    this.lives.forEach((l) => l?.dispose());
    this.material.dispose();
    this.renderer.dispose();
  }
}
