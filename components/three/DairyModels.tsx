'use client';

import { Suspense, useMemo } from 'react';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { ModelKind } from '@/lib/catalog';
import { ClayPot, useClayPot } from './ClayPot';

// Procedural models of the line (the dahi matka uses the generated clay handi, with the procedural pot as its fallback). Every model stands with its
// base at y = 0 and is about 1.6–2 units tall. Labels are drawn on canvases in the site's fonts.

const CLAY = '#b5653a';
const KHET = '#1f5a35';
const CREAM = '#fbf6ec';

/** Revolve a 2D outline (x = radius, y = height) into a solid of revolution. */
function lathe(points: [number, number][], segments = 72) {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );
}

const fontVar = (name: string, fallback: string) => {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
};

/**
 * A paper label texture for a band of this radius and height. The print repeats twice around the band
 * (front and back), so it reads whole from the front at any radius; the lettering is squeezed or
 * widened to the band's proportions so it never stretches.
 */
function useLabel(title: string, sub: string, radius: number, height: number, bg = CREAM, ink = '#2b1a0e', accent = KHET) {
  return useMemo(() => {
    const aspect = (Math.PI * radius) / Math.max(0.01, height); // one copy: half the circumference
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, c.width, 18);
    ctx.fillRect(0, c.height - 18, c.width, 18);
    ctx.textAlign = 'center';
    // Canvas is 4:1; one copy spans `aspect`:1 in the world, so pre-squeeze x by 4 / aspect.
    ctx.translate(512, 0);
    ctx.scale(Math.min(1.6, 4 / aspect), 1);
    ctx.translate(-512, 0);
    ctx.fillStyle = ink;
    ctx.font = `64px ${fontVar('--font-anton', 'Impact, sans-serif')}`;
    ctx.fillText('MATKA & MATHANI', 512, 112);
    ctx.font = `italic 56px ${fontVar('--font-tiro', 'Georgia, serif')}`;
    ctx.fillStyle = accent;
    ctx.fillText(title, 512, 178);
    ctx.font = `600 26px ${fontVar('--font-mukta', 'sans-serif')}`;
    ctx.fillStyle = ink;
    ctx.fillText(sub.toUpperCase(), 512, 222);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    tex.offset.set(0.5, 0); // keeps a copy's middle at the band's front (u = 0.5)
    return tex;
  }, [title, sub, radius, height, bg, ink, accent]);
}

function useGlass() {
  return useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.06,
        transmission: 1,
        thickness: 0.2,
        ior: 1.45,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      }),
    [],
  );
}

/** Label band: an open cylinder facing the camera with the texture's middle. */
function Label({ radius, y, height, title, sub }: { radius: number; y: number; height: number; title: string; sub: string }) {
  const map = useLabel(title, sub, radius, height);
  return (
    <mesh position={[0, y, 0]} rotation={[0, Math.PI, 0]}>
      <cylinderGeometry args={[radius, radius, height, 72, 1, true]} />
      <meshStandardMaterial map={map ?? undefined} color={map ? '#ffffff' : CREAM} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
}

function MilkBottle() {
  const glassM = useGlass();
  const glass = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.5, 0],
        [0.56, 0.05],
        [0.58, 0.2],
        [0.58, 1.05],
        [0.5, 1.3],
        [0.3, 1.5],
        [0.24, 1.62],
        [0.24, 1.76],
        [0.27, 1.79],
      ]),
    [],
  );
  const milk = useMemo(
    () =>
      lathe([
        [0, 0.04],
        [0.53, 0.04],
        [0.55, 0.2],
        [0.55, 1.03],
        [0.47, 1.26],
        [0.28, 1.44],
        [0, 1.44],
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={milk} castShadow>
        <meshPhysicalMaterial color="#fbf8f0" roughness={0.4} clearcoat={0.3} sheen={0.5} sheenColor="#ffffff" />
      </mesh>
      <mesh geometry={glass} material={glassM} />
      <mesh position={[0, 1.83, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.12, 48]} />
        <meshStandardMaterial color={KHET} metalness={0.5} roughness={0.35} />
      </mesh>
      <Label radius={0.585} y={0.6} height={0.5} title="Doodh" sub="A2 cow milk" />
    </group>
  );
}

function ChaasBottle() {
  const glassM = useGlass();
  const glass = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.56, 0],
        [0.62, 0.06],
        [0.64, 0.25],
        [0.64, 0.95],
        [0.56, 1.12],
        [0.32, 1.26],
        [0.3, 1.4],
        [0.33, 1.43],
      ]),
    [],
  );
  const drink = useMemo(
    () =>
      lathe([
        [0, 0.04],
        [0.6, 0.04],
        [0.61, 0.25],
        [0.61, 0.92],
        [0.53, 1.08],
        [0, 1.08],
      ]),
    [],
  );
  // Mint and jeera flecks suspended in the chaas.
  const flecks = useMemo(() => {
    const pts: [number, number, number][] = [];
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.5;
      pts.push([Math.cos(a) * d, 0.15 + r() * 0.85, Math.sin(a) * d]);
    }
    return pts;
  }, []);
  return (
    <group>
      <mesh geometry={drink}>
        <meshPhysicalMaterial color="#eef1df" roughness={0.3} transmission={0.35} thickness={1} />
      </mesh>
      {flecks.map((p, i) => (
        <mesh key={i} position={p} scale={[0.025, 0.012, 0.025]}>
          <sphereGeometry args={[1, 6, 4]} />
          <meshStandardMaterial color={i % 3 ? '#4f8a3a' : '#7a4a22'} roughness={0.8} />
        </mesh>
      ))}
      <mesh geometry={glass} material={glassM} />
      <mesh position={[0, 1.48, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.12, 48]} />
        <meshStandardMaterial color={CREAM} roughness={0.5} />
      </mesh>
      <Label radius={0.645} y={0.55} height={0.42} title="Chaas" sub="Masala buttermilk" />
    </group>
  );
}

