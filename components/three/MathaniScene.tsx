'use client';

import { Suspense, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Warmup } from './Warmup';

// Section 01's scroll indicator: the wooden mathani standing upright, a cotton rope wound round its
// shaft. As the section scrolls it twists one way and back, the bilona pull, and the rope turns with it.
// It draws only when the scroll position changes (frameloop "demand") and settles between.

const URL = '/models/mathani.glb';
const H = 3.2; // height in scene units

function Mathani({ progress, invalidateRef }: { progress: MutableRefObject<number>; invalidateRef: MutableRefObject<(() => void) | null> }) {
  const gltf = useGLTF(URL);
  const invalidate = useThree((s) => s.invalidate);
  invalidateRef.current = invalidate;
  const model = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    const k = H / (box.max.y - box.min.y);
    s.scale.setScalar(k);
    s.position.set(-c.x * k, -box.min.y * k - H / 2, -c.z * k);
    return s;
  }, [gltf.scene]);
  // Rope coils round the shaft, above the carved head (the head is the bottom eighth of the model).
  const coils = useMemo(() => Array.from({ length: 6 }, (_, i) => 0.6 - i * 0.03), []);
  const spin = useRef<THREE.Group>(null);
  const angle = useRef(0);

  useFrame((_, dt) => {
    const g = spin.current;
    if (!g) return;
    // Pull and release: back and forth five times through the section, a quarter turn each way.
    const target = Math.sin(progress.current * Math.PI * 10) * 1.6 + progress.current * 0.6;
    angle.current = THREE.MathUtils.damp(angle.current, target, 8, dt);
    g.rotation.y = angle.current;
    if (Math.abs(target - angle.current) > 0.002) invalidate();
  });

  return (
    // Leaning across the space beside the heading, head down-left, as it rests against a matka's rim.
    <group rotation={[0.25, 0, -0.95]}>
      <group ref={spin}>
        <primitive object={model} />
        {coils.map((y, i) => (
          <mesh key={i} position={[0, H * y - H / 2, 0]} rotation={[Math.PI / 2 + (i % 2 ? 0.08 : -0.08), 0, 0]}>
            <torusGeometry args={[H * 0.027, H * 0.007, 8, 32]} />
            <meshStandardMaterial color="#efe6d2" roughness={0.95} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function MathaniScene({ progress, invalidateRef }: { progress: MutableRefObject<number>; invalidateRef: MutableRefObject<(() => void) | null> }) {
  const [warm, setWarm] = useState(false);
  return (
    <Canvas frameloop={warm ? 'demand' : 'never'} dpr={[1, 1.5]} camera={{ position: [0, 0, 4.7], fov: 30 }} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      <ambientLight intensity={0.55} />
      <directionalLight position={[-3, 4, 4]} intensity={1.5} color="#ffe2b8" />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={2} color="#ffd9a8" position={[-4, 3, 3]} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#fff4e6" position={[4, 2, 3]} scale={[2, 4, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <Mathani progress={progress} invalidateRef={invalidateRef} />
        <Warmup onWarm={() => setWarm(true)} />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(URL);
