// The village kitchen corner shared by the live chapters set indoors (chapter 4 at night, chapter 6 in
// the morning): mud floor, mud-plaster back wall with a barred window on the left (a shader sky behind
// it, with a tree), a painted white border, a shelf of brass pots and a woven plate. Each scene adds
// its own lights and props in front.

import * as THREE from 'three';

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
export function buildKitchen(s: THREE.Scene, t: KitchenTextures) {
  // --- room: mud floor, plaster back wall with a barred window on the left, a painted border
  const plaster = new THREE.MeshStandardMaterial({ map: t.plaster, normalMap: t.plasterN, color: new THREE.Color(0.72, 0.47, 0.34), roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: t.mud, color: new THREE.Color(1.15, 0.82, 0.6), roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.5);
  floor.receiveShadow = true;
  s.add(floor);
  const WZ = -1.0; // back wall plane: the matka stands a metre in front of it
  const win = { x0: -1.75, x1: -0.85, y0: 0.95, y1: 1.95 };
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
  sky.position.set(cx - 0.6, 1.6, WZ - 2.6);
  s.add(sky);
  t.tree.colorSpace = THREE.SRGBColorSpace;
  const treeCard = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), new THREE.MeshBasicMaterial({ map: t.tree, alphaTest: 0.5, color: '#2a3a30' }));
  treeCard.position.set(cx - 0.9, 1.0, WZ - 2.2);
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
  border.position.set(0, 0.82, WZ + 0.004);
  border.receiveShadow = true;
  s.add(border);

  // --- shelf with brass pots, a woven plate on the wall
  // Partly matte: a fully metallic surface has nothing to reflect in this dark room and reads black.
  const brass = new THREE.MeshStandardMaterial({ color: '#d6a54a', metalness: 0.55, roughness: 0.38 });
  frame(1.3, 0.05, 0.7, 1.55, WZ + 0.14);
  for (const x of [0.2, 1.2]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.2), woodM);
    b.position.set(x, 1.43, WZ + 0.1);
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
    m.position.set(x, 1.575, WZ + 0.14);
    m.castShadow = true;
    s.add(m);
  }
  const plate = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), new THREE.MeshStandardMaterial({ map: t.weave, color: '#d8b880', roughness: 1 }));
  plate.position.set(-0.35, 1.7, WZ + 0.01);
  s.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 64), new THREE.MeshStandardMaterial({ color: '#9a7446', roughness: 1 }));
  rim.position.copy(plate.position);
  s.add(rim);

  return { WZ, win, woodM, brass, skyMat, frame, plaster };
}
