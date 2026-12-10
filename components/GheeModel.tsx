'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Container } from '@/lib/products';

// Procedural 3D models of the two containers, so no model files are needed:
// a glass jar with golden ghee inside and a khet-green lid, and a steel dolchi with a handle.

const GHEE = '#e3a72f';
const LID = '#14492c';

/** Revolve a 2D outline (x = radius, y = height) into a solid of revolution. */
function lathe(points: [number, number][], segments = 96) {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );
}

function GlassJar({ fill }: { fill: number }) {
  const glass = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.78, 0],
        [0.86, 0.06],
        [0.9, 0.2],
        [0.9, 1.5],
        [0.84, 1.62],
        [0.7, 1.68],
        [0.7, 1.82],
      ]),
    [],
  );
  const gheeHeight = 0.08 + 1.42 * fill;
  const gheeGeom = useMemo(
    () =>
      lathe([
        [0, 0.05],
        [0.82, 0.05],
        [0.85, 0.2],
        [0.85, gheeHeight],
        [0, gheeHeight],
      ]),
    [gheeHeight],
  );

  return (
    <group position={[0, -0.9, 0]}>
      <mesh geometry={gheeGeom} castShadow>
        <meshPhysicalMaterial color={GHEE} roughness={0.35} transmission={0.25} thickness={1.2} clearcoat={0.4} />
      </mesh>
      <mesh geometry={glass}>
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.05}
          transmission={1}
          thickness={0.15}
          ior={1.45}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Lid */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.76, 0.76, 0.2, 96]} />
        <meshStandardMaterial color={LID} metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Paper label band */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.905, 0.905, 0.55, 96, 1, true]} />
        <meshStandardMaterial color="#fbfaf4" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SteelDolchi() {
  const body = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.84, 0],
        [0.9, 0.08],
        [0.92, 0.3],
        [0.92, 1.4],
        [0.86, 1.52],
        [0.72, 1.6],
        [0.72, 1.72],
        [0, 1.72],
      ]),
    [],
  );
  const steel = <meshStandardMaterial color="#d9dcdf" metalness={1} roughness={0.22} />;

  return (
    <group position={[0, -0.9, 0]}>
      <mesh geometry={body} castShadow>
        {steel}
      </mesh>
      {/* Rolled rings on the body */}
      {[0.45, 1.25].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.925, 0.018, 12, 96]} />
          {steel}
        </mesh>
      ))}
      {/* Lid with a knob */}
      <mesh position={[0, 1.78, 0]} castShadow>
        <cylinderGeometry args={[0.78, 0.78, 0.12, 96]} />
        {steel}
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.1, 32, 16]} />
        {steel}
      </mesh>
      {/* Wire handle */}
      <mesh position={[0, 1.62, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.95, 0.025, 12, 96, Math.PI]} />
        <meshStandardMaterial color="#b9bdc1" metalness={1} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Eases scale and the model swap so changing size or container feels physical. */
function Product({ container, sizeMl }: { container: Container; sizeMl: number }) {
  const group = useRef<THREE.Group>(null);
  // Bigger packs look bigger, but by the cube root so 5 L doesn't dwarf the scene.
  const target = 0.72 * Math.cbrt(sizeMl / 250) ** 0.9;
  const fill = container === 'glass' ? 0.9 : 1;

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = THREE.MathUtils.damp(g.scale.x, target, 6, dt);
    g.scale.setScalar(s);
  });

  return (
    <group ref={group}>
      {container === 'glass' ? <GlassJar fill={fill} /> : <SteelDolchi />}
    </group>
  );
}

export default function GheeModel({ container, sizeMl }: { container: Container; sizeMl: number }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.6, 5.2], fov: 32 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[-3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <Product container={container} sizeMl={sizeMl} />
      <ContactShadows position={[0, -1.25, 0]} opacity={0.35} scale={6} blur={2.4} far={2.5} />
      {/* Studio light built in the scene: no HDR download, warm key from the left like the story's window light */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} color="#ffd9a8" position={[-4, 2, 2]} scale={[3, 5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#fff4e6" position={[4, 1, 3]} scale={[2, 4, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffe2b8" position={[0, 5, -2]} scale={3} />
        <Lightformer form="rect" intensity={0.6} color="#b8d4a8" position={[0, -2, 4]} scale={[6, 1, 1]} />
      </Environment>
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} minPolarAngle={1.1} maxPolarAngle={1.75} />
    </Canvas>
  );
}
