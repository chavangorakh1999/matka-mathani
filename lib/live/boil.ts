// Chapter 3, the slow boil, as a live 3D scene for the story stage (lib/story-live.ts): the kitchen corner
// at sunrise (lib/live/kitchen.ts). A big clay handi of milk sits on the mud chulha over a low wood fire;
// steam rises and a layer of malai gathers on the milk as the chapter plays. The brass bucket rests on
// the floor, a wooden ladle on a brass plate, dung cakes stacked, a muslin-covered matka by the wall.
// No people (the video's stirring figure is left out).
//
// The chapter's intro is the 3D milk pour (lib/pour3d.ts), which aims at the handi's mouth by its place in
// the frame box (`pour3d.mouth` in app/page.tsx: 52.2% across, 47.8% down, 15.5% of the box wide). The
// opening camera is solved from those numbers, so the pour lands in this handi as it did in the video's.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LiveScene } from '../story-live';
import { animateChulha, buildChulha, buildKitchen, CHULHA_H, coveredMatka, lathe, loadKitchenTextures, worldPositions, type KitchenTextures } from './kitchen';

const HANDI_SCALE = 1.6; // the real-size handi (234 mm across) as a big milk handi (~37 cm)
const MOUTH_BOX = { x: 0.522, y: 0.478, width: 0.155 }; // must match chapter 3's pour3d in app/page.tsx
const HFOV = 58;
const ELEV_DEG = 4; // nearly level, so the wall, window and shelf show above the pot

export class BoilScene extends LiveScene {
  private phone = typeof window !== 'undefined' && window.innerWidth < 768;
  private milkMat!: THREE.ShaderMaterial;
  private steam: { s: THREE.Sprite; phase: number; x: number; z: number }[] = [];
  private chulha!: ReturnType<typeof buildChulha>;
  private mouth = new THREE.Vector3();
  private rimR = 0.15;
  private from = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  private to = { pos: new THREE.Vector3(), target: new THREE.Vector3() };

  constructor() {
    super();
    this.exposure = 1.2;
    this.tint.setRGB(1.02, 0.97, 0.84);
    this.saturation = 1.06;
  }

