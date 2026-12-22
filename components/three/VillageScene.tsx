'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as THREE from 'three';
import { HERO } from '@/lib/hero-layout';
import { Warmup } from './Warmup';

// The opening scene, built in Blender (Documents/matka-mathani-3d, scene "Hero") and rebuilt here for
// the browser: Gauri in front of the giant MATKA letters on a lawn at sunrise, the village house on
// the right, Gleditsia trees behind. The camera pushes in as the visitor scrolls; the grass sways with
// the scroll and rests when it stops. Nothing moves on its own, so the scene draws only on demand.

const T = '/hero/';
export const HERO_MODELS = [`${T}tree-front.glb`, `${T}house.glb`, `${T}set.glb`, '/models/gauri.glb', '/models/brass-bucket.glb', '/models/clay-handi.glb'];
HERO_MODELS.forEach((u) => useGLTF.preload(u));

/** Where the sun is in sky.jpg (from the HDR's brightest pixel): turns the sky so it sits behind the sun light. */
const SKY_SUN_U = 0.6003;
const SUN = new THREE.Vector3(...HERO.sunDir).normalize();
const SKY_ROT = Math.atan2(SUN.z, SUN.x) - (SKY_SUN_U - 0.5) * Math.PI * 2;

const LETTERS_Z = -4.5;
// MATKA is about 13 m wide: kept whole on wide screens; on tall phone screens its outer letters may
// crop a little so Gauri stays large (the brand is also in the title below).
const LETTERS_HALF_W = 7.1;
const LETTERS_HALF_W_TALL = 4.9;

/** Where the camera is at scroll progress p for a screen of this aspect ratio. */
export function heroShot(p: number, aspect: number) {
  const t = p * p * (3 - 2 * p);
  const { from, to } = HERO.camera;
  const pos = new THREE.Vector3(...(from.pos as [number, number, number])).lerp(new THREE.Vector3(...(to.pos as [number, number, number])), t);
  const target = new THREE.Vector3(...(from.target as [number, number, number])).lerp(new THREE.Vector3(...(to.target as [number, number, number])), t);
  // Keep the shot's horizontal view on wide screens; on tall ones open the vertical view up to 64
  // degrees and step back until the word (or most of it) fits.
  const hf = THREE.MathUtils.degToRad(HERO.camera.hfovDeg);
  const vfov = THREE.MathUtils.clamp(2 * Math.atan(Math.tan(hf / 2) / aspect), THREE.MathUtils.degToRad(26), THREE.MathUtils.degToRad(64));
  const hEff = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  const need = (aspect < 1 ? LETTERS_HALF_W_TALL : LETTERS_HALF_W) / Math.tan(hEff / 2);
  const dz = pos.z - LETTERS_Z;
  if (dz < need) {
    const back = pos.clone().sub(target);
    pos.addScaledVector(back, (need - dz) / back.z);
    pos.y += (need - dz) * 0.05;
  }
  return { pos, target, fov: THREE.MathUtils.radToDeg(vfov) };
}

type Props = {
  progress: MutableRefObject<number>;
  active: boolean;
  phone: boolean;
  onReady?: () => void;
  invalidateRef?: MutableRefObject<(() => void) | null>;
};

