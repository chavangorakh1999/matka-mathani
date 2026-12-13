// The ghee hand-off at the end of the story, played in front of the video rather than on it: as
// chapter 6 ends, its last frame softens and dims behind (the shader's veil), a glass jar rises into
// view, the brass ladle (public/models/brass-ladle.glb) comes in full of ghee, tips, and a glossy
// golden stream (public/models/ghee-pour-stream.glb) runs into the jar as it fills; the ladle leaves,
// the green lid drops and twists shut, and the jar holds the frame as the shop section rises.
// Real sizes: the jar 160 mm tall and 110 mm across, the ladle 380 mm long.
// The jar is made in code until its model arrives; swap it in by loading the GLB in `buildJar`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { taperedTube } from './pour3d';

const LADLE_URL = '/models/brass-ladle.glb';

const JAR_H = 0.16;
const JAR_R = 0.055;
const LADLE_M = 0.38;
const GHEE = '#d68a10';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const bounce = (x: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};

const cssVar = (name: string, fallback: string) =>
  (typeof document !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || fallback;

function labelTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbf6ec';
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#1f5a35';
  g.fillRect(0, 0, 1024, 16);
  g.fillRect(0, 240, 1024, 16);
  g.textAlign = 'center';
  g.fillStyle = '#2b1a0e';
  g.font = `64px ${cssVar('--font-anton', 'Impact, sans-serif')}`;
  g.fillText('MATKA & MATHANI', 512, 110);
  g.fillStyle = '#1f5a35';
  g.font = `italic 58px ${cssVar('--font-tiro', 'Georgia, serif')}`;
  g.fillText('Bilona ghee', 512, 182);
  g.fillStyle = '#2b1a0e';
  g.font = `600 24px ${cssVar('--font-mukta', 'sans-serif')}`;
  g.fillText('CULTURED · HAND-CHURNED · 1 L', 512, 224);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Centres a loaded model on x/z with its base at y = 0. */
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
  return { holder, box: new THREE.Box3().setFromObject(holder) };
}

export class GheePour {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private envTex: THREE.Texture;
  private jar = new THREE.Group(); // base at y = 0, in metres
  private fill: THREE.Mesh;
  private surface: THREE.Mesh;
  private lid: THREE.Group;
  private label: THREE.Mesh;
  private ladlePivot = new THREE.Group(); // at the bowl's pouring lip
  private ladle: THREE.Object3D | null = null;
  private bowlGhee: THREE.Mesh;
  private stream: THREE.Mesh;
  private sheen: THREE.Mesh;
  private mound: THREE.Mesh;
  private rings: THREE.Mesh[] = [];
  private bowlR = 0.04;
  private world = new THREE.Group(); // metres -> world units
  private ready = 0;