/**
 * Dahi: the generated clay handi (ClayPot) with set curd inside, under a muslin cloth tied with string.
 * The cloth follows the pot's measured outline and hangs in soft folds. Until the model has loaded the
 * procedural matka below stands in.
 */
function ClayMatka() {
  const H = 1.24;
  const { inside } = useClayPot();
  const k = H / 0.18;
  const outer = (hm: number) => (inside(hm) / 0.9) * k; // outside radius in scene units
  const { cloth, stringY, stringR } = useMemo(() => {
    const top = H;
    const pts: [number, number][] = [
      [0, top + 0.1],
      [outer(0.178) * 0.5, top + 0.09],
      [outer(0.178) * 0.85, top + 0.055],
      [outer(0.178) + 0.025, top + 0.0],
    ];
    // Down the neck and shoulder, just outside the clay, flaring at the hem.
    for (let i = 1; i <= 8; i++) {
      const hm = 0.178 - i * 0.006;
      const flare = Math.max(0, i - 4) * 0.012;
      pts.push([outer(hm) + 0.022 + flare, hm * k]);
    }
    const g = lathe(pts, 120);
    // Soft folds below the string: push the radius in and out around the pot.
    const pos = g.getAttribute('position');
    const v = new THREE.Vector3();
    const sy = (0.178 - 0.012) * k;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const below = Math.max(0, (sy - v.y) / (0.04 * k));
      if (below <= 0) continue;
      const a = Math.atan2(v.z, v.x);
      const f = 1 + Math.min(1, below) * (0.035 * Math.sin(a * 11) + 0.018 * Math.sin(a * 5 + 1.3));
      pos.setXYZ(i, v.x * f, v.y - Math.min(1, below) * 0.02 * (1 + Math.sin(a * 7)), v.z * f);
    }
    g.computeVertexNormals();
    return { cloth: g, stringY: sy, stringR: outer(0.166) + 0.03 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inside]);
  return (
    <group>
      <ClayPot height={H} level={0.82} surface="#fbf6ea" tint="#a3948c" />
      <mesh geometry={cloth} castShadow>
        <meshStandardMaterial color="#f1e9d8" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, stringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[stringR, 0.018, 8, 96]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.9} />
      </mesh>
      {/* Paper tag on the string */}
      <mesh position={[stringR * 0.55, stringY - 0.2, stringR * 0.86]} rotation={[0.1, 0.56, -0.12]}>
        <boxGeometry args={[0.26, 0.16, 0.01]} />
        <meshStandardMaterial color={CREAM} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Matka() {
  const pot = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.34, 0],
        [0.6, 0.16],
        [0.78, 0.48],
        [0.77, 0.84],
        [0.6, 1.08],
        [0.44, 1.17],
        [0.47, 1.25],
        [0.5, 1.3],
      ]),
    [],
  );
  const cloth = useMemo(
    () =>
      lathe([
        [0, 1.4],
        [0.3, 1.38],
        [0.5, 1.32],
        [0.56, 1.2],
        [0.6, 1.05],
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={pot} castShadow receiveShadow>
        <meshStandardMaterial color={CLAY} roughness={0.88} />
      </mesh>
      {/* Painted bands */}
      {[0.62, 0.7].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.785, 0.012, 8, 96]} />
          <meshStandardMaterial color={CREAM} roughness={0.9} />
        </mesh>
      ))}
      <mesh geometry={cloth} castShadow>
        <meshStandardMaterial color="#f1e9d8" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.535, 0.018, 8, 64]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.9} />
      </mesh>
      {/* Paper tag on the string */}
      <mesh position={[0.3, 0.95, 0.52]} rotation={[0.1, -0.5, -0.12]}>
        <boxGeometry args={[0.26, 0.16, 0.01]} />
        <meshStandardMaterial color={CREAM} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Butter() {
  const dish = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.72, 0],
        [0.84, 0.05],
        [0.92, 0.26],
        [0.86, 0.29],
        [0.76, 0.13],
        [0, 0.13],
      ]),
    [],
  );
  return (
    <group scale={1.25}>
      <mesh geometry={dish} castShadow receiveShadow>
        <meshStandardMaterial color={CLAY} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.15, 0]} scale={[0.82, 0.035, 0.6]} rotation={[0, 0.4, 0]}>
        <sphereGeometry args={[1, 32, 12]} />
        <meshStandardMaterial color="#3f7a33" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.16, 0]} scale={[0.55, 0.38, 0.5]} castShadow>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#f6e7a8" roughness={0.45} clearcoat={0.2} />
      </mesh>
      {/* A spoon's swirl on top */}
      <mesh position={[0.05, 0.5, 0.02]} rotation={[Math.PI / 2.2, 0, 0.3]}>
        <torusGeometry args={[0.16, 0.025, 8, 32, Math.PI * 1.4]} />
        <meshPhysicalMaterial color="#f3e19a" roughness={0.45} />
      </mesh>
    </group>
  );
}