/** Loads textures for the glTF models. Names ending in `_n` are normal maps (linear). */
function useTex(names: string[]) {
  const texes = useLoader(THREE.TextureLoader, names.map((n) => T + n));
  useMemo(() => {
    texes.forEach((t, i) => {
      t.flipY = false; // glTF UVs
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = names[i].endsWith('_n.webp') ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texes]);
  return texes;
}

function Sky() {
  const scene = useThree((s) => s.scene);
  const bg = useLoader(THREE.TextureLoader, `${T}sky.jpg`);
  const env = useLoader(RGBELoader, `${T}sky_env.hdr`);
  useLayoutEffect(() => {
    bg.mapping = THREE.EquirectangularReflectionMapping;
    bg.colorSpace = THREE.SRGBColorSpace;
    env.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = bg;
    scene.environment = env;
    scene.backgroundRotation.set(0, SKY_ROT, 0);
    scene.environmentRotation.set(0, SKY_ROT, 0);
    scene.backgroundIntensity = 0.85;
    scene.environmentIntensity = 0.38;
    scene.fog = new THREE.Fog('#cfc79c', 40, 175);
    return () => {
      scene.background = null;
      scene.environment = null;
      scene.fog = null;
    };
  }, [scene, bg, env]);
  return null;
}

function Ground() {
  const [map, nrm] = useTex(['grass.webp', 'grass_n.webp']);
  const mat = useMemo(() => {
    const m = map.clone();
    const n = nrm.clone();
    for (const t of [m, n]) {
      t.flipY = true;
      t.repeat.set(40, 40); // one tile every 4 m
      t.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({ map: m, normalMap: n, normalScale: new THREE.Vector2(0.6, 0.6), color: new THREE.Color(0.5, 0.86, 0.3), roughness: 1 });
  }, [map, nrm]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow material={mat}>
      <planeGeometry args={[160, 160]} />
    </mesh>
  );
}

/** Short lawn grass: one instanced blade, dense in front of the camera and thinning with distance. */
function Grass({ phone, progress }: { phone: boolean; progress: MutableRefObject<number> }) {
  const size = useThree((st) => st.size);
  const aspectBand = size.width / Math.max(1, size.height) < 1 ? 'tall' : 'wide';
  const { geo, mat, count, matrices, colors } = useMemo(() => {
    // A blade: two segments and a tip, 1 unit tall, 1 unit wide at the base; colour runs dark to light.
    const g = new THREE.BufferGeometry();
    const P = [-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.55, 0, 0.32, 0.55, 0, 0, 1, 0];
    const H = [0, 0, 0.55, 0.55, 1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(15).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const base = new THREE.Color('#23511a');
    const mid = new THREE.Color('#4c8a24');
    const tip = new THREE.Color('#b9d36a');
    const C: number[] = [];
    H.forEach((h) => {
      const c = h < 0.55 ? base.clone().lerp(mid, h / 0.55) : mid.clone().lerp(tip, (h - 0.55) / 0.45);
      C.push(c.r, c.g, c.b);
    });
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);

    // Positions: strips across the camera's view, density falling off with distance from the camera.
    const D0 = phone ? 900 : 2400;
    const c0 = heroShot(0, aspectBand === 'tall' ? 0.47 : 16 / 9).pos;
    const cam = [c0.x, c0.y, c0.z];
    const rnd = mulberry(7);
    const mats: number[] = [];
    const cols: number[] = [];
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const col = new THREE.Color();
    for (let z = cam[2] - 1.2; z > -14; z -= 0.2) {
      const r = cam[2] - z;
      const half = (aspectBand === 'tall' ? 0.46 : 0.62) * r + 1.4;
      const dens = D0 * Math.min(1, Math.pow(2.4 / r, 1.25));
      const n = Math.round(half * 2 * 0.2 * dens);
      for (let i = 0; i < n; i++) {
        const x = cam[0] - half + rnd() * half * 2;
        const zz = z - rnd() * 0.2;
        const h = 0.04 + rnd() * 0.055;
        const w = 0.006 + rnd() * 0.004;
        e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(x, 0, zz), q, new THREE.Vector3(w, h, w));
        mats.push(...m4.elements);
        const v = 0.75 + rnd() * 0.45;
        col.setRGB(v * (0.9 + rnd() * 0.15), v, v * (0.85 + rnd() * 0.1));
        cols.push(col.r, col.g, col.b);
      }
    }
    // The low sun leaves most of the lawn in long shadows; a soft green lift keeps the shade green, not black.
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color('#284a14'), emissiveIntensity: 1 });
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = windUniform;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWind;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float hh = position.y * position.y;
           float gust = sin(uWind + ip.x * 0.55 + ip.z * 0.35) * 0.5 + sin(uWind * 1.7 + ip.x * 1.3) * 0.25;
           transformed.x += gust * 0.35 * hh;
           transformed.z += 0.18 * hh;`,
        );
    };
    return { geo: g, mat: material, count: mats.length / 16, matrices: new Float32Array(mats), colors: new Float32Array(cols) };
  }, [phone, aspectBand]);

  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current!;
    im.instanceMatrix.array.set(matrices);
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    im.computeBoundingSphere();
  }, [matrices, colors]);
  useFrame(() => {
    windUniform.value = progress.current * 9;
  });
  return <instancedMesh ref={ref} args={[geo, mat, count]} receiveShadow frustumCulled={false} />;
}
const windUniform = { value: 0 };

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function FrontTree() {
  const { scene } = useGLTF(`${T}tree-front.glb`);
  const [leaf, bark, stem, bark2] = useTex(['leaf.webp', 'bark.webp', 'stem.webp', 'bark2.webp']);
  const obj = useMemo(() => {
    const s = scene.clone(true);
    const meshes: THREE.Mesh[] = [];
    s.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    // Primitive order follows the Blender material slots: bark, twigs, leaves, inner bark.
    const mats = [
      new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ map: stem, roughness: 0.9, color: '#9a8a70' }),
      new THREE.MeshStandardMaterial({ map: leaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, color: new THREE.Color(0.72, 0.95, 0.55) }),
      new THREE.MeshStandardMaterial({ map: bark2, roughness: 0.95 }),
    ];
    meshes.forEach((m, i) => {
      m.material = mats[Math.min(i, mats.length - 1)];
      m.castShadow = true;
      m.receiveShadow = i === 2;
    });
    return s;
  }, [scene, leaf, bark, stem, bark2]);
  // A little further back than in Blender: from the browser's camera its leaning trunk crowded the left edge.
  return <primitive object={obj} position={[-2.6, 0, -2.2]} />;
}

/** The trees behind the fence: cut-out pictures rendered from the same Gleditsia models in Blender. */
function TreeCards() {
  const names = ['v01', 'v02', 'v03b', 'v05', 'v06'];
  const texes = useLoader(THREE.TextureLoader, names.map((n) => `${T}tree_${n}.webp`));
  const mats = useMemo(() => {
    const out: Record<string, THREE.MeshBasicMaterial> = {};
    names.forEach((n, i) => {
      texes[i].colorSpace = THREE.SRGBColorSpace;
      out[n] = new THREE.MeshBasicMaterial({ map: texes[i], alphaTest: 0.5, toneMapped: false, color: new THREE.Color(0.8, 0.95, 0.72) });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texes]);
  const plane = useMemo(() => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), []);
  const cam = HERO.camera.from.pos;
  return (
    <group>
      {HERO.trees.map(([v, x, z, k], i) => {
        const [w, h] = HERO.cards[v];
        // The card's picture has a 2% margin under the trunk: sink it so the trunk meets the ground.
        return <mesh key={i} geometry={plane} material={mats[v]} position={[x, -0.02 * h * k, z]} scale={[w * k, h * k, 1]} rotation={[0, Math.atan2(cam[0] - x, cam[2] - z), 0]} />;
      })}
    </group>
  );
}

function House() {
  const { scene } = useGLTF(`${T}house.glb`);
  const [plaster, plasterN, mud, tiles, tilesN, wood, woodN, door, weave] = useTex(
    ['plaster.webp', 'plaster_n.webp', 'mud.webp', 'tiles.webp', 'tiles_n.webp', 'wood.webp', 'wood_n.webp', 'door.webp', 'weave.webp'],
  );
  const obj = useMemo(() => {
    const s = scene.clone(true);
    const byName: Record<string, THREE.Material> = {
      web_house_mud_plaster: new THREE.MeshStandardMaterial({ map: plaster, normalMap: plasterN, color: new THREE.Color(0.96, 0.78, 0.6), roughness: 0.95 }),
      web_house_lime_band: new THREE.MeshStandardMaterial({ map: plaster, color: '#f1e9da', roughness: 0.9 }),
      web_house_plinth_mud: new THREE.MeshStandardMaterial({ map: mud, color: new THREE.Color(1.3, 1.05, 0.78), roughness: 1 }),
      web_house_clay_tiles: new THREE.MeshStandardMaterial({ map: tiles, normalMap: tilesN, color: new THREE.Color(1.35, 0.95, 0.75), roughness: 0.85 }),
      web_house_rough_wood: new THREE.MeshStandardMaterial({ map: wood, normalMap: woodN, color: new THREE.Color(0.85, 0.74, 0.62), roughness: 0.9 }),
      web_house_door_wood: new THREE.MeshStandardMaterial({ map: door, color: new THREE.Color(0.8, 0.68, 0.58), roughness: 0.8 }),
      web_house_dark: new THREE.MeshStandardMaterial({ color: '#080604', roughness: 1 }),
      web_house_iron: new THREE.MeshStandardMaterial({ color: '#15120f', metalness: 0.8, roughness: 0.55 }),
      web_charpai_weave: new THREE.MeshStandardMaterial({ map: weave, color: '#d9c39a', roughness: 1 }),
    };
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = (m.material as THREE.Material).name;
      m.material = byName[name] ?? byName.web_house_mud_plaster;
      m.castShadow = m.receiveShadow = true;
    });
    return s;
  }, [scene, plaster, plasterN, mud, tiles, tilesN, wood, woodN, door, weave]);
  return <primitive object={obj} />;
}

/** The giant letters, the fence and the tethering post. */
function SetPieces() {
  const { scene } = useGLTF(`${T}set.glb`);
  const obj = useMemo(() => {
    const s = scene.clone(true);
    const letters = new THREE.MeshStandardMaterial({ color: '#efe2cb', roughness: 0.55 });
    const wood = new THREE.MeshStandardMaterial({ color: '#6c5038', roughness: 0.95 });
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.material = (m.material as THREE.Material).name === 'web_letters_cream' ? letters : wood;
      m.castShadow = m.receiveShadow = true;
    });
    return s;
  }, [scene]);
  return <primitive object={obj} />;
}

function Placed({ url, pos, rotY, length }: { url: string; pos: readonly number[]; rotY: number; length?: number }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const s = scene.clone(true);
    s.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    const g = new THREE.Group();
    g.add(s);
    const box = new THREE.Box3().setFromObject(s);
    const k = length ? length / (box.max.x - box.min.x) : 1;
    s.scale.multiplyScalar(k);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
    s.position.set(-c.x, -box.min.y * k, -c.z);
    g.position.set(pos[0], pos[1], pos[2]);
    g.rotation.y = rotY;
    return g;
  }, [scene, pos, rotY, length]);
  return <primitive object={obj} />;
}

function Sun({ phone }: { phone: boolean }) {
  const ref = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const l = ref.current!;
    l.target.position.set(0, 0, -2);
    scene.add(l.target);
    const c = l.shadow.camera;
    c.left = -15;
    c.right = 15;
    c.top = 12;
    c.bottom = -12;
    c.near = 1;
    c.far = 110;
    c.updateProjectionMatrix();
    return () => void scene.remove(l.target);
  }, [scene]);
  const p = SUN.clone().multiplyScalar(45);
  return (
    <directionalLight
      ref={ref}
      position={[p.x, Math.max(p.y, 4), p.z]}
      color="#ffb57a"
      intensity={3.4}
      castShadow
      shadow-mapSize={phone ? [1024, 1024] : [2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.04}
    />
  );
}

function CameraRig({ progress }: { progress: MutableRefObject<number> }) {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const shot = heroShot(progress.current, aspect);
    camera.fov = shot.fov;
    camera.aspect = aspect;
    camera.position.copy(shot.pos);
    camera.lookAt(shot.target);
    camera.updateProjectionMatrix();
  });
  return null;
}

function Bridge({ invalidateRef }: { invalidateRef?: MutableRefObject<(() => void) | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!invalidateRef) return;
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  return null;
}

/** Reports ready after the first frame drawn once warm (so the still can fade out over a real picture). */
function ReadyAfterFrame({ warm, onReady }: { warm: boolean; onReady?: () => void }) {
  const done = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (warm) invalidate();
  }, [warm, invalidate]);
  useFrame(() => {
    if (!warm || done.current) return;
    done.current = true;
    requestAnimationFrame(() => onReady?.());
  });
  return null;
}

export default function VillageScene({ progress, active, phone, onReady, invalidateRef }: Props) {
  const [warm, setWarm] = useState(false);
  return (
    <Canvas
      frameloop={active && warm ? 'demand' : 'never'}
      dpr={phone ? [1, 1.25] : [1, 1.5]}
      shadows="soft"
      camera={{ position: HERO.camera.from.pos as [number, number, number], fov: 34, near: 0.05, far: 600 }}
      gl={{ antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
      aria-hidden="true"
    >
      <Bridge invalidateRef={invalidateRef} />
      <CameraRig progress={progress} />
      <hemisphereLight args={['#ffd9ad', '#2f4a1a', 0.35]} />
      <Sun phone={phone} />
      <Suspense fallback={null}>
        <Sky />
        <Ground />
        <Grass phone={phone} progress={progress} />
        <SetPieces />
        <House />
        <FrontTree />
        <TreeCards />
        <Placed url="/models/gauri.glb" pos={HERO.gauri.pos} rotY={HERO.gauri.rotY} length={HERO.gauri.length} />
        <Placed url="/models/brass-bucket.glb" pos={HERO.bucket.pos} rotY={HERO.bucket.rotY} />
        <Placed url="/models/clay-handi.glb" pos={HERO.handi.pos} rotY={HERO.handi.rotY} />
        <Warmup onWarm={() => setWarm(true)} />
      </Suspense>
      <ReadyAfterFrame warm={warm} onReady={onReady} />
    </Canvas>
  );
}
