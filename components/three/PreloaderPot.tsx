'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ClayPot, useRimRadius } from './ClayPot';

// The loading screen in 3D: seen from a little above, the clay handi turns slowly while a thin stream
// of milk fills it in step with chapter 1's frames loading. At 100% the stream breaks off, a small
// crown splash rises from the milk, and the clay lid drops on with a bounce before the story opens.

const SPLASH_URL = '/models/milk-crown-splash.glb';
const LID_URL = '/models/clay-handi-lid.glb';
const POT_H = 1; // pot height in scene units
const FILL = 0.86; // how full the pot gets at 100%

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}

function Splash({ done, surfaceY }: { done: boolean; surfaceY: number }) {
  const gltf = useGLTF(SPLASH_URL);
  const { scene, width } = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    s.position.set(-c.x, -box.min.y, -c.z);
    const holder = new THREE.Group();
    holder.add(s);
    return { scene: holder, width: box.max.x - box.min.x };
  }, [gltf.scene]);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current = done ? Math.min(1, t.current + dt * 1.6) : 0;
    const k = Math.sin(t.current * Math.PI); // rises and settles back
    scene.visible = k > 0.01;
    const w = (0.42 / width) * POT_H;
    scene.scale.set(w * (0.6 + k * 0.4), w * k * 1.1, w * (0.6 + k * 0.4));
    scene.position.y = surfaceY - 0.01;
  });
  return <primitive object={scene} />;
}

const bounce = (x: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};

/** The clay lid: waits above the frame, then drops onto the rim with a bounce once loading is done. */
function Lid({ done }: { done: boolean }) {
  const gltf = useGLTF(LID_URL);
  const rim = useRimRadius(POT_H);
  const { scene, width, height } = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    s.position.set(-c.x, -box.min.y, -c.z);
    const holder = new THREE.Group();
    holder.add(s);
    return { scene: holder, width: box.max.x - box.min.x, height: box.max.y - box.min.y };
  }, [gltf.scene]);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current = done ? Math.min(1, t.current + dt * 1.8) : 0;
    const k = (rim * 2.12) / width;
    scene.scale.setScalar(k);
    const seat = POT_H * 0.985;
    scene.position.y = seat + (1 - bounce(t.current)) * 1.6;
    scene.visible = done;
    scene.rotation.y = t.current * 0.6;
    void height;
  });
  return <primitive object={scene} />;
}

function Scene({ progress, done }: { progress: number; done: boolean }) {
  const turn = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const level = useRef(0);
  const { camera } = useThree();
  const target = Math.min(1, progress) * FILL;
  const surfaceY = (l: number) => Math.max(0.02, l * 0.94) * POT_H;

  useFrame((state, dt) => {
    level.current = THREE.MathUtils.damp(level.current, target, 3, dt);
    if (turn.current) turn.current.rotation.y += dt * 0.25;
    // Stream from above into the milk; it breaks off once loading is done.
    const s = stream.current;
    if (s) {
      const top = 2.2;
      const bottom = surfaceY(level.current);
      const stop = done ? Math.min(1, (s.userData.stop ?? 0) + dt * 2.5) : 0;
      s.userData.stop = stop;
      const from = THREE.MathUtils.lerp(top, bottom, stop);
      s.visible = from - bottom > 0.01;
      s.scale.set(1, from - bottom, 1);
      s.position.y = bottom + (from - bottom) / 2;
      s.position.x = Math.sin(state.clock.elapsedTime * 5) * 0.003;
    }
    // Looking down into the pot so the milk can be seen rising.
    camera.position.set(0, 2.55, 2.75);
    camera.lookAt(0, 0.5, 0);
  });

  return (
    <>
      <group ref={turn}>
        <ClayPot height={POT_H} level={target} surface="#fbf8f0" wobble={1} glow={0.35} />
      </group>
      <mesh ref={stream}>
        <cylinderGeometry args={[0.016, 0.012, 1, 16, 1, true]} />
        <meshPhysicalMaterial color="#f7f2e8" emissive="#fffaf0" emissiveIntensity={0.35} roughness={0.2} clearcoat={1} />
      </mesh>
      <Splash done={done} surfaceY={surfaceY(target)} />
      <Lid done={done} />
    </>
  );
}

export default function PreloaderPot({ progress, done, onReady }: { progress: number; done: boolean; onReady: () => void }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 2.05, 2.05], fov: 34 }} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      <ambientLight intensity={0.45} />
      <directionalLight position={[-3, 4, 3]} intensity={1.6} color="#ffe2b8" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.2} color="#ffd9a8" position={[-4, 3, 3]} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#fff4e6" position={[4, 2, 3]} scale={[2, 4, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <Scene progress={progress} done={done} />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(SPLASH_URL);
useGLTF.preload(LID_URL);
