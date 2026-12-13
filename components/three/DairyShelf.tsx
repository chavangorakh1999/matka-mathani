'use client';

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { catalog, type Product, type Variant } from '@/lib/catalog';
import { DairyModel, PACK_MODEL_URLS } from './DairyModels';
import { Warmup } from './Warmup';
import { Splashes, type SplashApi } from './Splashes';

// The dairy shelf in WebGL. As the section scrolls in, each product drops onto its slot on a wooden
// rack and lands with a splash in its own colour; then the camera travels along the shelves. Picking a
// product lifts it off the shelf and flies it to the front of the camera with a bigger splash, where
// it turns slowly while the rack dims behind it; putting it back flies it home.

const SHELF_Y = [2.25, 0];
const SLOT_X = [-3.1, 0, 3.1];
const SLOTS: [number, number, number][] = [
  [SLOT_X[0], SHELF_Y[0], 0], // milk
  [SLOT_X[1], SHELF_Y[0], 0], // dahi
  [SLOT_X[2], SHELF_Y[0], 0], // makkhan
  [SLOT_X[0], SHELF_Y[1], 0], // chaas
  [SLOT_X[1], SHELF_Y[1], 0], // ghee
  [SLOT_X[2], SHELF_Y[1], 0], // paneer
];
const ORDER = ['milk', 'dahi', 'makkhan', 'chaas', 'ghee', 'paneer'];
const SHELF_SCALE = 0.72;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOutBounce = (x: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export type ShelfProps = {
  /** Section scroll progress 0..1, written by ScrollTrigger (a ref, so scrolling never re-renders React). */
  progress: MutableRefObject<number>;
  selected: string | null;
  variant: Variant | null;
  onPick: (id: string) => void;
  /** Reports which product the camera is passing, for the caption. */
  onPassing?: (id: string) => void;
  compact: boolean;
  /** False while the section is off screen: the scene stops drawing. */
  active?: boolean;
};

// Floor level: the bottom of the rack model when its shelves sit at SHELF_Y.
const FLOOR_Y = -0.712;

/**
 * The rack model (public/models/rack.glb, a three-shelf wooden rack generated 1 unit wide): its
 * middle and bottom shelves are matched to SHELF_Y. It is stretched in width (and depth) to hold
 * three products a shelf; the wood grain runs along the planks, so the stretch doesn't show.
 */
function RackModel() {
  const gltf = useGLTF('/models/rack.glb');
  const rack = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    const h = box.max.y - box.min.y;
    // Shelf tops measured on the model: 0.105, 0.437 and 0.745 of its 0.858 height.
    const bottom = box.min.y + (0.105 / 0.858) * h;
    const middle = box.min.y + (0.437 / 0.858) * h;
    const ky = (SHELF_Y[0] - SHELF_Y[1]) / (middle - bottom);
    const kx = 10.3 / (box.max.x - box.min.x);
    const kz = 1.25 / (box.max.z - box.min.z);
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false; // its shadow on the wall cost a full extra pass of the biggest mesh
        m.receiveShadow = true;
      }
    });
    s.scale.set(kx, ky, kz);
    s.position.set(-c.x * kx, SHELF_Y[1] - bottom * ky, -c.z * kz);
    return s;
  }, [gltf.scene]);
  return <primitive object={rack} />;
}

