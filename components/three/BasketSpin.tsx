'use client';

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// The empty basket in the drawer: the wicker basket turning slowly.

function Basket() {
  const gltf = useGLTF('/models/wicker-basket.glb');
  const g = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    const k = 1.6 / (box.max.x - box.min.x);
    s.position.set(-c.x * k, -c.y * k, -c.z * k);
    s.scale.setScalar(k);
    const h = new THREE.Group();
    h.add(s);
    return h;
  }, [gltf.scene]);
  const ref = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.5;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.03;
  });
  return (
    <group ref={ref} rotation={[0.35, 0, 0]}>
      <primitive object={g} />
    </group>
  );
}

export default function BasketSpin() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.4, 4], fov: 30 }} gl={{ alpha: true, antialias: true }} aria-hidden="true">
      <ambientLight intensity={0.5} />
      <directionalLight position={[-2, 3, 3]} intensity={1.5} color="#fff1dc" />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={2.2} color="#ffd9a8" position={[-5, 3, 3]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1} color="#fff4e6" position={[5, 2, 4]} scale={[3, 4, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <Basket />
      </Suspense>
    </Canvas>
  );
}
