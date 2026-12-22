// Live 3D chapters for the story stage. A chapter marked `live` is drawn from a three.js scene instead
// of video frames: the scene renders into an off-screen texture at the size of the chapter's frame box,
// is tone-mapped there, and the stage shader uses that texture exactly as it uses a frame (feathered
// edges, ambient glow, push-in, the transitions into the next chapter). The scene renders only when the
// chapter's progress or the box size changes, so a chapter at rest costs nothing.

import * as THREE from 'three';

export type LiveKind = 'dawn' | 'boil' | 'curd' | 'churn' | 'ghee';

export interface LiveChapter {
  /** Draws the chapter at progress p (0..1) into a w x h texture (only if something changed) and returns it. */
  render(renderer: THREE.WebGLRenderer, p: number, w: number, h: number): THREE.Texture;
  /** The texture's current size in pixels. */
  readonly size: { width: number; height: number };
  dispose(): void;
}

/** Loads a live chapter's code, models and textures and warms it up; resolves once it can draw. */
export async function createLive(kind: LiveKind, renderer: THREE.WebGLRenderer, onProgress: (f: number) => void): Promise<LiveChapter> {
  switch (kind) {
    case 'dawn': {
      const { DawnScene } = await import('./live/dawn');
      const s = new DawnScene();
      await s.init(renderer, onProgress);
      return s;
    }
    case 'boil': {
      const { BoilScene } = await import('./live/boil');
      const s = new BoilScene();
      await s.init(renderer, onProgress);
      return s;
    }
    case 'churn': {
      const { ChurnScene } = await import('./live/churn');
      const s = new ChurnScene();
      await s.init(renderer, onProgress);
      return s;
    }
    case 'ghee': {
      const { GheeScene } = await import('./live/ghee');
      const s = new GheeScene();
      await s.init(renderer, onProgress);
      return s;
    }
    case 'curd': {
      const { CurdScene } = await import('./live/curd');
      const s = new CurdScene();
      await s.init(renderer, onProgress);
      return s;
    }
  }
}

const resolveVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
// three.js's ACES Filmic fit and the sRGB transfer, so a live chapter's bytes match a video frame's.
const resolveFrag = /* glsl */ `
uniform sampler2D tSrc; uniform float uExposure; uniform vec3 uTint; uniform float uSat; varying vec2 vUv;
vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c) {
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c *= uExposure / 0.6; c = IN * c; c = RRTAndODTFit(c); c = OUT * c; return clamp(c, 0.0, 1.0);
}
vec3 srgb(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * uTint;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, uSat), 0.0);
  gl_FragColor = vec4(srgb(aces(c)), 1.0);
}
`;

/**
 * Base for a live chapter: a scene and camera, an HDR target with MSAA, and a resolve pass into an
 * 8-bit target with mipmaps (the stage shader reads a blurred mip for the ambient glow).
 */
export abstract class LiveScene implements LiveChapter {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 1500);
  exposure = 1;
  /** A colour grade before tone mapping, to sit next to the chapters' painted video (warm, a little richer). */
  tint = new THREE.Color(1, 1, 1);
  saturation = 1;
  private hdr: THREE.WebGLRenderTarget | null = null;
  private out: THREE.WebGLRenderTarget | null = null;
  private quad: THREE.Mesh;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private key = '';
  size = { width: 1, height: 1 };

  constructor() {
    this.quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ vertexShader: resolveVert, fragmentShader: resolveFrag, depthTest: false, depthWrite: false, uniforms: { tSrc: { value: null }, uExposure: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 } } }),
    );
    this.quadScene.add(this.quad);
  }

  /** Sets up the scene for progress p on a target of this aspect (camera, anything scroll-driven). */
  protected abstract update(p: number, aspect: number): void;

  /**
   * The scenes frame their shots for 16:9. On a tall screen (a phone) the same vertical view leaves a
   * sliver of the shot, so the view opens until at least half the desktop's width shows (vertical view
   * at most 75 degrees). Runs after every update, so a scene's own camera work stays as it is.
   */
  private fitTall(aspect: number) {
    const cam = this.camera as THREE.PerspectiveCamera;
    const want = (16 / 9) * 0.5; // horizontal tan, relative to the vertical tan, a 16:9 frame gives at half width
    if (aspect >= want) return;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (want / aspect);
    cam.fov = Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(t)));
    cam.updateProjectionMatrix();
  }

  private targets(w: number, h: number) {
    if (this.out && this.size.width === w && this.size.height === h) return;
    this.hdr?.dispose();
    this.out?.dispose();
    this.hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
    this.out = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.out.texture.colorSpace = THREE.NoColorSpace;
    this.size = { width: w, height: h };
    this.key = '';
  }

  render(renderer: THREE.WebGLRenderer, p: number, w: number, h: number) {
    this.targets(w, h);
    const key = `${p.toFixed(4)}|${w}x${h}`;
    if (key !== this.key) {
      this.key = key;
      this.update(p, w / h);
      this.fitTall(w / h);
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(this.hdr);
      renderer.clear();
      renderer.render(this.scene, this.camera);
      const m = this.quad.material as THREE.ShaderMaterial;
      m.uniforms.tSrc.value = this.hdr!.texture;
      m.uniforms.uExposure.value = this.exposure;
      (m.uniforms.uTint.value as THREE.Vector3).set(this.tint.r, this.tint.g, this.tint.b);
      m.uniforms.uSat.value = this.saturation;
      renderer.setRenderTarget(this.out);
      renderer.render(this.quadScene, this.quadCam);
      renderer.setRenderTarget(prev);
    }
    return this.out!.texture;
  }

  /** Compiles shaders and uploads textures before the first visible frame, then draws once. */
  protected async warm(renderer: THREE.WebGLRenderer) {
    try {
      await renderer.compileAsync(this.scene, this.camera);
    } catch {
      // no parallel compile: the first render compiles
    }
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mat) return;
      for (const m of Array.isArray(mat) ? mat : [mat]) for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture);
    });
    if (this.scene.background && (this.scene.background as THREE.Texture).isTexture) textures.add(this.scene.background as THREE.Texture);
    for (const t of textures) {
      renderer.initTexture(t);
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  dispose() {
    this.hdr?.dispose();
    this.out?.dispose();
    (this.quad.material as THREE.Material).dispose();
    this.quad.geometry.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
    });
  }
}
