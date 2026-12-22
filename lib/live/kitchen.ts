// The village kitchen corner shared by the live chapters set indoors (chapter 4 at night, chapter 6 in
// the morning): mud floor, mud-plaster back wall with a barred window on the left (a shader sky behind
// it, with a tree), a painted white border, a shelf of brass pots and a woven plate. Each scene adds
// its own lights and props in front.

import * as THREE from 'three';

/** Tones a Tripo texture down: desaturated toward grey by `keep` (0..1 colour kept) and darkened by `tint`.
 *  Tinting alone only darkens the raw neon orange of the clay; it has to lose colour too. */
export function mutedMaterial(src: THREE.Material, tint: [number, number, number], keep = 0.55) {
  const mat = (src as THREE.MeshStandardMaterial).clone();
  mat.color.setRGB(...tint);
  mat.roughness = 0.92;
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), diffuseColor.rgb, ${keep.toFixed(2)});`,
    );
  };
  mat.customProgramCacheKey = () => `muted${keep}`;
  return mat;
}

export const lathe = (pts: [number, number][], segs = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export type KitchenTextures = Record<'plaster' | 'plasterN' | 'mud' | 'wood' | 'woodN' | 'weave' | 'tree', THREE.Texture>;

const H = '/hero/';

export function loadKitchenTextures(tl: THREE.TextureLoader): Promise<KitchenTextures> {
  const tex = (u: string, srgb = true, repeat = 1) =>
    tl.loadAsync(u).then((x) => {
      x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      x.wrapS = x.wrapT = THREE.RepeatWrapping;
      x.repeat.set(repeat, repeat);
      x.anisotropy = 4;
      return x;
    });
  return Promise.all([
    tex(`${H}plaster.webp`, true, 2),
    tex(`${H}plaster_n.webp`, false, 2),
    tex(`${H}mud.webp`, true, 3),
    tex(`${H}wood.webp`),
    tex(`${H}wood_n.webp`, false),
    tex(`${H}weave.webp`, true, 3),
    tl.loadAsync(`${H}tree_v02.webp`),
  ]).then(([plaster, plasterN, mud, wood, woodN, weave, tree]) => ({ plaster, plasterN, mud, wood, woodN, weave, tree }));
}

/**
 * Builds the room into scene s. The window's sky shader takes `uDawn` (0 = night with a crescent moon,
 * 1 = morning). Returns the materials and helpers the scenes reuse.
 */
export function buildKitchen(s: THREE.Scene, t: KitchenTextures, opts: { drop?: number } = {}) {
  // `drop` lowers the window, border, shelf and plate (metres) for a lower camera (chapter 3)
  const D = opts.drop ?? 0;
  // --- room: mud floor, plaster back wall with a barred window on the left, a painted border
  const plaster = new THREE.MeshStandardMaterial({ map: t.plaster, normalMap: t.plasterN, color: new THREE.Color(0.72, 0.47, 0.34), roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: t.mud, color: new THREE.Color(1.15, 0.82, 0.6), roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.5);
  floor.receiveShadow = true;
  s.add(floor);
  const WZ = -1.0; // back wall plane: the matka stands a metre in front of it
  const win = { x0: -1.75, x1: -0.85, y0: 0.95 - D, y1: 1.95 - D };
  const wallPart = (x0: number, x1: number, y0: number, y1: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.25), plaster);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, WZ - 0.125);
    m.castShadow = m.receiveShadow = true;
    s.add(m);
  };
  wallPart(-4, win.x0, 0, 3.2);
  wallPart(win.x1, 4, 0, 3.2);
  wallPart(win.x0, win.x1, 0, win.y0);
  wallPart(win.x0, win.x1, win.y1, 3.2);
  // window: wooden frame, sill and five bars
  const woodM = new THREE.MeshStandardMaterial({ map: t.wood, normalMap: t.woodN, color: new THREE.Color(0.7, 0.52, 0.38), roughness: 0.85 });
  const frame = (w: number, h: number, x: number, y: number, z = WZ + 0.02) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), woodM);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    s.add(m);
  };
  const cx = (win.x0 + win.x1) / 2;
  frame(win.x1 - win.x0 + 0.16, 0.08, cx, win.y1 + 0.04);
  frame(win.x1 - win.x0 + 0.24, 0.07, cx, win.y0 - 0.02, WZ + 0.06);
  frame(0.08, win.y1 - win.y0, win.x0 - 0.04, (win.y0 + win.y1) / 2);
  frame(0.08, win.y1 - win.y0, win.x1 + 0.04, (win.y0 + win.y1) / 2);
  for (let i = 1; i <= 4; i++) frame(0.03, win.y1 - win.y0, win.x0 + ((win.x1 - win.x0) * i) / 5, (win.y0 + win.y1) / 2, WZ - 0.1);
  frame(win.x1 - win.x0, 0.04, cx, (win.y0 + win.y1) / 2 + 0.05, WZ - 0.1);
  // the sky through the window: night with a crescent moon, turning to dawn (uDawn), and a tree
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uDawn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uDawn; varying vec2 vUv;
      void main(){
        vec3 night = mix(vec3(0.03,0.06,0.16), vec3(0.08,0.14,0.32), 1.0 - vUv.y);
        vec3 dawn = mix(vec3(0.22,0.3,0.55), vec3(0.85,0.5,0.3), pow(1.0 - vUv.y, 1.4));
        vec3 c = mix(night, dawn, uDawn);
        vec2 m = vUv - vec2(0.62, 0.72); float d = length(m * vec2(1.6, 1.0));
        float crescent = smoothstep(0.075, 0.068, d) * (1.0 - smoothstep(0.075, 0.068, length((vUv - vec2(0.645, 0.735)) * vec2(1.6, 1.0))));
        c += vec3(1.0, 0.96, 0.85) * crescent * 1.6 * (1.0 - uDawn);
        c += vec3(0.6, 0.7, 1.0) * smoothstep(0.35, 0.0, d) * 0.08 * (1.0 - uDawn);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), skyMat);
  sky.position.set(cx - 0.6, 1.6 - D, WZ - 2.6);
  s.add(sky);
  t.tree.colorSpace = THREE.SRGBColorSpace;
  const treeCard = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), new THREE.MeshBasicMaterial({ map: t.tree, alphaTest: 0.5, color: '#2a3a30' }));
  treeCard.position.set(cx - 0.9, 1.0 - D, WZ - 2.2);
  treeCard.name = 'window-tree';
  s.add(treeCard);
  // painted white border along the wall (a mandana-like scallop and dots)
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(250,244,230,0.95)';
  g.fillStyle = 'rgba(250,244,230,0.95)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 14);
  g.lineTo(1024, 14);
  g.stroke();
  for (let x = 0; x < 1024; x += 32) {
    g.beginPath();
    g.arc(x + 16, 14, 14, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(x + 16, 40, 3.5, 0, Math.PI * 2);
    g.fill();
  }
  const bt = new THREE.CanvasTexture(c);
  bt.colorSpace = THREE.SRGBColorSpace;
  bt.wrapS = THREE.RepeatWrapping;
  bt.repeat.set(4, 1);
  const border = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.11), new THREE.MeshStandardMaterial({ map: bt, transparent: true, roughness: 0.9 }));
  border.position.set(0, 0.82 - D, WZ + 0.004);
  border.receiveShadow = true;
  s.add(border);

  // --- shelf with brass pots, a woven plate on the wall
  // Partly matte: a fully metallic surface has nothing to reflect in this dark room and reads black.
  const brass = new THREE.MeshStandardMaterial({ color: '#d6a54a', metalness: 0.55, roughness: 0.38 });
  frame(1.3, 0.05, 0.7, 1.55 - D, WZ + 0.14);
  for (const x of [0.2, 1.2]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.2), woodM);
    b.position.set(x, 1.43 - D, WZ + 0.1);
    s.add(b);
  }
  const pots: [number, [number, number][]][] = [
    [0.3, [[0, 0], [0.09, 0], [0.12, 0.08], [0.1, 0.15], [0.05, 0.18], [0.055, 0.21], [0, 0.21]]],
    [0.58, [[0, 0], [0.07, 0], [0.09, 0.05], [0.075, 0.1], [0.04, 0.12], [0.045, 0.14], [0, 0.14]]],
    [0.82, [[0, 0], [0.035, 0], [0.04, 0.2], [0.05, 0.24], [0, 0.24]]],
    [1.08, [[0, 0], [0.08, 0], [0.085, 0.09], [0.07, 0.1], [0, 0.1]]],
  ];
  for (const [x, prof] of pots) {
    const m = new THREE.Mesh(lathe(prof, 40), brass);
    m.position.set(x, 1.575 - D, WZ + 0.14);
    m.castShadow = true;
    s.add(m);
  }
  const plate = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), new THREE.MeshStandardMaterial({ map: t.weave, color: '#d8b880', roughness: 1 }));
  plate.position.set(-0.35, 1.7 - D, WZ + 0.01);
  s.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 64), new THREE.MeshStandardMaterial({ color: '#9a7446', roughness: 1 }));
  rim.position.copy(plate.position);
  s.add(rim);

  return { WZ, win, woodM, brass, skyMat, frame, plaster };
}

/** Copies a mesh's (possibly quantised) positions to floats in world space. */
export function worldPositions(mesh: THREE.Mesh) {
  const src = mesh.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const out: THREE.Vector3[] = [];
  mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < src.count; i++) out.push(v.set(src.getX(i), src.getY(i), src.getZ(i)).applyMatrix4(mesh.matrixWorld).clone());
  return out;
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

export const CHULHA_H = 0.42; // the chulha's walls: a kadhai or handi rests on them

export type Flame = { s: THREE.Sprite; phase: number; base: THREE.Vector3; h: number };

/** A mud chulha at the origin, open to +z: three rounded mud walls, ash, logs, embers and flames, and the fire light. */
export function buildChulha(t: KitchenTextures) {
  const g = new THREE.Group();
  const flames: Flame[] = [];
  const mud = t.mud.clone();
  mud.repeat.set(1, 1);
  mud.needsUpdate = true;
  const mudM = new THREE.MeshStandardMaterial({ map: mud, color: new THREE.Color(1.55, 1.15, 0.84), roughness: 1 });
  const block = (w: number, h: number, d: number, x: number, z: number) => {
    const geo = new THREE.BoxGeometry(w, h, d, 4, 4, 4);
    // round the blocks off a little so they read as hand-built mud
    const p = geo.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const nx = v.x / (w / 2), ny = v.y / (h / 2), nz = v.z / (d / 2);
      const k = 1 - 0.08 * (Math.abs(nx * ny) + Math.abs(ny * nz) + Math.abs(nx * nz));
      p.setXYZ(i, v.x * k, v.y, v.z * k);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mudM);
    m.position.set(x, h / 2, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  block(0.15, CHULHA_H, 0.48, -0.2, 0);
  block(0.15, CHULHA_H, 0.48, 0.2, 0);
  block(0.55, CHULHA_H, 0.12, 0, -0.22);
  const ash = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 1 }));
  ash.rotation.x = -Math.PI / 2;
  ash.position.set(0, 0.004, 0.02);
  g.add(ash);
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
    g.add(log);
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), emberM);
    ember.rotation.copy(log.rotation);
    ember.position.set(x, y, z - 0.2);
    g.add(ember);
  });
  const flameT = flameTexture();
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, color: new THREE.Color(1.5, 0.75, 0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const base = new THREE.Vector3(-0.1 + i * 0.04, 0.08, 0.06 + (i % 2) * 0.05);
    const h = 0.09 + (i % 3) * 0.035;
    sp.scale.set(h * 0.5, h, 1);
    sp.center.set(0.5, 0.05);
    sp.position.copy(base);
    g.add(sp);
    flames.push({ s: sp, phase: i * 1.7, base, h });
  }

  const fire = new THREE.PointLight('#ff8a30', 2.5, 2, 1.6);
  fire.position.set(0, 0.18, 0.12);
  g.add(fire);
  return { group: g, flames, fire, mudM };
}

/** Flames and the fire light move with the chapter's progress p (scroll), never on their own. */
export function animateChulha(c: { flames: Flame[]; fire: THREE.PointLight }, p: number) {
  for (const f of c.flames) {
    const w = Math.sin(p * 60 + f.phase) * 0.5 + 0.5;
    f.s.scale.set(f.h * (0.45 + 0.1 * w), f.h * (0.85 + 0.3 * w), 1);
    f.s.position.set(f.base.x + Math.sin(p * 37 + f.phase) * 0.01, f.base.y, f.base.z);
  }
  c.fire.intensity = 2.3 + Math.sin(p * 53) * 0.35;
}

/**
 * A clay matka (the handi model, scaled) on a woven ring, under a muslin cloth tied with string with a
 * bow at the front. The cloth follows the pot's measured outline. Built at the origin; place the group.
 */
export function coveredMatka(handi: THREE.Object3D, weave: THREE.Texture, scale: number) {
  const g = new THREE.Group();
  const pot = handi.clone(true);
  pot.scale.multiplyScalar(scale);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 64), new THREE.MeshStandardMaterial({ map: weave, color: '#c8a066', roughness: 1 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  ring.castShadow = ring.receiveShadow = true;
  const holder = new THREE.Group();
  holder.add(pot);
  g.add(holder, ring);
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
  g.add(muslin);
  const string = new THREE.Mesh(new THREE.TorusGeometry(outer(0.9) + 0.012, 0.005, 6, 96), new THREE.MeshStandardMaterial({ color: '#b08454', roughness: 0.9 }));
  string.rotation.x = Math.PI / 2;
  string.position.y = sy;
  g.add(string);
  // the bow at the front
  for (const sgn of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 24), string.material);
    loop.position.set(sgn * 0.024, sy + 0.004, outer(0.9) + 0.016);
    loop.rotation.set(0, 0, sgn * 0.6);
    g.add(loop);
  }

  return g;
}
