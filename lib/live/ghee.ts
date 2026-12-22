// Chapter 6, golden ghee, as a live 3D scene for the story stage (lib/story-live.ts): the kitchen corner
// in the morning (shared with chapter 4, lib/live/kitchen.ts). An iron kadhai sits on a mud chulha over
// a wood fire; the makkhan in it melts and clears into bubbling golden ghee as the chapter plays, steam
// rising, a brass ladle resting in it. A glass jar and the steel dolchi wait on a low wooden platform,
// dung cakes are stacked beside the stove. The camera pushes in from the room to the kadhai. Bubbles,
// steam and flames move with the scroll, never on their own. No people.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LiveScene } from '../story-live';
import { buildKitchen, lathe, loadKitchenTextures, type KitchenTextures } from './kitchen';

const KADHAI_Y = 0.42; // the kadhai's base, resting on the chulha's walls
const KR = 0.27; // kadhai rim radius
const GHEE_Y = KADHAI_Y + 0.085;
const GHEE_R = 0.236;

function softSprite(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function flameTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 100, 2, 32, 80, 60);
  gr.addColorStop(0, 'rgba(255,250,210,1)');
  gr.addColorStop(0.25, 'rgba(255,200,80,0.95)');
  gr.addColorStop(0.6, 'rgba(255,110,20,0.55)');
  gr.addColorStop(1, 'rgba(200,40,0,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(56, 50, 62, 92, 32, 126);
  g.bezierCurveTo(2, 92, 8, 50, 32, 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class GheeScene extends LiveScene {
  private phone = typeof window !== 'undefined' && window.innerWidth < 768;
  private gheeMat!: THREE.ShaderMaterial;
  private lump!: THREE.Mesh;
  private steam: { s: THREE.Sprite; phase: number; x: number; z: number }[] = [];
  private flames: { s: THREE.Sprite; phase: number; base: THREE.Vector3; h: number }[] = [];
  private fire!: THREE.PointLight;
  private from = { pos: new THREE.Vector3(-0.5, 1.42, 3.3), target: new THREE.Vector3(-0.4, 0.85, -0.45) };
  private to = { pos: new THREE.Vector3(0.12, 1.02, 0.98), target: new THREE.Vector3(0.02, GHEE_Y - 0.02, 0.0) };

  constructor() {
    super();
    this.exposure = 1.25;
    this.tint.setRGB(1.0, 0.97, 0.84);
    this.saturation = 1.05;
  }

  async init(renderer: THREE.WebGLRenderer, onProgress: (f: number) => void) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, l, t) => onProgress(Math.min(0.95, l / Math.max(1, t)));
    const tl = new THREE.TextureLoader(manager);
    const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const [ladle, jar, dolchi, t] = await Promise.all([
      gltf.loadAsync('/models/brass-ladle.glb'),
      gltf.loadAsync('/models/ghee-jar.glb'),
      gltf.loadAsync('/models/ghee-dolchi.glb'),
      loadKitchenTextures(tl),
    ]);
    this.build(t, ladle.scene, jar.scene, dolchi.scene);
    this.update(0, 16 / 9);
    await this.warm(renderer);
    onProgress(1);
  }

  /** Clones a model, fits it to a real size (largest dimension or height) and stands it at (x, y, z). */
  private fit(src: THREE.Object3D, size: number, x: number, y: number, z: number, rotY = 0, by: 'height' | 'max' = 'height') {
    const o = src.clone(true);
    o.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
    });
    const box = new THREE.Box3().setFromObject(o);
    const d = box.getSize(new THREE.Vector3());
    const k = size / (by === 'height' ? d.y : Math.max(d.x, d.y, d.z));
    o.scale.multiplyScalar(k);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
    o.position.set(-c.x, -box.min.y * k, -c.z);
    const g = new THREE.Group();
    g.add(o);
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    this.scene.add(g);
    return g;
  }

  private build(t: KitchenTextures, ladle: THREE.Object3D, jar: THREE.Object3D, dolchi: THREE.Object3D) {
    const s = this.scene;
    s.background = new THREE.Color('#1a0f08');
    const { skyMat, woodM, plaster } = buildKitchen(s, t);
    skyMat.uniforms.uDawn.value = 1; // morning outside
    plaster.color.setRGB(0.98, 0.7, 0.5); // the same wall, lit by day

    // --- light: morning sun through the window (casts), the fire under the kadhai, a warm room fill
    s.add(new THREE.HemisphereLight('#ffe2b8', '#7a4a28', 1.3));
    const sun = new THREE.DirectionalLight('#ffd09a', 3.2);
    sun.position.set(-3.4, 3.6, -4.6);
    sun.target.position.set(0.2, 0, 0.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
    const room = new THREE.PointLight('#ffc080', 3.2, 7, 1.1);
    room.position.set(0.3, 1.5, 1.8);
    s.add(room);
    this.fire = new THREE.PointLight('#ff8a30', 2.5, 2, 1.6);
    this.fire.position.set(0, 0.18, 0.12);
    s.add(this.fire);

    // --- the chulha: mud walls on three sides, open to the front, with logs and flames inside
    const mud = t.mud.clone();
    mud.repeat.set(1, 1);
    mud.needsUpdate = true;
    const mudM = new THREE.MeshStandardMaterial({ map: mud, color: new THREE.Color(1.55, 1.15, 0.84), roughness: 1 });
    const block = (w: number, h: number, d: number, x: number, z: number) => {
      const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4);
      // round the blocks off a little so they read as hand-built mud
      const p = g.getAttribute('position');
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const nx = v.x / (w / 2), ny = v.y / (h / 2), nz = v.z / (d / 2);
        const k = 1 - 0.08 * (Math.abs(nx * ny) + Math.abs(ny * nz) + Math.abs(nx * nz));
        p.setXYZ(i, v.x * k, v.y, v.z * k);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mudM);
      m.position.set(x, h / 2, z);
      m.castShadow = m.receiveShadow = true;
      s.add(m);
    };
    block(0.15, KADHAI_Y, 0.48, -0.2, 0);
    block(0.15, KADHAI_Y, 0.48, 0.2, 0);
    block(0.55, KADHAI_Y, 0.12, 0, -0.22);
    const ash = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 1 }));
    ash.rotation.x = -Math.PI / 2;
    ash.position.set(0, 0.004, 0.02);
    s.add(ash);
    const logM = new THREE.MeshStandardMaterial({ map: t.wood, color: new THREE.Color(0.55, 0.4, 0.3), roughness: 0.95 });
    const emberM = new THREE.MeshStandardMaterial({ color: '#2a1408', emissive: new THREE.Color(1.6, 0.45, 0.08), emissiveIntensity: 1, roughness: 1 });
    [
      [-0.05, 0.03, 0.15, 0.25, 0.1],
      [0.06, 0.04, 0.1, -0.2, -0.1],
      [0.0, 0.07, 0.25, 0.05, 0.0],
    ].forEach(([x, y, z, ry, rz]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.5, 10), logM);
      log.rotation.set(Math.PI / 2, ry, rz);
      log.position.set(x, y, z);
      log.castShadow = true;
      s.add(log);
      const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), emberM);
      ember.rotation.copy(log.rotation);
      ember.position.set(x, y, z - 0.2);
      s.add(ember);
    });
    const flameT = flameTexture();
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, color: new THREE.Color(1.5, 0.75, 0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const base = new THREE.Vector3(-0.1 + i * 0.04, 0.08, 0.06 + (i % 2) * 0.05);
      const h = 0.09 + (i % 3) * 0.035;
      sp.scale.set(h * 0.5, h, 1);
      sp.center.set(0.5, 0.05);
      sp.position.copy(base);
      s.add(sp);
      this.flames.push({ s: sp, phase: i * 1.7, base, h });
    }

    // --- the kadhai: black iron with two loop handles, on the chulha
    const iron = new THREE.MeshStandardMaterial({ color: '#2a2622', metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide });
    const kadhai = new THREE.Mesh(
      lathe([[0, 0], [0.09, 0.004], [0.17, 0.025], [0.225, 0.06], [0.256, 0.1], [KR, 0.135]], 72),
      iron,
    );
    kadhai.position.y = KADHAI_Y;
    kadhai.castShadow = kadhai.receiveShadow = true;
    s.add(kadhai);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(KR, 0.007, 8, 72), iron);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = KADHAI_Y + 0.135;
    s.add(rim);
    for (const sgn of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 32, Math.PI * 1.25), iron);
      h.position.set(sgn * (KR + 0.03), KADHAI_Y + 0.13, 0);
      h.rotation.set(0, sgn > 0 ? 0 : Math.PI, -Math.PI * 0.12);
      h.castShadow = true;
      s.add(h);
    }

    // --- the ghee: one disc with a shader (makkhan melting, then clear gold with bubbles and foam)
    this.gheeMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uMelt: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / ' + GHEE_R.toFixed(3) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uT; uniform float uMelt; varying vec2 vP;
        vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        // bubbles: one per cell, each growing and popping on its own clock (driven by uT, the scroll)
        float bubbles(vec2 p, float t){
          vec2 i = floor(p), f = fract(p); float acc = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y)); vec2 o = h2(i + g);
            float life = fract(t * (0.6 + o.x) + o.y);
            float r = 0.12 + 0.3 * life;
            float d = length(g + o * 0.8 + 0.1 - f);
            acc = max(acc, smoothstep(r, r - 0.06, d) - smoothstep(r - 0.06, r - 0.12, d) * 0.6);
          }
          return acc;
        }
        void main(){
          float r = length(vP);
          vec3 makkhan = vec3(0.98, 0.9, 0.62);
          vec3 gold = mix(vec3(0.85, 0.48, 0.08), vec3(1.0, 0.72, 0.2), smoothstep(0.9, 0.0, r));
          vec3 c = mix(makkhan, gold, uMelt);
          float b = bubbles(vP * 9.0, uT) * smoothstep(0.15, 0.6, uMelt);
          c = mix(c, vec3(1.0, 0.9, 0.6), b * 0.6);
          float foam = smoothstep(0.72, 0.98, r) * (0.5 + 0.5 * bubbles(vP * 16.0, uT * 1.3)) * smoothstep(0.1, 0.5, uMelt);
          c = mix(c, vec3(1.0, 0.95, 0.82), foam * 0.75);
          // a soft sheen where the window light falls
          c += vec3(1.0, 0.85, 0.55) * smoothstep(0.5, 0.0, length(vP - vec2(-0.35, -0.3))) * 0.25 * uMelt;
          gl_FragColor = vec4(c * 1.15, 1.0);
        }`,
    });
    // The kadhai is about 0.24 m across at the ghee's height: a little inside that so it never shows through the iron.
    const ghee = new THREE.Mesh(new THREE.CircleGeometry(GHEE_R, 64), this.gheeMat);
    ghee.rotation.x = -Math.PI / 2;
    ghee.position.y = GHEE_Y;
    s.add(ghee);
    // the lump of makkhan still melting at the start
    this.lump = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.7, 1.1), new THREE.MeshStandardMaterial({ color: '#fbefc2', roughness: 0.5 }));
    this.lump.position.set(0.02, GHEE_Y - 0.004, 0.02);
    s.add(this.lump);
    this.fit(ladle, 0.42, 0.08, GHEE_Y - 0.02, -0.02, -0.6, 'max').rotation.set(0.0, -0.6, 0.42);

    // steam over the kadhai
    const steamT = softSprite([[0, 'rgba(255,250,240,0.55)'], [0.5, 'rgba(255,245,230,0.18)'], [1, 'rgba(255,240,220,0)']]);
    for (let i = 0; i < 7; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamT, transparent: true, depthWrite: false, opacity: 0.6 }));
      s.add(sp);
      this.steam.push({ s: sp, phase: i / 7, x: (i % 3 - 1) * 0.08, z: ((i * 5) % 3 - 1) * 0.06 });
    }

    // --- the low wooden platform with the glass jar and the steel dolchi, and stacked dung cakes
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.42), woodM);
    board.position.set(-1.0, 0.13, 0.15);
    board.castShadow = board.receiveShadow = true;
    s.add(board);
    for (const x of [-1.35, -0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.105, 0.36), woodM);
      leg.position.set(x, 0.053, 0.15);
      leg.castShadow = true;
      s.add(leg);
    }
    this.fit(jar, 0.17, -1.18, 0.155, 0.2, 0.4);
    this.fit(dolchi, 0.27, -0.82, 0.155, 0.1, -0.5);
    const cakeM = new THREE.MeshStandardMaterial({ map: mud, color: new THREE.Color(0.55, 0.4, 0.28), roughness: 1 });
    [
      [0.72, 0.28, 3],
      [0.95, 0.12, 2],
    ].forEach(([x, z, n]) => {
      for (let i = 0; i < n; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.026, 20), cakeM);
        c.position.set(x + (i % 2) * 0.01, 0.013 + i * 0.027, z);
        c.rotation.y = i * 0.7;
        c.castShadow = c.receiveShadow = true;
        s.add(c);
      }
    });
  }

  protected update(p: number, aspect: number) {
    const t = p * p * (3 - 2 * p);
    // The makkhan melts over the first half; bubbles and foam come as it clears.
    const melt = THREE.MathUtils.smoothstep(p, 0.0, 0.55);
    this.gheeMat.uniforms.uMelt.value = melt;
    this.gheeMat.uniforms.uT.value = p * 14;
    this.lump.scale.setScalar(Math.max(0.001, 1 - melt * 1.05));
    // flames and steam move with the scroll
    for (const f of this.flames) {
      const w = Math.sin(p * 60 + f.phase) * 0.5 + 0.5;
      f.s.scale.set(f.h * (0.45 + 0.1 * w), f.h * (0.85 + 0.3 * w), 1);
      f.s.position.set(f.base.x + Math.sin(p * 37 + f.phase) * 0.01, f.base.y, f.base.z);
    }
    this.fire.intensity = 2.3 + Math.sin(p * 53) * 0.35;
    for (const st of this.steam) {
      const life = (st.phase + p * 3) % 1;
      st.s.position.set(st.x + Math.sin(life * 4 + st.phase * 9) * 0.04, GHEE_Y + 0.05 + life * 0.55, st.z);
      st.s.scale.setScalar(0.08 + life * 0.22);
      (st.s.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(life * Math.PI) * (0.3 + 0.7 * melt);
    }
    const pos = this.from.pos.clone().lerp(this.to.pos, t);
    const target = this.from.target.clone().lerp(this.to.target, t);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(58) / 2) / (16 / 9)));
    this.camera.aspect = aspect;
    this.camera.near = 0.02;
    this.camera.far = 40;
    this.camera.position.copy(pos);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }
}