function Paneer() {
  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.7, 0.1, 1.15]} />
        <meshStandardMaterial color="#9b6b42" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.115, 0]} rotation={[0, 0.06, 0]}>
        <boxGeometry args={[1.5, 0.02, 1.0]} />
        <meshStandardMaterial color="#efe7d6" roughness={1} />
      </mesh>
      <RoundedBox args={[1.2, 0.5, 0.82]} radius={0.07} smoothness={4} position={[0, 0.38, 0]} castShadow>
        <meshStandardMaterial color="#f7f3e8" roughness={0.75} />
      </RoundedBox>
      {/* Muslin weave marks pressed into the top */}
      {[-0.3, -0.1, 0.1, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.632, 0]}>
          <boxGeometry args={[0.012, 0.004, 0.74]} />
          <meshStandardMaterial color="#e6dcc6" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function GheeJar() {
  const glassM = useGlass();
  const glass = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.7, 0],
        [0.78, 0.06],
        [0.82, 0.2],
        [0.82, 1.38],
        [0.76, 1.48],
        [0.64, 1.54],
        [0.64, 1.66],
      ]),
    [],
  );
  const ghee = useMemo(
    () =>
      lathe([
        [0, 0.05],
        [0.75, 0.05],
        [0.78, 0.2],
        [0.78, 1.3],
        [0, 1.3],
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={ghee} castShadow>
        <meshPhysicalMaterial color="#e3a72f" roughness={0.3} transmission={0.25} thickness={1.2} clearcoat={0.5} />
      </mesh>
      <mesh geometry={glass} material={glassM} />
      <mesh position={[0, 1.74, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.2, 72]} />
        <meshStandardMaterial color={KHET} metalness={0.3} roughness={0.4} />
      </mesh>
      <Label radius={0.825} y={0.72} height={0.5} title="Bilona ghee" sub="Cultured · hand-churned" />
    </group>
  );
}

function SteelDolchi() {
  const body = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.78, 0],
        [0.84, 0.08],
        [0.86, 0.3],
        [0.86, 1.3],
        [0.8, 1.42],
        [0.66, 1.5],
        [0.66, 1.6],
        [0, 1.6],
      ]),
    [],
  );
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9dcdf', metalness: 1, roughness: 0.22 }), []);
  return (
    <group>
      <mesh geometry={body} material={steel} castShadow />
      {[0.42, 1.16].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
          <torusGeometry args={[0.865, 0.017, 12, 96]} />
        </mesh>
      ))}
      <mesh position={[0, 1.66, 0]} material={steel} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.12, 72]} />
      </mesh>
      <mesh position={[0, 1.77, 0]} material={steel}>
        <sphereGeometry args={[0.09, 24, 12]} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <torusGeometry args={[0.88, 0.024, 12, 72, Math.PI]} />
        <meshStandardMaterial color="#b9bdc1" metalness={1} roughness={0.3} />
      </mesh>
    </group>
  );
}

