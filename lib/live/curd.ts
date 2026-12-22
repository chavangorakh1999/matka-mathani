// Chapter 4, setting the curd, as a live 3D scene for the story stage (lib/story-live.ts): a kitchen
// corner at night. The matka sits on a woven ring under a muslin cloth tied with string, a brass katori
// of yesterday's curd beside it, a diya burning; moonlight comes through the barred window and stripes
// the floor. Over the chapter the window turns from moonlight to dawn and the camera eases in.
// Built in code from the hero's textures and the site's models (no people, as in the video).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LiveScene } from '../story-live';
import { buildKitchen, lathe, loadKitchenTextures, type KitchenTextures } from './kitchen';

const MATKA_SCALE = 3.0; // the real-size handi (180 mm) scaled up to a big curd matka (~54 cm)


/** Copies a mesh's (possibly quantised) positions to floats in world space. */
function worldPositions(mesh: THREE.Mesh) {
  const src = mesh.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const out: THREE.Vector3[] = [];
  mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < src.count; i++) out.push(v.set(src.getX(i), src.getY(i), src.getZ(i)).applyMatrix4(mesh.matrixWorld).clone());
  return out;
}

export class CurdScene extends LiveScene {
  private phone = typeof window !== 'undefined' && window.innerWidth < 768;
  private moon!: THREE.DirectionalLight;
  private skyMat!: THREE.ShaderMaterial;
  private ambient!: THREE.HemisphereLight;
  private diya!: THREE.PointLight;
  private flame!: THREE.Mesh;
  // Wide on the corner (window top left, shelf above), easing in toward the matka.
  private from = { pos: new THREE.Vector3(0.05, 1.15, 3.45), target: new THREE.Vector3(-0.15, 0.9, -0.5) };
  // A gentle push-in that keeps the window (and its dawn) in frame.
  private to = { pos: new THREE.Vector3(-0.04, 1.02, 2.95), target: new THREE.Vector3(-0.2, 0.74, -0.45) };

  constructor() {
    super();
    this.exposure = 1.1;
    this.tint.setRGB(1.08, 0.97, 0.86);
    this.saturation = 1.06;
  }

