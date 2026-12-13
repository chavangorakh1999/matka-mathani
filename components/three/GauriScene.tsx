'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Gauri in the closing band: the cow from the story, standing in the evening, turning a little
// towards the pointer and breathing. One rigid model (public/models/gauri.glb), so she turns and
// sways but does not walk.

const URL = '/models/gauri.glb';

function Gauri() {
  const gltf = useGLTF(URL);
  const { holder } = useMemo(() => {
    const s = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const c = box.getCenter(new THREE.Vector3());
    s.position.set(-c.x, -box.min.y, -c.z);
    const k = 1.6 / (box.max.x - box.min.x); // about 1.6 units long
    s.scale.setScalar(k);
    s.position.multiplyScalar(k);
    s.traverse((o) => {
      const m = o as THREE.Mesh;
    });
    const h = new THREE.Group();
    h.add(s);
    return { holder: h };
  }, [gltf.scene]);
  const turn = useRef(0);

  useFrame((state, dt) => {
    // Facing three-quarters to the viewer's left (towards the text), turning towards the pointer.
    turn.current = THREE.MathUtils.damp(turn.current, state.pointer.x * 0.45, 2.5, dt);
    holder.rotation.y = 0.55 + turn.current;
    const t = state.clock.elapsedTime;
    holder.scale.set(1, 1 + Math.sin(t * 1.6) * 0.008, 1 + Math.sin(t * 1.6) * 0.012);
    holder.rotation.z = Math.sin(t * 0.7) * 0.01;
  });
  return <primitive object={holder} />;
}

/** She only breathes and turns: 30 frames a second is plenty, so the scene draws on demand at 30 fps. */
function Ticker({ fps = 30 }: { fps?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000 / fps);
    return () => window.clearInterval(id);
  }, [invalidate, fps]);
  return null;
}

export default function GauriScene({ active = true }: { active?: boolean }) {
  return (
    <Canvas frameloop={active ? 'demand' : 'never'} dpr={[1, 1.5]} camera={{ position: [0, 1.0, 3.6], fov: 30 }} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      {/* Evening: a cool moon key and a warm lantern from the side */}
      <ambientLight intensity={0.35} color="#c9d6ff" />
      <directionalLight position={[3, 4, 3]} intensity={1.4} color="#cfdcff" />
      <pointLight position={[-2.2, 1.2, 1.6]} intensity={6} distance={6} color="#ffb766" />
      {active && <Ticker />}
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={1.4} color="#ffd0a0" position={[-4, 2, 2]} scale={[3, 4, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#bccdff" position={[4, 3, 2]} scale={[3, 4, 1]} />
      </Environment>
      <group position={[0, -0.55, 0]}>
        <Suspense fallback={null}>
          <Gauri />
          {/* Rendered for the first frames only: she turns and breathes in place. */}
          <ContactShadows frames={20} position={[0, 0.001, 0]} opacity={0.45} scale={4} blur={2.4} far={1.5} color="#000814" />
        </Suspense>
      </group>
    </Canvas>
  );
}

useGLTF.preload(URL);
