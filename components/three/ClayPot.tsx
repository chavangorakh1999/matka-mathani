'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// The generated terracotta pot (public/models/clay-handi.glb, real size in metres, 180 mm tall),
// shared by the loading screen and the dahi matka on the shelf. Its inside profile is measured from
// the mesh so milk or curd can fill it at any level without poking through the walls.

export const POT_URL = '/models/clay-handi.glb';
const POT_HEIGHT_M = 0.18;
const WALL = 0.9; // inside radius as a share of the outside radius

/** Outside radius of the pot at each height, measured from its vertices. */
function measureProfile(root: THREE.Object3D) {
  const BINS = 48;
  const r = new Array(BINS).fill(0);
  const v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 3) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const b = Math.min(BINS - 1, Math.max(0, Math.floor((v.y / POT_HEIGHT_M) * BINS)));
      r[b] = Math.max(r[b], Math.hypot(v.x, v.z));
    }
  });
  // Inside radius at height h (metres).
  return (h: number) => {
    const x = Math.min(BINS - 1, Math.max(0, (h / POT_HEIGHT_M) * BINS));
    const i = Math.floor(x);
    const f = x - i;
    const a = r[i];
    const b = r[Math.min(BINS - 1, i + 1)];
    return (a + (b - a) * f) * WALL;
  };
}

export function useClayPot() {
  const gltf = useGLTF(POT_URL);
  return useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return { scene, inside: measureProfile(gltf.scene) };
  }, [gltf.scene]);
}

/**
 * The pot at a given height (in scene units), with an optional surface inside at `level` (0..1 of
 * the pot's height): milk on the loading screen, set curd under the muslin on the shelf.
 */
export function ClayPot({
  height,
  level = 0,
  surface = '#fbf8f0',
  wobble = 0,
  glow = 0,
  tint,
}: {
  height: number;
  level?: number;
  surface?: string;
  wobble?: number;
  /** Lifts the surface out of the pot's shadow (milk reads grey without it). */
  glow?: number;
  /** Multiplies the clay texture: calms the terracotta under warm shelf light. */
  tint?: string;
}) {
  const { scene, inside } = useClayPot();
  useMemo(() => {
    if (!tint) return;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = (mesh.material as THREE.MeshStandardMaterial).clone();
      m.color.set(tint);
      mesh.material = m;
    });
  }, [scene, tint]);
  const k = height / POT_HEIGHT_M;
  const disc = useRef<THREE.Mesh>(null);
  const shown = useRef(level);

  useFrame((state, dt) => {
    const d = disc.current;
    if (!d) return;
    shown.current = THREE.MathUtils.damp(shown.current, level, 3, dt);
    const h = Math.max(0.004, shown.current * POT_HEIGHT_M * 0.94);
    d.position.y = h * k;
    d.scale.setScalar(inside(h) * k);
    d.visible = shown.current > 0.01;
    d.rotation.z = Math.sin(state.clock.elapsedTime * 2.2) * 0.02 * wobble;
  });

  return (
    <group>
      <primitive object={scene} scale={k} />
      <mesh ref={disc} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 64]} />
        <meshPhysicalMaterial color={surface} emissive={surface} emissiveIntensity={glow} roughness={0.25} clearcoat={0.8} sheen={0.4} />
      </mesh>
    </group>
  );
}

/** Rim radius in scene units for a pot of this height (for a cloth or a lid on top). */
export function useRimRadius(height: number) {
  const { inside } = useClayPot();
  return (inside(POT_HEIGHT_M * 0.99) / WALL) * (height / POT_HEIGHT_M);
}

useGLTF.preload(POT_URL);
