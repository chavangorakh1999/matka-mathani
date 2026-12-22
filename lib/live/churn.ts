// Chapter 5, the bilona churn, as a live 3D scene for the story stage (lib/story-live.ts): the kitchen
// corner by morning (lib/live/kitchen.ts). A big open clay matka of curd; the wooden mathani stands in
// it, held upright by a rope loop to a wooden post, with the churning rope wound round its shaft. The
// mathani turns back and forth with the scroll (never on its own) and white makkhan gathers on the
// curd. The rope's two ends run out of frame to the left, where the video's hands pull them; the hands
// come in later as rigged models (docs/model-prompts.md, "hands-churning"), so no people are drawn yet.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LiveScene } from '../story-live';
import { buildKitchen, loadKitchenTextures, mutedMaterial, worldPositions, type KitchenTextures } from './kitchen';

const MATKA_SCALE = 2.6; // the real-size handi (180 mm tall) as a bilona matka (~47 cm)
const MATHANI_H = 1.05; // metres, carved head at the bottom
const TURNS = 7; // back-and-forth strokes over the chapter

/** A twisted-rope texture: diagonal strands, so the rope visibly runs as it is pulled. */
function ropeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 16;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8c39a';
  g.fillRect(0, 0, 64, 16);
  g.strokeStyle = 'rgba(120,92,56,0.55)';
  g.lineWidth = 3;
  for (let x = -16; x < 80; x += 8) {
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x + 16, 0);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export class ChurnScene extends LiveScene {
  private phone = typeof window !== 'undefined' && window.innerWidth < 768;
  private spinner = new THREE.Group(); // the mathani and the rope coiled on it, turning about the shaft
  private curdMat!: THREE.ShaderMaterial;
  private ropeTex!: THREE.Texture;
  private pullTex!: THREE.Texture;
  // Nearly level, as in the video: the post stands upright, the mathani's top and the window show.
  private from = { pos: new THREE.Vector3(0.3, 0.98, 2.45), target: new THREE.Vector3(0.18, 0.76, 0) };
  // ...then rises and leans in to look down into the curd, where the makkhan gathers.
  private to = { pos: new THREE.Vector3(0.12, 1.32, 1.5), target: new THREE.Vector3(0.04, 0.46, 0) };

  constructor() {
    super();
    this.exposure = 1.2;
    this.tint.setRGB(1.04, 0.96, 0.82);
    this.saturation = 1.06;
  }

  async init(renderer: THREE.WebGLRenderer, onProgress: (f: number) => void) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, l, t) => onProgress(Math.min(0.95, l / Math.max(1, t)));
    const tl = new THREE.TextureLoader(manager);
    const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const [handi, mathani, bucket, t] = await Promise.all([
      gltf.loadAsync('/models/clay-handi.glb'),
      gltf.loadAsync('/models/mathani.glb'),
      gltf.loadAsync('/models/brass-bucket.glb'),
      loadKitchenTextures(tl),
    ]);
    this.build(t, handi.scene, mathani.scene, bucket.scene);
    this.update(0, 16 / 9);
    await this.warm(renderer);
    onProgress(1);
  }

  private build(t: KitchenTextures, handi: THREE.Object3D, mathani: THREE.Object3D, bucket: THREE.Object3D) {
    const s = this.scene;
    s.background = new THREE.Color('#1a0f08');
    const { skyMat, plaster, woodM } = buildKitchen(s, t, { drop: 0.3 });
    skyMat.uniforms.uDawn.value = 1;
    plaster.color.setRGB(0.98, 0.7, 0.5); // the morning plaster, as in chapter 6

    // light: morning sun through the window (casts), a warm room fill, a sky fill
    s.add(new THREE.HemisphereLight('#ffe2b8', '#7a4a28', 1.25));
    const sun = new THREE.DirectionalLight('#ffc98e', 3.4);
    sun.position.set(-3.4, 3.2, -4.2);
    sun.target.position.set(0.2, 0, 0.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 12 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
    const room = new THREE.PointLight('#ffc488', 3.5, 6, 1.1);
    room.position.set(-0.3, 1.4, 1.7);
    s.add(room);

    // the open matka, tinted to a used terracotta
    const pot = handi.clone(true);
    pot.scale.multiplyScalar(MATKA_SCALE);
    pot.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      m.material = mutedMaterial(m.material as THREE.Material, [0.62, 0.52, 0.46], 0.5);
    });
    s.add(pot);
    pot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pot);
    pot.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    pot.updateMatrixWorld(true);
    const pts: THREE.Vector3[] = [];
    pot.traverse((o) => (o as THREE.Mesh).isMesh && pts.push(...worldPositions(o as THREE.Mesh)));
    const pb = new THREE.Box3().setFromPoints(pts);
    let rimR = 0;
    for (const p of pts) if (p.y > pb.max.y - 0.015) rimR = Math.max(rimR, Math.hypot(p.x, p.z));
    const rimY = pb.max.y;

    // the curd: churned white, makkhan gathering in lumps toward the shaft as the chapter plays
    this.curdMat = new THREE.ShaderMaterial({
      uniforms: { uButter: { value: 0 }, uAngle: { value: 0 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy / ${(rimR * 0.82).toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uButter; uniform float uAngle; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          float r = length(vP);
          float a = atan(vP.y, vP.x) + uAngle * (1.2 - r); // the surface swirls with the mathani, faster near it
          vec2 q = vec2(cos(a), sin(a)) * r;
          vec3 curd = vec3(0.74, 0.74, 0.69); // churned curd thinning to chaas: greyer, wet
          vec3 c = curd * (0.9 + 0.1 * n(q * 9.0));
          // makkhan: soft pale-yellow lumps, more and nearer the shaft as uButter rises
          float lump = n(q * 7.0 + 4.0) * 0.6 + n(q * 15.0) * 0.4;
          float near = 1.0 - smoothstep(0.2, 0.95, r);
          float b = smoothstep(0.7 - uButter * 0.14, 0.76 - uButter * 0.12, lump + near * uButter * 0.12) * smoothstep(0.0, 0.15, uButter);
          vec3 butter = vec3(1.0, 0.95, 0.8) * (0.9 + 0.1 * n(q * 22.0));
          c = mix(c, butter, b);
          // each lump: lit on top, a soft shadow on its lower edge where it sits in the chaas
          float edge = smoothstep(0.0, 0.25, b) * (1.0 - smoothstep(0.25, 0.7, b));
          c *= 1.0 - 0.28 * edge;
          c = mix(c, vec3(1.0), 0.25 * smoothstep(0.85, 1.0, r) * step(0.8, n(q * 30.0))); // froth at the wall
          c *= 1.0 - 0.2 * smoothstep(0.82, 1.0, r); // the rim's shadow
          gl_FragColor = vec4(c * 0.82, 1.0); // unlit: keep it under white so the grade doesn't wash it out
        }`,
    });
    const curd = new THREE.Mesh(new THREE.CircleGeometry(rimR * 0.82, 64), this.curdMat);
    curd.rotation.x = -Math.PI / 2;
    curd.position.y = rimY - 0.05;
    s.add(curd);

    // the mathani, standing in the curd, its axis at the pot's centre
    const m = mathani.clone(true);
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.material = mutedMaterial(mesh.material as THREE.Material, [0.8, 0.66, 0.54], 0.45); // seasoned wood, not bright orange
    });
    const mb = new THREE.Box3().setFromObject(m);
    const k = MATHANI_H / (mb.max.y - mb.min.y);
    m.scale.multiplyScalar(k);
    const mc = mb.getCenter(new THREE.Vector3()).multiplyScalar(k);
    m.position.set(-mc.x, -mb.min.y * k, -mc.z);
    this.spinner.add(m);
    this.spinner.position.set(0, 0.1, 0); // the carved head rests near the bottom of the pot
    s.add(this.spinner);
    const shaftR = 0.028;

    // rope: the churning rope coiled round the shaft (turns with it), its two ends out to the left
    this.ropeTex = ropeTexture();
    this.ropeTex.repeat.set(1, 1);
    const coilM = new THREE.MeshStandardMaterial({ map: this.ropeTex, roughness: 0.95 });
    const coilY = rimY + 0.2;
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(shaftR + 0.008, 0.008, 8, 28), coilM);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = coilY - this.spinner.position.y + (i - 1.5) * 0.016;
      coil.castShadow = true;
      this.spinner.add(coil);
    }
    this.pullTex = ropeTexture();
    this.pullTex.repeat.set(40, 1);
    const pullM = new THREE.MeshStandardMaterial({ map: this.pullTex, roughness: 0.95 });
    const pull = (y: number, z: number, end: THREE.Vector3) => {
      const a = new THREE.Vector3(-shaftR, y, z);
      const mid = a.clone().lerp(end, 0.5);
      mid.y -= 0.03; // a little sag
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, end]), 40, 0.008, 8), pullM);
      tube.castShadow = true;
      s.add(tube);
    };
    pull(coilY + 0.02, 0.012, new THREE.Vector3(-1.5, coilY + 0.1, 0.75));
    pull(coilY - 0.02, -0.012, new THREE.Vector3(-1.5, coilY - 0.12, 0.95));

    // the wooden post to the right, with the holding rope: a coil round the post, a line to a loop on the shaft
    const postX = rimR + 0.32;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.6, 16), woodM);
    post.position.set(postX, 1.3, -0.08);
    post.castShadow = post.receiveShadow = true;
    s.add(post);
    const holdY = MATHANI_H * 0.86 + this.spinner.position.y;
    const holdM = new THREE.MeshStandardMaterial({ map: ropeTexture(), roughness: 0.95 });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 28), holdM);
      c.rotation.x = Math.PI / 2;
      c.position.set(postX, holdY + 0.03 + (i - 1.5) * 0.022, -0.08);
      c.castShadow = true;
      s.add(c);
    }
    const loop = new THREE.Mesh(new THREE.TorusGeometry(shaftR + 0.014, 0.01, 8, 28), holdM);
    loop.rotation.x = Math.PI / 2;
    loop.position.set(0, holdY, 0);
    s.add(loop);
    for (const dz of [-0.02, 0.02]) {
      const a = new THREE.Vector3(shaftR + 0.014, holdY, dz);
      const b = new THREE.Vector3(postX - 0.065, holdY + 0.03, -0.08 + dz);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 4, 0.009, 8), holdM);
      tube.castShadow = true;
      s.add(tube);
    }

    // the brass bucket behind the post, on the floor
    const bk = bucket.clone(true);
    bk.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    const bb = new THREE.Box3().setFromObject(bk);
    const bkK = 0.35 / (bb.max.y - bb.min.y);
    bk.scale.multiplyScalar(bkK);
    const bc = bb.getCenter(new THREE.Vector3()).multiplyScalar(bkK);
    bk.position.set(postX + 0.42 - bc.x, -bb.min.y * bkK, -0.45 - bc.z);
    bk.rotation.y = -0.4;
    s.add(bk);
  }

  protected update(p: number, aspect: number) {
    // Back and forth: each stroke turns the mathani about one and a half turns one way, then back.
    const stroke = Math.sin(p * Math.PI * 2 * TURNS);
    const angle = stroke * 4.2;
    this.spinner.rotation.y = angle;
    // the pulled ends run in and out as the coil winds and unwinds
    this.pullTex.offset.x = -angle * 0.4;
    this.curdMat.uniforms.uAngle.value = angle * 0.35;
    this.curdMat.uniforms.uButter.value = 0.15 + 0.85 * THREE.MathUtils.smoothstep(p, 0.0, 0.75);

    const t = p * p * (3 - 2 * p);
    const hf = THREE.MathUtils.degToRad(58);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / (16 / 9)));
    this.camera.aspect = aspect;
    this.camera.near = 0.02;
    this.camera.far = 40;
    this.camera.position.copy(this.from.pos).lerp(this.to.pos, t);
    this.camera.lookAt(this.from.target.clone().lerp(this.to.target, t));
    this.camera.updateProjectionMatrix();
  }
}
