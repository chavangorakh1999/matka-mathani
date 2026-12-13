'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DairyModel, PACK_MODEL_URLS } from './DairyModels';
import { Warmup } from './Warmup';
import { FLY, LANDED, type FlyDetail } from '@/lib/basket-fly';

// Add to basket: the wicker basket drops out of the header button, a small copy of the pack arcs from
// the card into it, the basket dips, throws a few drops in the product's colour and rises back into the
// button. Drawn in screen pixels on a full-screen transparent canvas that exists only while it plays.

const URL = '/models/wicker-basket.glb';
const DURATION = 1.7; // seconds
const BASKET_PX = 104; // width on screen
const PACK_PX = 74; // pack height leaving the card
const PACK_END_PX = 40; // pack height going in
const PACK_UNITS = 1.8; // procedural packs are about this tall

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const backOut = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;

type Flight = FlyDetail & { id: number; bx: number; by: number };

/** Screen px → world: x right, y up, so a screen y becomes -y. */
function PixelCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const c = camera as THREE.OrthographicCamera;
    c.left = 0;
    c.right = size.width;
    c.top = 0;
    c.bottom = -size.height;
    c.near = -2000;
    c.far = 2000;
    c.position.set(0, 0, 0);
    c.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Scene({ f, onDone }: { f: Flight; onDone: () => void }) {
  const gltf = useGLTF(URL);
  const { basket, unit, rimY } = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    s.position.set(-c.x, -box.min.y, -c.z);
    const g = new THREE.Group();
    g.add(s);
    const w = box.max.x - box.min.x;
    // The bowl rim sits a little under half the height (the handle makes up the rest).
    return { basket: g, unit: BASKET_PX / w, rimY: (box.max.y - box.min.y) * 0.46 };
  }, [gltf.scene]);

  const holder = useRef<THREE.Group>(null);
  const pack = useRef<THREE.Group>(null);
  const drops = useRef<(THREE.Mesh | null)[]>([]);
  const dropData = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
        const sp = 90 + Math.random() * 120;
        return { vx: Math.cos(a) * sp * 0.9, vy: 160 + Math.random() * 190, vz: Math.sin(a) * sp, r: 3 + Math.random() * 3.5 };
      }),
    [],
  );
  const dropMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: f.liquid, roughness: 0.15, metalness: 0, transparent: true }),
    [f.liquid],
  );
  const t0 = useRef<number | null>(null);
  const landed = useRef(false);

  useFrame((state) => {
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    // window.__mmFlySpeed slows the flight down for screenshots in tests.
    const speed = (window as unknown as { __mmFlySpeed?: number }).__mmFlySpeed ?? 1;
    const t = ((state.clock.elapsedTime - t0.current) * speed) / DURATION;
    const h = holder.current;
    const p = pack.current;
    if (!h || !p) return;
    if (t >= 1) {
      onDone();
      return;
    }

    // Basket: pops down out of the button, dips when the pack lands, goes back up into it.
    const inK = backOut(seg(t, 0, 0.22));
    const outK = easeInOut(seg(t, 0.78, 1));
    const land = seg(t, 0.56, 0.72);
    const dip = Math.sin(land * Math.PI) * (1 - land * 0.4);
    const homeY = -f.by;
    const btnY = -(f.by - 64);
    const y = THREE.MathUtils.lerp(btnY, homeY, inK) + (btnY - homeY) * outK - dip * 9;
    const s = unit * Math.max(0.001, (0.25 + 0.75 * inK) * (1 - 0.8 * outK));
    h.position.set(f.bx, y - rimY * s * 0.5, 0);
    h.scale.set(s * (1 + dip * 0.06), s * (1 - dip * 0.08), s * (1 + dip * 0.06));
    h.rotation.set(0.42, Math.sin(t * 5) * 0.12 + 0.3, Math.sin(land * Math.PI * 2) * 0.05 * (1 - land));

    // The pack: from the card, along an arc, into the basket mouth (the front wall hides it as it sinks).
    const k = seg(t, 0.12, 0.6);
    const e = easeInOut(k);
    const mouthX = f.bx;
    const mouthY = homeY + rimY * unit * 0.5 * 0.2;
    const x0 = f.x;
    const y0 = -f.y;
    const px = THREE.MathUtils.lerp(x0, mouthX, e);
    const lift = Math.min(260, Math.abs(y0 - mouthY) * 0.5 + 140);
    const py = THREE.MathUtils.lerp(y0, mouthY, e) + Math.sin(Math.PI * Math.min(1, e * 1.08)) * lift - seg(t, 0.56, 0.68) * 40;
    const size = THREE.MathUtils.lerp(PACK_PX, PACK_END_PX, e) / PACK_UNITS;
    p.visible = t > 0.1 && t < 0.7;
    p.position.set(px, py - size * PACK_UNITS * 0.5, 40 - 60 * seg(t, 0.5, 0.62));
    p.scale.setScalar(size * (t < 0.16 ? easeOut(seg(t, 0.1, 0.16)) : 1));
    p.rotation.set(0.25, e * Math.PI * 2.2, (1 - e) * 0.4 - 0.2);

    if (!landed.current && t > 0.58) {
      landed.current = true;
      window.dispatchEvent(new Event(LANDED));
    }

    // Drops thrown up from the mouth.
    const dt = Math.max(0, (t - 0.58) * DURATION);
    const show = t > 0.58 && t < 0.95;
    dropMat.opacity = 1 - seg(t, 0.8, 0.95);
    dropData.forEach((d, i) => {
      const m = drops.current[i];
      if (!m) return;
      m.visible = show;
      m.position.set(mouthX + d.vx * dt, mouthY + 6 + d.vy * dt - 620 * dt * dt, 60 + d.vz * dt * 0.3);
      m.scale.setScalar(d.r * (1 - 0.5 * seg(t, 0.6, 0.95)));
    });
  });

  return (
    <>
      <group ref={holder}>
        <primitive object={basket} />
      </group>
      <group ref={pack} visible={false}>
        <group position={[0, 0, 0]}>
          <DairyModel kind={f.kind} />
        </group>
      </group>
      {dropData.map((_, i) => (
        <mesh key={i} ref={(m) => (drops.current[i] = m)} material={dropMat} visible={false}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      ))}
    </>
  );
}