// Generated product models (public/models). Each is one mesh, normalised by the generator to 1 unit
// tall, with a blank cream label band; the site prints its own label over that band. `label` is the
// band's centre and height as fractions of the model's height (measured from the texture).
type GlbSpec = {
  url: string;
  /** Height in shelf units, or width when `fitWidth` is set. */
  size: number;
  fitWidth?: boolean;
  label?: { title: string; sub: string; y: number; h: number };
};

const GLB: Partial<Record<ModelKind, GlbSpec>> = {
  bottle: { url: '/models/milk-bottle.glb', size: 1.9, label: { title: 'Doodh', sub: 'A2 cow milk', y: 0.425, h: 0.24 } },
  chaas: { url: '/models/chaas-bottle.glb', size: 1.6, label: { title: 'Chaas', sub: 'Masala buttermilk', y: 0.41, h: 0.22 } },
  jar: { url: '/models/ghee-jar.glb', size: 1.84, label: { title: 'Bilona ghee', sub: 'Cultured · hand-churned', y: 0.425, h: 0.3 } },
  butter: { url: '/models/makkhan-dish.glb', size: 2.05, fitWidth: true },
  dolchi: { url: '/models/ghee-dolchi.glb', size: 1.85 },
  paneer: { url: '/models/paneer-board.glb', size: 1.9, fitWidth: true },
};

function GlbProduct({ spec }: { spec: GlbSpec }) {
  const gltf = useGLTF(spec.url);
  const { holder, height, bandR } = useMemo(() => {
    const s = gltf.scene.clone(true);
    s.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(s);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const k = spec.size / (spec.fitWidth ? Math.max(size.x, size.z) : size.y);
    // The label band's radius: the widest point of the model within the band.
    let r = 0;
    if (spec.label) {
      const lo = box.min.y + size.y * (spec.label.y - spec.label.h / 2);
      const hi = box.min.y + size.y * (spec.label.y + spec.label.h / 2);
      const v = new THREE.Vector3();
      s.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const pos = m.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i += 2) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          if (v.y > lo && v.y < hi) r = Math.max(r, Math.hypot(v.x - c.x, v.z - c.z));
        }
      });
    }
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    s.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    s.scale.setScalar(k);
    const h = new THREE.Group();
    h.add(s);
    return { holder: h, height: size.y * k, bandR: r * k };
  }, [gltf.scene, spec]);
  return (
    <group>
      <primitive object={holder} />
      {spec.label && <Label radius={bandR * 1.012} y={height * spec.label.y} height={height * spec.label.h} title={spec.label.title} sub={spec.label.sub} />}
    </group>
  );
}

export function DairyModel({ kind }: { kind: ModelKind }) {
  const spec = GLB[kind];
  const fallback = <ProceduralModel kind={kind} />;
  if (!spec) return fallback;
  return (
    <Suspense fallback={fallback}>
      <GlbProduct spec={spec} />
    </Suspense>
  );
}

function ProceduralModel({ kind }: { kind: ModelKind }) {
  switch (kind) {
    case 'bottle':
      return <MilkBottle />;
    case 'chaas':
      return <ChaasBottle />;
    case 'matka':
      return (
        <Suspense fallback={<Matka />}>
          <ClayMatka />
        </Suspense>
      );
    case 'butter':
      return <Butter />;
    case 'paneer':
      return <Paneer />;
    case 'jar':
      return <GheeJar />;
    case 'dolchi':
      return <SteelDolchi />;
  }
}

for (const spec of Object.values(GLB)) if (spec) useGLTF.preload(spec.url);

/** Every model file the packs use (the dahi matka's clay handi included). */
export const PACK_MODEL_URLS = [...Object.values(GLB).map((s) => s!.url), '/models/clay-handi.glb'];
