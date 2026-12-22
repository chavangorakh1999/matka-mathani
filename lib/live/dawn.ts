// Chapter 1, dawn, as a live 3D scene for the story stage (lib/story-live.ts): the open gaushala at
// sunrise, Gauri in front, two cows at the manger, hay and loose straw, matkas and the brass bucket,
// green fields, Gleditsia trees, misty hills and the rising sun. Built in Blender (scene "Ch1_Dawn"),
// rebuilt here. The camera pushes in from the shed to Gauri's face over the chapter.

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { LiveScene } from '../story-live';
import { DAWN } from './dawn-layout';
import { HERO } from '../hero-layout';

const H = '/hero/';
const D = '/live/dawn/';
const SKY_SUN_U = 0.6003; // where the sun is in sky.jpg (see VillageScene)

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class DawnScene extends LiveScene {
  private phone = typeof window !== 'undefined' && window.innerWidth < 768;
  private from = { pos: new THREE.Vector3(...DAWN.from.pos), target: new THREE.Vector3(...DAWN.from.target) };
  private to = { pos: new THREE.Vector3(...DAWN.to.pos), target: new THREE.Vector3(...DAWN.to.target) };
  private vfov: number;

  constructor() {
    super();
    // Framed for a 16:9 box; a 9:16 phone box keeps the same vertical view and crops the sides.
    this.vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(DAWN.hfovDeg) / 2) / (16 / 9)));
    // Graded warm and a little richer, to match the painted chapter 2 video it hands over to.
    this.exposure = 1.08;
    this.tint.setRGB(1.14, 0.98, 0.76);
    this.saturation = 1.18;
  }

  async init(renderer: THREE.WebGLRenderer, onProgress: (f: number) => void) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_u, loaded, total) => onProgress(Math.min(0.95, loaded / Math.max(1, total)));
    const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const tex = new THREE.TextureLoader(manager);
    const glb = (u: string) => gltf.loadAsync(u);
    const t = (u: string, srgb = true, gl = true) =>
      tex.loadAsync(u).then((x) => {
        x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        x.wrapS = x.wrapT = THREE.RepeatWrapping;
        x.flipY = !gl;
        x.anisotropy = 4;
        return x;
      });
    const [shed, hay, gauri, handi, bucket, sky, env, tiles, tilesN, wood, woodN, plaster, plasterN, mud, mudN, grass, straw, ...cards] = await Promise.all([
      glb(`${D}shed.glb`),
      glb(`${D}hay.glb`),
      glb('/models/gauri.glb'),
      glb('/models/clay-handi.glb'),
      glb('/models/brass-bucket.glb'),
      tex.loadAsync(`${H}sky.jpg`),
      new RGBELoader(manager).loadAsync(`${H}sky_env.hdr`),
      t(`${H}tiles.webp`),
      t(`${H}tiles_n.webp`, false),
      t(`${H}wood.webp`),
      t(`${H}wood_n.webp`, false),
      t(`${H}plaster.webp`),
      t(`${H}plaster_n.webp`, false),
      t(`${H}mud.webp`, true, false),
      t(`${H}mud_n.webp`, false, false),
      t(`${H}grass.webp`, true, false),
      t(`${D}straw.webp`),
      ...['v01', 'v02', 'v05', 'v06'].map((v) => tex.loadAsync(`${H}tree_${v}.webp`)),
    ]);
    this.build({ shed, hay, gauri, handi, bucket, sky, env, tiles, tilesN, wood, woodN, plaster, plasterN, mud, mudN, grass, straw, cards: { v01: cards[0], v02: cards[1], v05: cards[2], v06: cards[3] } });
    this.update(0, 16 / 9);
    await this.warm(renderer);
    onProgress(1);
  }

  private build(a: {
    shed: GLTF; hay: GLTF; gauri: GLTF; handi: GLTF; bucket: GLTF; sky: THREE.Texture; env: THREE.DataTexture;
    tiles: THREE.Texture; tilesN: THREE.Texture; wood: THREE.Texture; woodN: THREE.Texture; plaster: THREE.Texture; plasterN: THREE.Texture;
    mud: THREE.Texture; mudN: THREE.Texture; grass: THREE.Texture; straw: THREE.Texture; cards: Record<string, THREE.Texture>;
  }) {
    const s = this.scene;
    const sun = new THREE.Vector3(...DAWN.sunDir).normalize();
    // Sky: the same sunrise photo as the hero, turned so its glow sits behind this chapter's sun.
    a.sky.mapping = THREE.EquirectangularReflectionMapping;
    a.sky.colorSpace = THREE.SRGBColorSpace;
    a.env.mapping = THREE.EquirectangularReflectionMapping;
    const rot = Math.atan2(sun.z, sun.x) - (SKY_SUN_U - 0.5) * Math.PI * 2;
    s.background = a.sky;
    s.environment = a.env;
    s.backgroundRotation.set(0, rot, 0);
    s.environmentRotation.set(0, rot, 0);
    s.backgroundIntensity = 0.8;
    s.environmentIntensity = 0.4;
    s.fog = new THREE.Fog('#d9c4a2', 30, 260);

    // Light: the low sun behind the shed (casts the shadows), a warm key from the front left, sky fill.
    const sunL = new THREE.DirectionalLight('#ffb070', 2.6);
    sunL.position.copy(sun).multiplyScalar(40);
    sunL.castShadow = true;
    sunL.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
    Object.assign(sunL.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 90 });
    sunL.shadow.bias = -0.0004;
    sunL.shadow.normalBias = 0.04;
    s.add(sunL, sunL.target);
    const key = new THREE.DirectionalLight('#ffcf9a', 1.7);
    key.position.fromArray(DAWN.keyDir).multiplyScalar(30);
    s.add(key, key.target);
    s.add(new THREE.HemisphereLight('#ffd6a8', '#5a4428', 0.45));

    // The rising sun: a soft glow sprite on the sun's line, above the hills.
    s.add(this.sunSprite(sun));

    // Ground: the packed mud yard, green fields beyond, two ranges of misty hills.
    const mud = a.mud.clone();
    const mudN = a.mudN.clone();
    for (const x of [mud, mudN]) {
      x.repeat.set(35, 35);
      x.needsUpdate = true;
    }
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: mud, normalMap: mudN, color: new THREE.Color(1.35, 1.1, 0.82), roughness: 1 }));
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0, -10);
    yard.receiveShadow = true;
    const grass = a.grass.clone();
    grass.repeat.set(100, 100);
    grass.needsUpdate = true;
    const fields = new THREE.Mesh(new THREE.PlaneGeometry(320, 300), new THREE.MeshStandardMaterial({ map: grass, color: new THREE.Color(0.42, 0.8, 0.2), roughness: 1, metalness: 0 }));
    fields.rotation.x = -Math.PI / 2;
    fields.position.set(0, 0.01, -159);
    fields.receiveShadow = true;
    s.add(yard, fields, this.ridge(-260, 22, '#a3a796', 1.3), this.ridge(-380, 40, '#cdc4b6', 4.1));

    // The shed and hay, materials matched by the names they had in Blender.
    const mats: Record<string, THREE.Material> = {
      web_house_rough_wood: new THREE.MeshStandardMaterial({ map: a.wood, normalMap: a.woodN, color: new THREE.Color(0.85, 0.74, 0.62), roughness: 0.9 }),
      web_house_plinth_mud: new THREE.MeshStandardMaterial({ map: mud, color: new THREE.Color(1.3, 1.05, 0.78), roughness: 1 }),
      web_house_clay_tiles: new THREE.MeshStandardMaterial({ map: a.tiles, normalMap: a.tilesN, color: new THREE.Color(1.35, 0.95, 0.75), roughness: 0.85 }),
      web_house_mud_plaster: new THREE.MeshStandardMaterial({ map: a.plaster, normalMap: a.plasterN, color: new THREE.Color(0.96, 0.78, 0.6), roughness: 0.95 }),
      web_house_lime_band: new THREE.MeshStandardMaterial({ map: a.plaster, color: '#f1e9da', roughness: 0.9 }),
      web_ch1_straw: new THREE.MeshStandardMaterial({ map: a.straw, color: new THREE.Color(2.1, 1.6, 0.85), roughness: 0.95, side: THREE.DoubleSide }),
    };
    for (const g of [a.shed, a.hay]) {
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.material = mats[(m.material as THREE.Material).name] ?? mats.web_house_mud_plaster;
        m.castShadow = m.receiveShadow = true;
      });
      s.add(g.scene);
    }

    // Loose straw: thin strips on the floor and over the hay piles.
    s.add(this.straw(a.hay.scene));

    // Cows: Gauri in front, two more at the manger (copies of her until more cow models exist).
    DAWN.cows.forEach(([x, z, r]) => s.add(this.placed(a.gauri.scene, x, z, r, 2.2)));
    DAWN.matkas.forEach(([x, z, r, k]) => s.add(this.placed(a.handi.scene, x, z, r, undefined, k)));
    s.add(this.placed(a.bucket.scene, DAWN.bucket[0], DAWN.bucket[1], DAWN.bucket[2]));

    // Trees: the Gleditsia cut-outs from the hero, facing the camera's starting point.
    const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const cardMat: Record<string, THREE.MeshBasicMaterial> = {};
    for (const [v, tx] of Object.entries(a.cards)) {
      tx.colorSpace = THREE.SRGBColorSpace;
      cardMat[v] = new THREE.MeshBasicMaterial({ map: tx, alphaTest: 0.5, color: new THREE.Color(0.8, 0.95, 0.72) });
    }
    const c0 = this.from.pos;
    for (const [v, x, z, k] of DAWN.trees) {
      const [w, h] = HERO.cards[v];
      const m = new THREE.Mesh(plane, cardMat[v] ?? cardMat.v02);
      m.scale.set(w * k, h * k, 1);
      m.position.set(x, -0.02 * h * k, z);
      m.rotation.y = Math.atan2(c0.x - x, c0.z - z);
      s.add(m);
    }
  }

  private placed(src: THREE.Object3D, x: number, z: number, rotY: number, length?: number, k = 1) {
    const s = src.clone(true);
    s.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    const box = new THREE.Box3().setFromObject(s);
    const scale = length ? length / (box.max.x - box.min.x) : k;
    s.scale.multiplyScalar(scale);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(scale);
    s.position.set(-c.x, -box.min.y * scale, -c.z);
    const g = new THREE.Group();
    g.add(s);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    return g;
  }

  private straw(hay: THREE.Object3D) {
    // Wider than real straw (6 mm strips vanish below a pixel when rasterised, unlike in Cycles).
    const geo = new THREE.PlaneGeometry(0.16, 0.02).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#dcb462', roughness: 0.75, side: THREE.DoubleSide });
    const floorN = this.phone ? 4500 : 12000;
    const hayN = this.phone ? 4000 : 11000;
    const im = new THREE.InstancedMesh(geo, mat, floorN + hayN);
    im.receiveShadow = true;
    const r = rng(11);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qs = new THREE.Quaternion();
    const e = new THREE.Euler();
    const up = new THREE.Vector3(0, 1, 0);
    const col = new THREE.Color();
    let i = 0;
    const put = (p: THREE.Vector3, n: THREE.Vector3, len: number) => {
      q.setFromUnitVectors(up, n);
      qs.setFromAxisAngle(up, r() * Math.PI * 2);
      q.multiply(qs);
      e.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4);
      q.multiply(new THREE.Quaternion().setFromEuler(e));
      m4.compose(p, q, new THREE.Vector3(len, 1, 1));
      im.setMatrixAt(i, m4);
      const v = 0.7 + r() * 0.5;
      col.setRGB(v, v * (0.92 + r() * 0.1), v * (0.75 + r() * 0.2));
      im.setColorAt(i, col);
      i++;
    };
    // Floor: thicker under and in front of the shed, patchy with a cheap noise.
    while (i < floorN) {
      const x = -7 + r() * 14;
      const z = -5.5 + r() * 10.5;
      const patch = 0.5 + 0.5 * Math.sin(x * 1.3 + Math.sin(z * 0.9) * 2) * Math.cos(z * 1.1 - x * 0.4);
      if (r() > 0.25 + 0.75 * patch) continue;
      put(new THREE.Vector3(x, 0.004 + r() * 0.006, z), up, 0.7 + r() * 0.8);
    }
    // Hay piles: straw over their surfaces, lying along them.
    hay.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    hay.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (const mesh of meshes) {
      // The model is quantised (positions stored as normalised integers): copy to floats first, or
      // moving it to world space clamps every coordinate to -1..1.
      const g = new THREE.BufferGeometry();
      for (const name of ['position', 'normal'] as const) {
        const src = mesh.geometry.getAttribute(name);
        if (!src) continue;
        const arr = new Float32Array(src.count * 3);
        for (let k = 0; k < src.count; k++) arr.set([src.getX(k), src.getY(k), src.getZ(k)], k * 3);
        g.setAttribute(name, new THREE.BufferAttribute(arr, 3));
      }
      if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
      g.applyMatrix4(mesh.matrixWorld);
      const sampler = new MeshSurfaceSampler(new THREE.Mesh(g)).build();
      const end = Math.min(floorN + hayN, i + Math.ceil(hayN / meshes.length));
      while (i < end) {
        sampler.sample(p, n);
        // The exported piles' faces point inward: take the upward side, and skip the steep underside.
        if (n.y < 0) n.negate();
        if (n.y < 0.15) continue;
        put(p.clone().addScaledVector(n, 0.01), n.clone(), 0.6 + r() * 0.8);
      }
      g.dispose();
    }
    im.count = i;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  }

  private ridge(z: number, hmax: number, color: string, seed: number) {
    const pos: number[] = [];
    const idx: number[] = [];
    const n = 101;
    for (let i = 0; i < n; i++) {
      const x = -500 + i * 10;
      const h = hmax * (0.55 + 0.3 * Math.sin(x * 0.011 + seed) + 0.15 * Math.sin(x * 0.037 + seed * 3)) * (0.7 + 0.3 * Math.cos(x * 0.006 + seed));
      pos.push(x, Math.max(h, 2), z + Math.sin(x * 0.02 + seed) * 20, x, -1, z);
      if (i) idx.push((i - 1) * 2 + 1, i * 2 + 1, i * 2, (i - 1) * 2 + 1, i * 2, (i - 1) * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide }));
  }

  private sunSprite(dir: THREE.Vector3) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,246,220,1)');
    grad.addColorStop(0.09, 'rgba(255,226,170,1)');
    grad.addColorStop(0.13, 'rgba(255,190,120,0.7)');
    grad.addColorStop(0.4, 'rgba(255,150,80,0.22)');
    grad.addColorStop(1, 'rgba(255,140,70,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: new THREE.Color(2.2, 2, 1.8), fog: false, depthWrite: false, transparent: true }));
    sp.position.copy(dir).multiplyScalar(560);
    sp.scale.setScalar(170);
    return sp;
  }

  protected update(p: number, aspect: number) {
    const t = p * p * (3 - 2 * p);
    const pos = this.from.pos.clone().lerp(this.to.pos, t);
    const target = this.from.target.clone().lerp(this.to.target, t);
    this.camera.fov = this.vfov;
    this.camera.aspect = aspect;
    this.camera.position.copy(pos);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }
}