  async init(renderer: THREE.WebGLRenderer, onProgress: (f: number) => void) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, l, t) => onProgress(Math.min(0.95, l / Math.max(1, t)));
    const tl = new THREE.TextureLoader(manager);
    const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const [handi, t] = await Promise.all([gltf.loadAsync('/models/clay-handi.glb'), loadKitchenTextures(tl)]);
    this.build(handi.scene, t);
    this.update(0, 16 / 9);
    await this.warm(renderer);
    onProgress(1);
  }

  private build(handi: THREE.Object3D, t: KitchenTextures) {
    const s = this.scene;
    s.background = new THREE.Color('#120c08');

    // --- light: moonlight through the window (casts the bar shadows), the diya, a faint night fill
    this.ambient = new THREE.HemisphereLight('#4a5a90', '#3a2416', 0.6);
    s.add(this.ambient);
    this.moon = new THREE.DirectionalLight('#9bb0ff', 1.4);
    this.moon.position.set(-3.2, 3.4, -4.5);
    this.moon.target.position.set(0.4, 0, 0.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
    Object.assign(this.moon.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
    this.moon.shadow.bias = -0.0005;
    this.moon.shadow.normalBias = 0.02;
    s.add(this.moon, this.moon.target);
    this.diya = new THREE.PointLight('#ffad5a', 5, 5, 1.4);
    this.diya.position.set(0.6, 0.2, 0.28);
    s.add(this.diya);
    // The room's own warm glow (the diya bouncing off the plaster), so the cloth and the pot's front read.
    const bounce = new THREE.PointLight('#ff9a5a', 1.6, 6, 1.2);
    bounce.position.set(0.4, 1.3, 1.6);
    s.add(bounce);

    // --- the room (shared with chapter 6)
    const { brass, skyMat } = buildKitchen(s, t);
    this.skyMat = skyMat;

    // --- the matka on its woven ring, under muslin tied with string
    const pot = handi.clone(true);
    pot.scale.multiplyScalar(MATKA_SCALE);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 64), new THREE.MeshStandardMaterial({ map: t.weave, color: '#c8a066', roughness: 1 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    ring.castShadow = ring.receiveShadow = true;
    const holder = new THREE.Group();
    holder.add(pot);
    s.add(holder, ring);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pot);
    pot.position.y += 0.05 - box.min.y;
    pot.position.x -= (box.min.x + box.max.x) / 2;
    pot.position.z -= (box.min.z + box.max.z) / 2;
    pot.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      // the clay a little warmer and deeper, as a big curd matka
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color = new THREE.Color(0.9, 0.72, 0.64);
      m.material = mat;
    });
    holder.updateMatrixWorld(true);
    // measure the pot's outline (outer radius by height), then fit the cloth over its shoulder
    const pts: THREE.Vector3[] = [];
    pot.traverse((o) => (o as THREE.Mesh).isMesh && pts.push(...worldPositions(o as THREE.Mesh)));
    const pb = new THREE.Box3().setFromPoints(pts);
    const bins = 48;
    const rad = new Array(bins).fill(0);
    for (const p of pts) {
      const b = Math.min(bins - 1, Math.floor(((p.y - pb.min.y) / (pb.max.y - pb.min.y)) * bins));
      rad[b] = Math.max(rad[b], Math.hypot(p.x, p.z));
    }
    const outer = (f: number) => rad[Math.max(0, Math.min(bins - 1, Math.round(f * (bins - 1))))];
    const top = pb.max.y;
    const hgt = pb.max.y - pb.min.y;
    const yAt = (f: number) => pb.min.y + f * hgt;
    const cloth: [number, number][] = [
      [0, top + 0.03],
      [outer(0.99) * 0.55, top + 0.026],
      [outer(0.99) * 0.9, top + 0.014],
      [outer(0.99) + 0.012, top],
    ];
    for (let i = 1; i <= 9; i++) {
      const f = 0.99 - i * 0.033;
      const flare = Math.max(0, i - 5) * 0.012;
      cloth.push([outer(f) + 0.01 + flare, yAt(f)]);
    }
    const cg = lathe(cloth, 140);
    const pos = cg.getAttribute('position');
    const v = new THREE.Vector3();
    const sy = yAt(0.9);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const below = Math.max(0, (sy - v.y) / (0.06 * hgt));
      if (below <= 0) continue;
      const a = Math.atan2(v.z, v.x);
      const k = Math.min(1, below);
      const f = 1.03 + k * (0.032 * Math.sin(a * 13) + 0.016 * Math.sin(a * 5 + 1.3));
      pos.setXYZ(i, v.x * f, v.y - k * 0.012 * (1 + Math.sin(a * 9)), v.z * f);
    }
    cg.computeVertexNormals();
    const muslin = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#f3ecdd', roughness: 1, side: THREE.DoubleSide }));
    muslin.castShadow = muslin.receiveShadow = true;
    s.add(muslin);
    const string = new THREE.Mesh(new THREE.TorusGeometry(outer(0.9) + 0.012, 0.005, 6, 96), new THREE.MeshStandardMaterial({ color: '#b08454', roughness: 0.9 }));
    string.rotation.x = Math.PI / 2;
    string.position.y = sy;
    s.add(string);
    // the bow at the front
    for (const sgn of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 24), string.material);
      loop.position.set(sgn * 0.024, sy + 0.004, outer(0.9) + 0.016);
      loop.rotation.set(0, 0, sgn * 0.6);
      s.add(loop);
    }

    // --- the katori of starter curd with a spoon, and the diya
    const katori = new THREE.Mesh(lathe([[0, 0], [0.05, 0], [0.085, 0.035], [0.1, 0.07], [0.098, 0.075], [0.08, 0.04], [0, 0.03]], 64), brass);
    katori.position.set(-0.52, 0, 0.32);
    katori.castShadow = true;
    const curd = new THREE.Mesh(new THREE.CircleGeometry(0.086, 40), new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.6 }));
    curd.rotation.x = -Math.PI / 2;
    curd.position.set(-0.52, 0.06, 0.32);
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), brass);
    spoon.position.set(-0.47, 0.12, 0.29);
    spoon.rotation.set(0.2, 0, -0.75);
    s.add(katori, curd, spoon);
    const clay = new THREE.MeshStandardMaterial({ color: '#a8542c', roughness: 0.9 });
    const lamp = new THREE.Mesh(lathe([[0, 0], [0.04, 0], [0.06, 0.03], [0.075, 0.05], [0.07, 0.052], [0.04, 0.035], [0, 0.03]], 48), clay);
    lamp.position.set(0.6, 0, 0.28);
    lamp.castShadow = true;
    s.add(lamp);
    this.flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 16, 12).scale(1, 2.6, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 0.9), toneMapped: false }),
    );
    this.flame.position.set(0.6, 0.085, 0.28);
    s.add(this.flame);
    const glowC = document.createElement('canvas');
    glowC.width = glowC.height = 128;
    const gg = glowC.getContext('2d')!;
    const gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,200,120,0.9)');
    gr.addColorStop(0.3, 'rgba(255,150,60,0.25)');
    gr.addColorStop(1, 'rgba(255,120,40,0)');
    gg.fillStyle = gr;
    gg.fillRect(0, 0, 128, 128);
    const glowT = new THREE.CanvasTexture(glowC);
    glowT.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(2.2, 1.6, 1.1), depthWrite: false, transparent: true }));
    glow.position.copy(this.flame.position);
    glow.scale.setScalar(0.32);
    s.add(glow);
  }

  protected update(p: number, aspect: number) {
    const t = p * p * (3 - 2 * p);
    // Dawn comes in the last part of the chapter, like the video.
    const dawn = THREE.MathUtils.smoothstep(p, 0.55, 1);
    this.skyMat.uniforms.uDawn.value = dawn;
    this.moon.color.set('#9bb0ff').lerp(new THREE.Color('#ffc28a'), dawn);
    this.moon.intensity = 1.4 + dawn * 1.2;
    this.ambient.color.set('#3b4a78').lerp(new THREE.Color('#d9b08a'), dawn);
    this.ambient.intensity = 0.35 + dawn * 0.3;
    // the flame leans a touch with the scroll, never on its own
    this.flame.rotation.z = Math.sin(p * 40) * 0.08;
    const pos = this.from.pos.clone().lerp(this.to.pos, t);
    const target = this.from.target.clone().lerp(this.to.target, t);
    // Framed for 16:9 (50 degrees across); a 9:16 phone box keeps the vertical view and crops.
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(60) / 2) / (16 / 9)));
    this.camera.aspect = aspect;
    this.camera.near = 0.02;
    this.camera.far = 40;
    this.camera.position.copy(pos);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }
}