/** Shelves made in code: shown until the rack model has loaded. */
function ShelvesInCode() {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.75 }), []);
  const woodLight = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.7 }), []);
  return (
    <group>
      {[-4.85, 4.85].map((x) =>
        [-0.5, 0.5].map((z) => (
          <mesh key={`${x}${z}`} position={[x, (FLOOR_Y + 4.6) / 2, z]} material={wood} castShadow>
            <boxGeometry args={[0.16, 4.6 - FLOOR_Y, 0.16]} />
          </mesh>
        )),
      )}
      {[...SHELF_Y, 4.5].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh position={[0, -0.06, 0]} material={woodLight} castShadow receiveShadow>
            <boxGeometry args={[9.9, 0.12, 1.2]} />
          </mesh>
          <mesh position={[0, -0.02, 0.6]} material={wood}>
            <boxGeometry args={[9.9, 0.2, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Rack() {
  return (
    <group>
      {/* Back wall: lime-washed mud with a painted border */}
      <mesh position={[0, 1.6, -1.2]} receiveShadow>
        <planeGeometry args={[30, 12]} />
        <meshStandardMaterial color="#e8dcc3" roughness={1} />
      </mesh>
      <mesh position={[0, FLOOR_Y + 0.5, -1.19]}>
        <planeGeometry args={[30, 0.08]} />
        <meshStandardMaterial color="#b5653a" roughness={1} />
      </mesh>
      {/* Floor */}
      <mesh position={[0, FLOOR_Y, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 12]} />
        <meshStandardMaterial color="#cdb894" roughness={1} />
      </mesh>
      <Suspense fallback={<ShelvesInCode />}>
        <RackModel />
      </Suspense>
      {/* Price tags on the shelf lips */}
      {SLOTS.map((s, i) => (
        <mesh key={i} position={[s[0], s[1] - 0.06, 0.64]}>
          <boxGeometry args={[0.7, 0.14, 0.01]} />
          <meshStandardMaterial color="#fbf6ec" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** One product: drops onto its slot, splashes on landing, and flies to the front when picked. */
function ShelfItem({
  product,
  index,
  progress,
  selected,
  variant,
  splash,
  onPick,
  dim,
  compact,
}: {
  product: Product;
  index: number;
  progress: MutableRefObject<number>;
  selected: boolean;
  variant: Variant | null;
  splash: MutableRefObject<SplashApi | null>;
  onPick: (id: string) => void;
  dim: MutableRefObject<number>;
  compact: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const slot = useMemo(() => new THREE.Vector3(...SLOTS[index]), [index]);
  const landed = useRef(false);
  const fly = useRef(0); // 0 on shelf .. 1 at the front
  const arrived = useRef(false);
  const hover = useRef(0);
  const hovered = useRef(false);
  const { camera } = useThree();
  const front = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const kind = selected && variant ? variant.model : product.variants[0].model;
  const frontScale = selected && variant ? variant.scale : 1;

  useFrame((state, dtRaw) => {
    const g = group.current;
    const n = inner.current;
    if (!g || !n) return;
    const dt = Math.min(dtRaw, 1 / 30);
    const p = progress.current;

    // Drop in: one after another over the first part of the section.
    const start = 0.03 + index * 0.05;
    const d = seg(p, start, start + 0.11);
    const dropY = (1 - easeOutBounce(d)) * 7;
    if (d >= 0.36 && !landed.current) {
      landed.current = true;
      splash.current?.emit(slot, product.liquid, { count: product.splash === 'solid' ? 26 : 48, power: 0.8, solid: product.splash === 'solid' });
    }
    if (d < 0.2) landed.current = false;

    // Fly to the front of the camera and back.
    fly.current = THREE.MathUtils.damp(fly.current, selected ? 1 : 0, 3.2, dt);
    const f = easeInOut(clamp(fly.current));
    camera.getWorldDirection(fwd);
    right.crossVectors(fwd, camera.up).normalize();
    front.copy(camera.position).addScaledVector(fwd, 5.2).addScaledVector(right, compact ? 0 : 1.25).addScaledVector(camera.up, compact ? -0.1 : -0.75);
    tmp.copy(slot).setY(slot.y + dropY);
    // An arc: up and out, then in.
    const arc = Math.sin(f * Math.PI) * 1.1;
    g.position.lerpVectors(tmp, front, f);
    g.position.y += arc;
    if (selected && f > 0.97 && !arrived.current) {
      arrived.current = true;
      splash.current?.emit(new THREE.Vector3(g.position.x, g.position.y, g.position.z), product.liquid, {
        count: product.splash === 'solid' ? 40 : 90,
        power: 1.1,
        size: 0.55,
        solid: product.splash === 'solid',
      });
    }
    if (!selected) arrived.current = false;

    hover.current = THREE.MathUtils.damp(hover.current, hovered.current && !selected ? 1 : 0, 8, dt);
    const s = THREE.MathUtils.lerp(SHELF_SCALE, (compact ? 0.62 : 0.8) * frontScale, f) * (1 + hover.current * 0.05);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 7, dt));
    n.position.y = hover.current * 0.12;
    // Turn: a spin while flying, then a slow turn at the front; at rest on the shelf a little angle.
    n.rotation.y = THREE.MathUtils.lerp(-0.25 + Math.sin(state.clock.elapsedTime * 0.6 + index) * 0.04, state.clock.elapsedTime * 0.5, f) + f * (1 - f) * 6;
    g.visible = selected || dim.current < 0.98 || f > 0.01;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = true;
    document.body.style.cursor = 'pointer';
  };
  const out = () => {
    hovered.current = false;
    document.body.style.cursor = '';
  };

  return (
    <group ref={group} onPointerOver={over} onPointerOut={out} onClick={(e) => { e.stopPropagation(); onPick(product.id); }}>
      <group ref={inner}>
        <DairyModel kind={kind} />
      </group>
    </group>
  );
}

function Rig({ progress, selected, onPassing, compact, dim }: { progress: MutableRefObject<number>; selected: string | null; onPassing?: (id: string) => void; compact: boolean; dim: MutableRefObject<number> }) {
  const { camera, scene } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const lastPassing = useRef('');
  const key = useRef<THREE.SpotLight>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  useEffect(() => {
    scene.fog = new THREE.Fog('#efe4cf', 9, 26);
  }, [scene]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30);
    const p = progress.current;
    // Wide establishing shot while products drop in, then travel along the shelves left to right.
    const travel = easeInOut(seg(p, 0.42, 0.96));
    const intro = easeInOut(seg(p, 0.3, 0.45));
    const wideZ = compact ? 15 : 11.5;
    const nearZ = compact ? 9.6 : 8.4;
    // On desktop the text column covers the left third, so the camera sits left of the rack's centre.
    const offset = compact ? 0 : -2.2;
    const x = THREE.MathUtils.lerp(offset, THREE.MathUtils.lerp(-3.1, 3.1, travel) + offset * 0.7, intro);
    const y = THREE.MathUtils.lerp(1.7, 1.25 + Math.sin(travel * Math.PI * 2) * 0.5, intro);
    const z = THREE.MathUtils.lerp(wideZ, nearZ, intro);
    const mx = state.pointer.x * 0.25;
    const my = state.pointer.y * 0.15;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, x + mx, 4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y + my, 4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 4, dt);
    look.set(camera.position.x + (compact ? 0 : 0.4), 1.15, 0);
    camera.lookAt(look);

    // Rack dims while a product is held at the front.
    dim.current = THREE.MathUtils.damp(dim.current, selected ? 1 : 0, 4, dt);
    if (amb.current) amb.current.intensity = 0.55 - dim.current * 0.35;
    if (key.current) {
      key.current.position.set(camera.position.x - 2, 6, 5);
      key.current.target.position.set(camera.position.x, 1, 0);
      key.current.target.updateMatrixWorld();
    }

    if (onPassing && intro > 0.5) {
      // The product nearest to where the camera is looking.
      let best = 0;
      let bestD = Infinity;
      SLOTS.forEach(([sx, sy], k) => {
        const d = Math.hypot(sx - look.x, (sy + 0.8 - camera.position.y) * 1.4);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      const id = ORDER[best];
      if (id && id !== lastPassing.current) {
        lastPassing.current = id;
        onPassing(id);
      }
    }
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.55} />
      <spotLight ref={key} intensity={60} angle={0.75} penumbra={0.8} color="#ffe2b8" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 4, 6]} intensity={0.9} color="#ffd9a8" />
    </>
  );
}

/** Waits for every model on the shelf, then warms the scene up (shaders, textures) before it is seen. */
function ModelsReady() {
  useGLTF(['/models/rack.glb', ...PACK_MODEL_URLS]);
  return <Warmup />;
}

export default function DairyShelf({ progress, selected, variant, onPick, onPassing, compact, active = true }: ShelfProps) {
  const splash = useRef<SplashApi | null>(null);
  const dim = useRef(0);
  const items = ORDER.map((id) => catalog.find((p) => p.id === id)!);

  return (
    <Canvas shadows frameloop={active ? 'always' : 'never'} dpr={[1, 1.5]} camera={{ position: [0, 1.7, 11.5], fov: 34 }} gl={{ antialias: true, alpha: false }} aria-hidden="true" onPointerMissed={() => undefined}>
      <color attach="background" args={['#efe4cf']} />
      <Rig progress={progress} selected={selected} onPassing={onPassing} compact={compact} dim={dim} />
      <Rack />
      {items.map((p, i) => (
        <ShelfItem
          key={p.id}
          product={p}
          index={i}
          progress={progress}
          selected={selected === p.id}
          variant={selected === p.id ? variant : null}
          splash={splash}
          onPick={onPick}
          dim={dim}
          compact={compact}
        />
      ))}
      <Splashes ref={splash} />
      <Suspense fallback={null}>
        <ModelsReady />
      </Suspense>
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.6} color="#ffd9a8" position={[-5, 3, 3]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1} color="#fff4e6" position={[5, 2, 4]} scale={[3, 4, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#ffe2b8" position={[0, 6, 2]} scale={4} />
      </Environment>
    </Canvas>
  );
}

useGLTF.preload('/models/rack.glb');