  async init(renderer: THREE.WebGLRenderer, onProgress: (f: number) => void) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, l, t) => onProgress(Math.min(0.95, l / Math.max(1, t)));
    const tl = new THREE.TextureLoader(manager);
    const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const [handi, bucket, t] = await Promise.all([gltf.loadAsync('/models/clay-handi.glb'), gltf.loadAsync('/models/brass-bucket.glb'), loadKitchenTextures(tl)]);
    this.build(t, handi.scene, bucket.scene);
    this.update(0, 16 / 9);
    await this.warm(renderer);
    onProgress(1);
  }

  private build(t: KitchenTextures, handi: THREE.Object3D, bucket: THREE.Object3D) {
    const s = this.scene;
    s.background = new THREE.Color('#1a0f08');
    const { skyMat, plaster, brass, woodM } = buildKitchen(s, t, { drop: 0.42 }); // window and shelf into the low shot
    skyMat.uniforms.uDawn.value = 0.85; // sunrise outside
    plaster.color.setRGB(0.95, 0.68, 0.5);

    // light: the low sun through the window (casts), the fire, a warm room fill
    s.add(new THREE.HemisphereLight('#ffe0b5', '#7a4a28', 1.2));
    const sun = new THREE.DirectionalLight('#ffc485', 3.0);
    sun.position.set(-3.6, 3.0, -4.6);
    sun.target.position.set(0.2, 0, 0.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
    const room = new THREE.PointLight('#ffc080', 4.5, 7, 1.1);
    room.position.set(-0.4, 1.4, 1.9);
    s.add(room);

    // the chulha with the handi of milk on it
    this.chulha = buildChulha(t);
    s.add(this.chulha.group);
    const pot = handi.clone(true);
    pot.scale.multiplyScalar(HANDI_SCALE);
    const holder = new THREE.Group();
    holder.add(pot);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pot);
    pot.position.set(-(box.min.x + box.max.x) / 2, CHULHA_H - box.min.y, -(box.min.z + box.max.z) / 2);
    pot.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      // the raw texture is a bright orange; a used handi is a duller, darker terracotta
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color.setRGB(0.42, 0.33, 0.3);
      mat.roughness = 0.92;
      m.material = mat;
    });
    s.add(holder);
    holder.updateMatrixWorld(true);
    // measure the rim to size the milk and to aim the camera
    const pts: THREE.Vector3[] = [];
    pot.traverse((o) => (o as THREE.Mesh).isMesh && pts.push(...worldPositions(o as THREE.Mesh)));
    const pb = new THREE.Box3().setFromPoints(pts);
    let rimR = 0;
    for (const p of pts) if (p.y > pb.max.y - 0.012) rimR = Math.max(rimR, Math.hypot(p.x, p.z));
    this.mouth.set(0, pb.max.y, 0);
    this.rimR = rimR;

    // the milk: a disc inside the rim; a skin of malai gathers over the chapter, edges simmering
    this.milkMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uSkin: { value: 0 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy / ${(rimR * 0.84).toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uT; uniform float uSkin; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p *= 2.1; a *= 0.5; } return s; }
        void main(){
          float r = length(vP);
          vec3 milk = vec3(0.97, 0.95, 0.9);
          vec3 malai = vec3(0.86, 0.66, 0.38);
          float wr = fbm(vP * 4.0 + vec2(0.0, uT * 0.04));
          float skin = smoothstep(0.25, 0.55, wr + uSkin * 0.9 - 0.3) * min(1.0, uSkin * 1.6);
          vec3 c = mix(milk, malai, skin);
          float fold = abs(fbm(vP * 11.0 + 3.0) - 0.5);
          c *= 1.0 - 0.22 * smoothstep(0.08, 0.0, fold) * skin; // wrinkles in the skin
          float sim = smoothstep(0.78, 1.0, r) * step(0.82, n(vP * 22.0 + uT));
          c = mix(c, vec3(1.0), sim * 0.6);
          c *= 1.0 - 0.18 * smoothstep(0.85, 1.0, r); // the rim's shadow
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const milk = new THREE.Mesh(new THREE.CircleGeometry(rimR * 0.84, 64), this.milkMat);
    milk.rotation.x = -Math.PI / 2;
    milk.position.y = pb.max.y - 0.025;
    s.add(milk);

    // steam: taller and thicker than the ghee's, rising from the whole surface
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,252,246,0.6)');
    gr.addColorStop(0.5, 'rgba(255,250,240,0.2)');
    gr.addColorStop(1, 'rgba(255,248,236,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const st = new THREE.CanvasTexture(c);
    st.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0.5 }));
      s.add(sp);
      this.steam.push({ s: sp, phase: i / 10, x: ((i * 7) % 5 - 2) * 0.03, z: ((i * 3) % 5 - 2) * 0.03 });
    }

    // the bucket on the floor (the one that just poured), a ladle on a brass plate, dung cakes, a covered matka
    const place = (src: THREE.Object3D, height: number, x: number, z: number, rotY = 0) => {
      const o = src.clone(true);
      o.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true;
      });
      const b = new THREE.Box3().setFromObject(o);
      const k = height / (b.max.y - b.min.y);
      o.scale.multiplyScalar(k);
      const cc = b.getCenter(new THREE.Vector3()).multiplyScalar(k);
      o.position.set(-cc.x, -b.min.y * k, -cc.z);
      const grp = new THREE.Group();
      grp.add(o);
      grp.position.set(x, 0, z);
      grp.rotation.y = rotY;
      s.add(grp);
    };
    place(bucket, 0.35, -0.78, 0.2, 0.5);
    const plate = new THREE.Mesh(lathe([[0, 0], [0.12, 0], [0.15, 0.012], [0.155, 0.018], [0, 0.008]], 48), brass);
    plate.position.set(-0.42, 0, 0.5);
    plate.receiveShadow = true;
    s.add(plate);
    const ladleBowl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), woodM);
    ladleBowl.position.set(-0.47, 0.05, 0.5);
    const ladleStick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.32, 8), woodM);
    ladleStick.rotation.set(0, 0, Math.PI / 2 - 0.12);
    ladleStick.position.set(-0.3, 0.05, 0.52);
    ladleBowl.castShadow = ladleStick.castShadow = true;
    s.add(ladleBowl, ladleStick);
    const cakeM = new THREE.MeshStandardMaterial({ map: this.chulha.mudM.map, color: new THREE.Color(0.55, 0.4, 0.28), roughness: 1 });
    [
      [0.5, 0.3, 3],
      [0.72, 0.18, 2],
    ].forEach(([x, z, n]) => {
      for (let i = 0; i < n; i++) {
        const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.026, 20), cakeM);
        cake.position.set(x + (i % 2) * 0.012, 0.013 + i * 0.027, z);
        cake.rotation.y = i * 0.9;
        cake.castShadow = cake.receiveShadow = true;
        s.add(cake);
      }
    });
    const matka = coveredMatka(handi, t.weave, 2.2);
    matka.position.set(1.0, 0, -0.35);
    s.add(matka);

    this.solveCameras();
  }

  /** The opening camera puts the handi's mouth where the pour aims (MOUTH_BOX); the closing one leans in. */
  private solveCameras() {
    const aspect = 16 / 9;
    const hf = THREE.MathUtils.degToRad(HFOV);
    const vf = 2 * Math.atan(Math.tan(hf / 2) / aspect);
    // distance for the mouth (its outer lip, ~rim diameter) to be MOUTH_BOX.width of the box across
    const mouthW = this.rimR * 2;
    const dist = mouthW / (MOUTH_BOX.width * 2 * Math.tan(hf / 2));
    const elev = THREE.MathUtils.degToRad(ELEV_DEG);
    const M = this.mouth;
    const pos = new THREE.Vector3(M.x + dist * 0.12, M.y + Math.sin(elev) * dist, M.z + Math.cos(elev) * dist);
    const cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(vf), aspect, 0.02, 40);
    cam.position.copy(pos);
    const target = M.clone();
    const want = new THREE.Vector2(MOUTH_BOX.x * 2 - 1, 1 - MOUTH_BOX.y * 2);
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      cam.lookAt(target);
      cam.updateMatrixWorld();
      const ndc = M.clone().project(cam);
      const ex = want.x - ndc.x;
      const ey = want.y - ndc.y;
      right.setFromMatrixColumn(cam.matrixWorld, 0);
      up.setFromMatrixColumn(cam.matrixWorld, 1);
      // moving the target right moves the point left on screen
      target.addScaledVector(right, -ex * dist * Math.tan(hf / 2)).addScaledVector(up, -ey * dist * Math.tan(vf / 2));
    }
    this.from.pos.copy(pos);
    this.from.target.copy(target);
    // a slow push-in: three quarters of the way, a little higher, so the malai shows
    this.to.pos.copy(pos).sub(M).multiplyScalar(0.72).add(M);
    this.to.pos.y += 0.42; // rises to look down onto the malai
    this.to.target.copy(target).lerp(M, 0.35);
  }

  protected update(p: number, aspect: number) {
    // The camera holds still through the pour (p stays 0 during the intro), then leans in slowly.
    const t = p * p * (3 - 2 * p);
    this.milkMat.uniforms.uSkin.value = THREE.MathUtils.smoothstep(p, 0.1, 0.8);
    this.milkMat.uniforms.uT.value = p * 12;
    animateChulha(this.chulha, p);
    for (const st of this.steam) {
      const life = (st.phase + p * 2.5) % 1;
      st.s.position.set(st.x + Math.sin(life * 3 + st.phase * 11) * 0.06, this.mouth.y + 0.03 + life * 0.75, st.z);
      st.s.scale.setScalar(0.08 + life * 0.3);
      (st.s.material as THREE.SpriteMaterial).opacity = 0.26 * Math.sin(life * Math.PI);
    }
    const hf = THREE.MathUtils.degToRad(HFOV);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / (16 / 9)));
    this.camera.aspect = aspect;
    this.camera.near = 0.02;
    this.camera.far = 40;
    this.camera.position.copy(this.from.pos).lerp(this.to.pos, t);
    this.camera.lookAt(this.from.target.clone().lerp(this.to.target, t));
    this.camera.updateProjectionMatrix();
  }
}