  constructor(renderer: THREE.WebGLRenderer) {
    this.camera.position.set(0, 0, 10);
    this.camera.lookAt(0, 0, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.8;
    const key = new THREE.DirectionalLight('#ffd7a0', 2.2);
    key.position.set(-4, 5, 5);
    const rim = new THREE.DirectionalLight('#ffe9c8', 1.2);
    rim.position.set(4, 2, -3);
    this.scene.add(key, rim, new THREE.AmbientLight('#ffe8c8', 0.3), this.world);
    this.scene.visible = false;

    // The jar (made in code until its model arrives): glass, ghee filling it, a label band, a lid.
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.1,
      clearcoat: 1,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const profile = [
      [0, 0],
      [JAR_R * 0.9, 0],
      [JAR_R, JAR_H * 0.05],
      [JAR_R, JAR_H * 0.86],
      [JAR_R * 0.9, JAR_H * 0.92],
      [JAR_R * 0.78, JAR_H * 0.95],
      [JAR_R * 0.78, JAR_H],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const glassMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), glass);
    glassMesh.renderOrder = 2;
    const gheeMat = new THREE.MeshPhysicalMaterial({ color: GHEE, roughness: 0.16, clearcoat: 1, emissive: '#5c2f02', emissiveIntensity: 0.25 });
    this.fill = new THREE.Mesh(new THREE.CylinderGeometry(JAR_R * 0.93, JAR_R * 0.9, 1, 64), gheeMat);
    this.surface = new THREE.Mesh(new THREE.CircleGeometry(JAR_R * 0.93, 64), new THREE.MeshPhysicalMaterial({ color: '#f0a52a', roughness: 0.08, clearcoat: 1, emissive: '#7a4004', emissiveIntensity: 0.25 }));
    this.surface.rotation.x = -Math.PI / 2;
    this.label = new THREE.Mesh(
      new THREE.CylinderGeometry(JAR_R * 1.004, JAR_R * 1.004, JAR_H * 0.34, 72, 1, true),
      new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.85 }),
    );
    this.label.position.y = JAR_H * 0.42;
    this.label.rotation.y = Math.PI; // the texture's middle faces the camera
    this.lid = new THREE.Group();
    const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(JAR_R * 0.86, JAR_R * 0.86, JAR_H * 0.11, 72), new THREE.MeshStandardMaterial({ color: '#1f5a35', roughness: 0.4, metalness: 0.3 }));
    lidMesh.position.y = JAR_H * 0.055;
    this.lid.add(lidMesh);
    for (let i = 0; i < 36; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0015, JAR_H * 0.09, 0.002), new THREE.MeshStandardMaterial({ color: '#174a2b', roughness: 0.5 }));
      const a = (i / 36) * Math.PI * 2;
      rib.position.set(Math.cos(a) * JAR_R * 0.865, JAR_H * 0.055, Math.sin(a) * JAR_R * 0.865);
      rib.rotation.y = -a;
      this.lid.add(rib);
    }
    this.jar.add(this.fill, this.surface, this.label, glassMesh, this.lid);
    this.world.add(this.jar);

    this.bowlGhee = new THREE.Mesh(new THREE.CircleGeometry(1, 48), gheeMat);
    this.bowlGhee.rotation.x = -Math.PI / 2;
    this.world.add(this.ladlePivot);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(LADLE_URL, (gltf) => {
      // The generated ladle is 1 m long along x, bowl at -x. Scale to 380 mm and pivot at the bowl's
      // outer lip, where the ghee pours from.
      const { holder, box } = normalise(gltf.scene);
      const k = LADLE_M / (box.max.x - box.min.x);
      holder.scale.setScalar(k);
      const bowlR = ((box.max.z - box.min.z) / 2) * k;
      const rimY = (box.max.y - box.min.y) * k * 0.62;
      const lipX = box.min.x * k;
      holder.position.set(-lipX, -rimY, 0);
      this.bowlR = bowlR;
      this.bowlGhee.scale.setScalar(bowlR * 0.82);
      this.bowlGhee.position.set(-lipX + box.min.x * k + bowlR, -rimY + rimY * 0.85, 0);
      this.ladlePivot.add(holder, this.bowlGhee);
      this.ladle = holder;
      this.ready += 1;
    });
    // The stream is built every frame as a tube along a falling arc (like the milk pour): it starts
    // inside the ladle's bowl, so the bowl hides its start, rolls over the lip as a wider ribbon and
    // thins as it falls. Viscous ghee: slow, smooth, glossy.
    const streamMat = new THREE.MeshPhysicalMaterial({ color: '#e0951a', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#6e3a03', emissiveIntensity: 0.3, transparent: true, opacity: 0.96 });
    this.stream = new THREE.Mesh(new THREE.BufferGeometry(), streamMat);
    this.sheen = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.45 }));
    // Where it lands: a soft mound of ghee and rings spreading over the surface.
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), streamMat);
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 48), new THREE.MeshPhysicalMaterial({ color: '#f2a93a', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.8 }));
      r.rotation.x = -Math.PI / 2;
      this.rings.push(r);
      this.jar.add(r);
    }
    this.world.add(this.stream, this.sheen);
    this.jar.add(this.mound);
  }

  /** Progress t (0..1) through the chapter's outro; hold the final pose after it while on screen. */
  update(t: number, W: number, H: number, compact: boolean, dt: number, time: number) {
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    const on = this.ready >= 1 && t > 0;
    this.scene.visible = on;
    if (!on) return false;

    // Metres to world units: the jar stands about 40% of the screen height.
    const viewH = 2 * this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const unit = (viewH * (compact ? 0.3 : 0.4)) / JAR_H;
    this.world.scale.setScalar(unit);
    const px = (x: number) => ((x - 0.5) * viewH * (W / H)) / unit; // screen fraction -> metres
    const py = (y: number) => ((0.5 - y) * viewH) / unit;
    const jarX = px(compact ? 0.5 : 0.63);
    const baseY = py(compact ? 0.74 : 0.84);

    // Jar rises into frame.
    const rise = easeOut(seg(t, 0, 0.14));
    this.jar.position.set(jarX, baseY - (1 - rise) * 0.4, 0);
    this.jar.rotation.set(0.12, 0, 0);

    // Ghee level in the jar.
    const fillT = easeInOut(seg(t, 0.3, 0.7));
    const level = Math.max(0.002, fillT * JAR_H * 0.82);
    this.fill.scale.y = level;
    this.fill.position.y = level / 2 + 0.002;
    this.fill.visible = this.surface.visible = fillT > 0.005;
    this.surface.position.y = level + 0.0025;

    // Ladle: in from the top right, tips over the jar, tips back and leaves.
    const enter = easeOut(seg(t, 0.08, 0.22));
    const tip = easeInOut(seg(t, 0.2, 0.3)) * (1 - easeInOut(seg(t, 0.7, 0.78)));
    const leave = easeInOut(seg(t, 0.74, 0.88));
    const mouthTop = new THREE.Vector3(jarX, baseY + JAR_H, 0);
    const lip = mouthTop.clone().add(new THREE.Vector3(-0.004, 0.075, 0.02));
    const away = new THREE.Vector3(0.45, 0.35, 0);
    this.ladlePivot.position.copy(lip).addScaledVector(away, 1 - enter).addScaledVector(away, leave);
    this.ladlePivot.rotation.set(0.25, -0.25, tip * 1.25 + Math.sin(time * 1.4) * 0.01);
    this.ladlePivot.visible = enter > 0 && leave < 1;
    this.bowlGhee.visible = tip < 0.4 && t < 0.3;

    // Stream: from inside the bowl, over its lowest lip, falling in an arc into the jar. The front falls
    // faster and faster; when the pour stops, the tail leaves the lip and falls in after it.
    const head = Math.pow(seg(t, 0.26, 0.34), 2);
    const tail = Math.pow(seg(t, 0.68, 0.77), 2);
    this.ladlePivot.updateMatrixWorld(true);
    const lipW = this.ladlePivot.localToWorld(new THREE.Vector3(0, 0, 0)).divideScalar(unit);
    const insideW = this.ladlePivot.localToWorld(new THREE.Vector3(this.bowlR * 0.9, -this.bowlR * 0.35, 0)).divideScalar(unit);
    const overW = this.ladlePivot.localToWorld(new THREE.Vector3(-0.006, -0.004, 0)).divideScalar(unit);
    const landing = new THREE.Vector3(jarX + 0.004, baseY + level, 0.01);
    const flowing = head > 0 && tail < 1 && this.ladle;
    this.stream.visible = this.sheen.visible = Boolean(flowing);
    if (flowing) {
      const pts = [insideW, lipW, overW];
      const N = 22;
      for (let i = 1; i <= N; i++) {
        const u = i / N;
        const p = new THREE.Vector3(
          THREE.MathUtils.lerp(overW.x, landing.x, 1 - Math.pow(1 - u, 2)),
          THREE.MathUtils.lerp(overW.y, landing.y, u * u),
          THREE.MathUtils.lerp(overW.z, landing.z, u),
        );
        p.x += Math.sin(u * 6 - time * 5) * 0.0012 * u;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const a = tail;
      const b = Math.max(a + 0.001, head);
      const sub = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => curve.getPoint(a + ((b - a) * i) / 23)));
      const r0 = 0.011;
      const r1 = 0.0045;
      const radius = (u: number) => {
        const along = a + (b - a) * u;
        // Round the ends off: a falling front narrows like a drop, a broken-off tail thins to a thread.
        const front = b < 0.995 ? Math.min(1, Math.sqrt(Math.max(0, (1 - u) * 9))) : 1;
        const back = a > 0.005 ? Math.min(1, Math.sqrt(Math.max(0, u * 7))) : 1;
        return THREE.MathUtils.lerp(r0, r1, Math.sqrt(along)) * (1 + Math.sin(along * 12 - time * 6) * 0.04) * front * back;
      };
      this.stream.geometry.dispose();
      this.stream.geometry = taperedTube(sub, 56, 14, radius, 1.8);
      this.sheen.geometry.dispose();
      this.sheen.geometry = taperedTube(sub, 56, 6, (u) => radius(u) * 0.3, 1);
      this.sheen.position.set(-0.0015, 0.001, 0.004);
    }
    // Landing: a mound where the stream meets the ghee, rings spreading out while it pours.
    const landed = head > 0.98 && tail < 0.98;
    const moundK = landed ? 1 : 0;
    this.mound.visible = landed;
    this.mound.position.set(0.004, level + 0.0015, 0.01);
    this.mound.scale.set(0.011 * moundK, 0.006 * moundK * (1 + Math.sin(time * 4) * 0.15), 0.011 * moundK);
    this.rings.forEach((r, i) => {
      const ph = (time * 0.6 + i / 3) % 1;
      r.visible = landed;
      r.position.set(0.004, level + 0.001, 0.01);
      const rr = 0.008 + ph * (JAR_R * 0.8 - 0.008);
      r.scale.set(rr, rr, rr * 0.5);
      (r.material as THREE.MeshPhysicalMaterial).opacity = 0.7 * (1 - ph);
    });

    // Lid drops on and twists shut; the label turns to the front.
    const drop = bounce(seg(t, 0.8, 0.9));
    const twist = easeInOut(seg(t, 0.88, 0.97));
    this.lid.visible = t > 0.8;
    this.lid.position.y = JAR_H * 0.95 + (1 - drop) * 0.22;
    this.lid.rotation.y = twist * Math.PI * 1.5;
    this.label.rotation.y = Math.PI + (1 - easeInOut(seg(t, 0.85, 1))) * 0.9;
    return true;
  }

  dispose() {
    this.envTex.dispose();
  }
}
