// A real 3D hand-off drawn in the story's WebGL canvas, on top of the chapter frames: the brass
// bucket (public/models/brass-bucket.glb, real size in metres) swings in, tips, and pours a stream of
// milk into the handi of chapter 3's first frame, with splash drops and a ripple, then swings away as
// the boil begins. The handi's mouth is given in the frame's coordinates; it is converted to the
// screen each frame, so the pour lands in the pot at any window size. Scale comes from real sizes:
// the handi mouth is 170 mm across, the bucket rim 230 mm.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBounce = (x: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};

const LID_URL = '/models/clay-handi-lid.glb';
const CROWN_URL = '/models/milk-crown-splash.glb';
const LID_M = 0.215; // lid diameter, metres: covers the painted handi's rim
const CROWN_M = 0.09; // crown splash width, metres (its pool stays inside the pot)
// Share of the intro: the pour runs first, then the lid.
const POUR_END = 0.68;

/** Loads a model, centres it on x/z with its base at y = 0, and reports its width in model units. */
function normalise(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -box.min.y, -c.z);
  const holder = new THREE.Group();
  holder.add(root);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.frustumCulled = false;
  });
  return { holder, width: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) };
}

/** A soft round puff texture for steam. */
function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,252,246,0.55)');
  grad.addColorStop(0.45, 'rgba(255,250,240,0.22)');
  grad.addColorStop(1, 'rgba(255,250,240,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const PUFFS = 14;

// The painted handi's rim reads wider than its 170 mm opening; 0.2 m keeps the bucket in proportion.
const MOUTH_M = 0.2;
const DROPS = 160;
const RIM_R = 0.105; // inner rim radius of the bucket, metres

export type PourTarget = {
  /** Handi mouth centre on screen, px from top-left. */
  x: number;
  y: number;
  /** Handi mouth width on screen, px. */
  width: number;
};

/**
 * A tube along `curve` whose radius follows `radius(u)`, flattened sideways by `flat` (a pour from a
 * wide lip is a ribbon at the top before it rounds up).
 */
function taperedTube(curve: THREE.Curve<THREE.Vector3>, seg: number, radial: number, radius: (u: number) => number, flat: number) {
  const frames = curve.computeFrenetFrames(seg, false);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    curve.getPointAt(u, p);
    const r = radius(u);
    const widen = 1 + (flat - 1) * (1 - u) * (1 - u);
    for (let j = 0; j <= radial; j++) {
      // Same orientation as THREE.TubeGeometry (sin on the normal, cos on the binormal) so faces point out.
      const v = (j / radial) * Math.PI * 2;
      const c = Math.sin(v);
      const sn = Math.cos(v);
      n.set(0, 0, 0).addScaledVector(frames.normals[i], c).addScaledVector(frames.binormals[i], sn).normalize();
      pos.push(p.x + r * (frames.normals[i].x * c * widen + frames.binormals[i].x * sn), p.y + r * (frames.normals[i].y * c * widen + frames.binormals[i].y * sn), p.z + r * (frames.normals[i].z * c * widen + frames.binormals[i].z * sn));
      nor.push(n.x, n.y, n.z);
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export class MilkPour {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private pivot = new THREE.Group(); // at the bucket's pouring lip
  private bucket: THREE.Object3D | null = null;
  private stream: THREE.Mesh;
  private core: THREE.Mesh;
  private ripple: THREE.Mesh;
  private drops: THREE.InstancedMesh;
  private dropState = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, size: 0 }));
  private dropCursor = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private envTex: THREE.Texture;
  private loaded = false;
  private lid: { holder: THREE.Group; width: number } | null = null;
  private crown: { holder: THREE.Group; width: number } | null = null;
  private crownShown = 0;
  private puffs: { sprite: THREE.Sprite; life: number; max: number; v: THREE.Vector3; size: number }[] = [];
  private puffTex: THREE.Texture | null = null;
  private lastBump = 0;
  private burst = false;
  private lipLocal = new THREE.Vector3();
  private rimY = 0.233;
  private W = 1;
  private H = 1;

  constructor(renderer: THREE.WebGLRenderer, modelUrl: string) {
    this.camera.position.set(0, 0, 10);
    this.camera.lookAt(0, 0, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.7;
    // Warm window light from the upper left, as in the painted kitchen.
    const key = new THREE.DirectionalLight('#ffd29a', 2.4);
    key.position.set(-4, 5, 4);
    this.scene.add(key, new THREE.AmbientLight('#ffe8c8', 0.25));
    this.scene.add(this.pivot);

    const milk = new THREE.MeshPhysicalMaterial({
      color: '#eee6d6',
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      sheen: 0.4,
      sheenColor: new THREE.Color('#fff7e8'),
      envMapIntensity: 1.2,
    });
    this.stream = new THREE.Mesh(new THREE.BufferGeometry(), milk);
    this.core = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fffdf8', transparent: true, opacity: 0.35 }));
    this.ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1, 48),
      new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), milk, DROPS);
    this.drops.frustumCulled = false;
    this.scene.add(this.stream, this.core, this.ripple, this.drops);
    this.scene.visible = false;

    this.puffTex = puffTexture();
    for (let i = 0; i < PUFFS; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puffTex, transparent: true, depthWrite: false, opacity: 0 }));
      sprite.visible = false;
      this.scene.add(sprite);
      this.puffs.push({ sprite, life: 0, max: 1, v: new THREE.Vector3(), size: 1 });
    }

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(LID_URL, (gltf) => {
      // Tint the generated clay towards the painted handi's darker, browner terracotta.
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) (mesh.material as THREE.MeshStandardMaterial).color.setRGB(0.62, 0.6, 0.72, THREE.LinearSRGBColorSpace);
      });
      this.lid = normalise(gltf.scene);
      this.lid.holder.visible = false;
      this.scene.add(this.lid.holder);
    });
    loader.load(CROWN_URL, (gltf) => {
      this.crown = normalise(gltf.scene);
      this.crown.holder.visible = false;
      this.scene.add(this.crown.holder);
    });
    loader.load(modelUrl, (gltf) => {
      const model = gltf.scene;
      // Pour from the rim's left edge: put that point at the pivot's origin.
      const box = new THREE.Box3().setFromObject(model);
      // The rim, measured on the model: its top is at 2/3 of the height (the handle stands above it)
      // and its inner radius is about 0.105 m. The pivot sits on the rim's edge on the -x side.
      const rimY = box.max.y * 0.667;
      const lipX = -RIM_R;
      this.rimY = rimY;
      // Stored in model units; the offset is scaled with the model every frame.
      this.lipLocal.set(lipX, rimY, 0);
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.frustumCulled = false;
      });
      this.bucket = model;
      this.pivot.add(model);
      this.loaded = true;
    });
  }

  /** px on screen to world units on the z = 0 plane. */
  private world(px: number, py: number, out: THREE.Vector3) {
    const h = 2 * this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const k = h / this.H;
    return out.set((px - this.W / 2) * k, (this.H / 2 - py) * k, 0);
  }

  private emit(at: THREE.Vector3, unit: number) {
    for (let i = 0; i < 3; i++) {
      const d = this.dropState[this.dropCursor];
      this.dropCursor = (this.dropCursor + 1) % DROPS;
      const a = Math.random() * Math.PI * 2;
      const out = (0.25 + Math.random() * 0.45) * unit;
      d.p.copy(at);
      d.v.set(Math.cos(a) * out, (0.9 + Math.random() * 1.1) * unit, Math.sin(a) * out * 0.5);
      d.life = 0.5 + Math.random() * 0.4;
      d.size = (0.0022 + Math.random() * 0.004) * unit;
    }
  }

  /**
   * Poses the pour at progress t (0..1) aimed at `target`; `fade` hides it when the chapter is not on
   * screen. Returns false when there is nothing to draw.
   */
  update(P: number, target: PourTarget, W: number, H: number, dt: number, time: number) {
    this.W = W;
    this.H = H;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    const on = this.loaded && P > 0 && P < 1;
    // The pour runs over the first part of the intro; the lid over the rest.
    const t = clamp(P / POUR_END);
    this.scene.visible = on;
    if (!on) return false;

    const mouth = this.world(target.x, target.y, new THREE.Vector3());
    const unit = (this.world(target.x + target.width, target.y, new THREE.Vector3()).x - mouth.x) / MOUTH_M; // world units per metre
    if (this.bucket) {
      this.bucket.scale.setScalar(unit);
      this.bucket.position.copy(this.lipLocal).multiplyScalar(-unit);
    }

    // Choreography.
    const enter = easeOut(seg(t, 0, 0.18));
    const tip = easeInOut(seg(t, 0.12, 0.26)) * (1 - easeInOut(seg(t, 0.72, 0.84)));
    const leave = easeInOut(seg(t, 0.8, 1));
    const head = easeOut(seg(t, 0.22, 0.3));
    const tail = easeInOut(seg(t, 0.7, 0.78));

    // Lip sits up and to the right of the mouth while pouring; comes in from, and leaves to, the top right.
    const lip = new THREE.Vector3(0.1 * unit, 0.115 * unit, 0.04 * unit).add(mouth);
    const away = new THREE.Vector3(0.75 * unit, 1.15 * unit, 0);
    this.pivot.position.copy(lip).addScaledVector(away, 1 - enter).addScaledVector(away, leave);
    this.pivot.rotation.set(0.12, -0.35, THREE.MathUtils.lerp(0.18, 1.55, tip) + Math.sin(time * 1.3) * 0.015);

    // Stream: find the lowest point of the rim as the bucket tips (that is where milk spills), start
    // inside the mouth, roll over that lip, then fall in an arc into the handi.
    this.pivot.updateMatrixWorld(true);
    const rimCentre = new THREE.Vector3();
    const lipWorld = new THREE.Vector3(0, Infinity, 0);
    if (this.bucket) {
      this.bucket.localToWorld(rimCentre.set(0, this.rimY, 0));
      const pt = new THREE.Vector3();
      for (let k = 0; k < 48; k++) {
        const ang = (k / 48) * Math.PI * 2;
        this.bucket.localToWorld(pt.set(Math.cos(ang) * RIM_R, this.rimY, Math.sin(ang) * RIM_R));
        if (pt.y < lipWorld.y) lipWorld.copy(pt);
      }
    } else {
      this.pivot.getWorldPosition(lipWorld);
      rimCentre.copy(lipWorld);
    }
    // The bucket's axis (base to mouth) in world space: milk inside moves along it and out over the lip.
    const axis = new THREE.Vector3(0, 1, 0);
    if (this.bucket) axis.applyQuaternion(this.bucket.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const inside = lipWorld.clone().addScaledVector(axis, -0.05 * unit).lerp(rimCentre, 0.12);
    const overLip = lipWorld.clone().addScaledVector(axis, 0.012 * unit);
    const flowing = head > 0 && tail < 1;
    this.stream.visible = this.core.visible = flowing;
    if (flowing) {
      const end = mouth.clone().add(new THREE.Vector3(0.01 * unit, 0, 0.02 * unit));
      const pts: THREE.Vector3[] = [inside, overLip];
      const N = 24;
      for (let i = 1; i <= N; i++) {
        const u = i / N;
        // Leaves the lip moving left, then falls: x eases in, y falls with u squared.
        const p = new THREE.Vector3(
          THREE.MathUtils.lerp(overLip.x, end.x, Math.sqrt(u)),
          THREE.MathUtils.lerp(overLip.y, end.y, u * u),
          THREE.MathUtils.lerp(overLip.z, end.z, u),
        );
        p.x += Math.sin(u * 9 - time * 14) * 0.0025 * unit * u;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const a = tail;
      const b = Math.max(a + 0.001, head);
      const sub = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => curve.getPoint(a + ((b - a) * i) / 19)));
      // Wide where it leaves the lip, narrowing as it falls (milk thins as it speeds up).
      const r0 = 0.014 * unit;
      const r1 = 0.0055 * unit;
      const radius = (u: number) => {
        const along = a + (b - a) * u;
        return THREE.MathUtils.lerp(r0, r1, Math.sqrt(along)) * (1 + Math.sin(along * 20 - time * 18) * 0.06);
      };
      this.stream.geometry.dispose();
      this.stream.geometry = taperedTube(sub, 48, 12, radius, 1.4);
      this.core.geometry.dispose();
      this.core.geometry = taperedTube(sub, 48, 6, (u) => radius(u) * 0.28, 1);
      this.core.position.set(-0.3 * r1, 0.2 * r1, 0.9 * r1);
    }

    // Splash and ripple where the milk lands.
    const pouring = head > 0.95 && tail < 0.15;
    if (pouring) this.emit(mouth, unit);
    const rm = this.ripple.material as THREE.MeshBasicMaterial;
    const pulse = (time * 1.6) % 1;
    this.ripple.position.copy(mouth);
    this.ripple.rotation.set(-1.25, 0, 0);
    this.ripple.scale.setScalar((0.02 + pulse * 0.05) * unit);
    rm.opacity = pouring ? 0.55 * (1 - pulse) : THREE.MathUtils.damp(rm.opacity, 0, 6, dt);

    // Crown splash where the stream lands: grows in when the pour is full, pulses, sinks away after.
    if (this.crown) {
      this.crownShown = THREE.MathUtils.damp(this.crownShown, pouring ? 1 : 0, pouring ? 7 : 10, dt);
      const c = this.crown.holder;
      c.visible = this.crownShown > 0.02;
      const k = (CROWN_M / this.crown.width) * unit * this.crownShown;
      c.scale.set(k, k * (0.85 + Math.sin(time * 11) * 0.12), k);
      c.position.copy(mouth).add(new THREE.Vector3(0.006 * unit, -0.004 * unit, 0.01 * unit));
      c.rotation.set(0.3, time * 0.6, 0);
    }

    // The lid: drops onto the handi and bounces, rattles three times with the boil, lifts off.
    if (this.lid) {
      const l = this.lid.holder;
      const drop = easeOutBounce(seg(P, POUR_END, POUR_END + 0.08));
      const r = seg(P, POUR_END + 0.08, 0.9);
      const lift = easeInOut(seg(P, 0.9, 1));
      const ph = r * 3;
      const bump = r > 0 && r < 1 ? Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 2) : 0;
      l.visible = P >= POUR_END;
      const k = (LID_M / this.lid.width) * unit;
      l.scale.setScalar(k);
      l.position.copy(mouth).add(new THREE.Vector3(lift * 0.28 * unit, -0.006 * unit + (1 - drop) * 0.4 * unit + bump * 0.012 * unit + lift * 0.5 * unit, 0.01 * unit));
      l.rotation.set(0.18 + lift * 0.3, 0, Math.sin(ph * Math.PI * 2) * 0.07 * bump - lift * 0.55);
      // Steam escapes at the rim on each rattle, and bursts out when the lid comes off.
      const peak = Math.floor(ph);
      if (bump > 0.7 && peak !== this.lastBump) {
        this.lastBump = peak;
        this.puff(mouth.clone().add(new THREE.Vector3(-0.1 * unit, 0, 0)), unit, 0.08);
        this.puff(mouth.clone().add(new THREE.Vector3(0.1 * unit, 0, 0)), unit, 0.08);
      }
      if (r <= 0) this.lastBump = -1;
      if (lift > 0.05 && !this.burst) {
        this.burst = true;
        for (let i = 0; i < 6; i++) this.puff(mouth.clone().add(new THREE.Vector3((i / 5 - 0.5) * 0.16 * unit, 0.01 * unit, 0)), unit, 0.12);
      }
      if (lift === 0) this.burst = false;
    }
    for (const p of this.puffs) {
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      p.life -= dt;
      p.sprite.position.addScaledVector(p.v, dt);
      const a = 1 - p.life / p.max;
      p.sprite.visible = true;
      p.sprite.scale.set(p.size * (0.7 + a * 1.4), p.size * (0.9 + a * 2.2), 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(Math.min(1, a) * Math.PI) * 0.5;
    }

    for (let i = 0; i < DROPS; i++) {
      const d = this.dropState[i];
      if (d.life > 0) {
        d.life -= dt;
        d.v.y -= 9.8 * unit * dt;
        d.p.addScaledVector(d.v, dt);
        if (d.p.y < mouth.y - 0.01 * unit) d.life = 0;
      }
      const k = d.life > 0 ? Math.sqrt(clamp(d.life / 0.6)) : 0;
      this.s.set(d.size, d.size * 1.6, d.size).multiplyScalar(k);
      this.q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.v.lengthSq() > 0 ? d.v.clone().normalize() : new THREE.Vector3(0, 1, 0));
      this.m.compose(d.p, this.q, this.s);
      this.drops.setMatrixAt(i, this.m);
    }
    this.drops.instanceMatrix.needsUpdate = true;
    return true;
  }

  private puff(at: THREE.Vector3, unit: number, size: number) {
    const p = this.puffs.find((x) => x.life <= 0) ?? this.puffs[0];
    p.max = p.life = 1.1 + Math.random() * 0.5;
    p.size = size * unit * (0.8 + Math.random() * 0.5);
    p.v.set((Math.random() - 0.5) * 0.05 * unit, (0.12 + Math.random() * 0.08) * unit, 0);
    p.sprite.position.copy(at);
  }

  dispose() {
    this.envTex.dispose();
    this.puffTex?.dispose();
    this.stream.geometry.dispose();
    this.core.geometry.dispose();
  }
}