export default function BasketFlight() {
  const [flight, setFlight] = useState<Flight | null>(null);
  const [warm, setWarm] = useState(false);
  const n = useRef(0);

  useEffect(() => {
    const onFly = (e: Event) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.dispatchEvent(new Event(LANDED));
        return;
      }
      const d = (e as CustomEvent<FlyDetail>).detail;
      const btn = document.querySelector('.basket-btn')?.getBoundingClientRect();
      const bx = btn ? btn.left + btn.width / 2 : window.innerWidth - 80;
      const by = btn ? btn.bottom + 64 : 120;
      setFlight({ ...d, id: ++n.current, bx, by });
    };
    window.addEventListener(FLY, onFly);
    return () => window.removeEventListener(FLY, onFly);
  }, []);

  // The canvas stays mounted and idle (frameloop 'never') between flights, so a flight never pays for
  // creating a WebGL context, compiling shaders or uploading textures: all of that is done once, off
  // screen, by Warmup on the basket and every pack, which are then removed.
  return (
    <div className={`basket-flight${flight ? '' : ' is-idle'}`} aria-hidden="true">
      <Canvas frameloop={flight ? 'always' : 'never'} orthographic dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ position: [0, 0, 0] }}>
        <PixelCamera />
        <ambientLight intensity={0.5} />
        <directionalLight position={[-300, 600, 800]} intensity={1.6} color="#fff1dc" />
        <Environment resolution={64}>
          <Lightformer form="rect" intensity={2.2} color="#ffd9a8" position={[-5, 3, 3]} scale={[4, 6, 1]} />
          <Lightformer form="rect" intensity={1} color="#fff4e6" position={[5, 2, 4]} scale={[3, 4, 1]} />
        </Environment>
        {!warm && (
          <Suspense fallback={null}>
            <WarmPieces onWarm={() => setWarm(true)} />
          </Suspense>
        )}
        <Suspense fallback={null}>{flight && <Scene key={flight.id} f={flight} onDone={() => setFlight(null)} />}</Suspense>
      </Canvas>
    </div>
  );
}

/**
 * The basket and one pack, far off to the side, mounted only until they are compiled and uploaded.
 * The packs share the same standard-material shaders, so warming one covers them; each pack's own
 * texture uploads in a few milliseconds on its first flight. (Uploading every pack here would hold a
 * second copy of all their textures on the GPU.)
 */
function WarmPieces({ onWarm }: { onWarm: () => void }) {
  const gltf = useGLTF(URL);
  useGLTF(PACK_MODEL_URLS[0]);
  return (
    <group position={[-100000, 0, 0]}>
      <primitive object={gltf.scene.clone(true)} />
      <DairyModel kind="bottle" />
      <Warmup onWarm={onWarm} />
    </group>
  );
}

useGLTF.preload(URL);
