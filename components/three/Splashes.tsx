'use client';

import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Splashes on the GPU: a pool of droplets (instanced spheres) thrown up in an arc and pulled back down,
// plus a crown ring that spreads and fades where a product lands. Liquids splash in drops; solids
// (dahi, makkhan, paneer) throw a few slower crumbs.

export type SplashApi = {
  emit: (at: THREE.Vector3, color: string, opts?: { count?: number; power?: number; solid?: boolean; size?: number }) => void;
};

const MAX = 420;
const RINGS = 8;

type Drop = { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number; floor: number; alive: boolean };
type Ring = { p: THREE.Vector3; life: number; max: number; size: number; alive: boolean };

export const Splashes = forwardRef<SplashApi>(function Splashes(_, ref) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const drops = useMemo<Drop[]>(
    () =>
      Array.from({ length: MAX }, () => ({
        p: new THREE.Vector3(),
        v: new THREE.Vector3(),
        life: 0,
        max: 1,
        size: 0.03,
        floor: 0,
        alive: false,
      })),
    [],
  );
  const rings = useMemo<Ring[]>(() => Array.from({ length: RINGS }, () => ({ p: new THREE.Vector3(), life: 0, max: 1, size: 1, alive: false })), []);
  const cursor = useRef(0);
  const ringCursor = useRef(0);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const col = useMemo(() => new THREE.Color(), []);

  useImperativeHandle(ref, () => ({
    emit(at, color, opts = {}) {
      const count = opts.count ?? 60;
      const power = opts.power ?? 1;
      const solid = opts.solid ?? false;
      const sizeK = opts.size ?? 1;
      col.set(color);
      for (let i = 0; i < count; i++) {
        const k = cursor.current;
        cursor.current = (k + 1) % MAX;
        const d = drops[k];
        const a = Math.random() * Math.PI * 2;
        const out = (solid ? 0.6 : 1.1 + Math.random() * 1.4) * power;
        const up = (solid ? 1.2 + Math.random() * 1.2 : 2.2 + Math.random() * 2.6) * power;
        d.p.set(at.x + Math.cos(a) * 0.15, at.y + 0.05, at.z + Math.sin(a) * 0.15);
        d.v.set(Math.cos(a) * out, up, Math.sin(a) * out * 0.7);
        d.max = d.life = 0.7 + Math.random() * 0.7;
        d.size = (solid ? 0.03 + Math.random() * 0.04 : 0.018 + Math.random() * 0.045) * (0.7 + power * 0.3) * sizeK;
        d.floor = at.y;
        d.alive = true;
        mesh.current?.setColorAt(k, col);
      }
      if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
      const r = rings[ringCursor.current];
      ringCursor.current = (ringCursor.current + 1) % RINGS;
      r.p.copy(at).setY(at.y + 0.02);
      r.max = r.life = 0.8;
      r.size = 0.5 + power * 0.6;
      r.alive = true;
      const rm = ringRefs.current[rings.indexOf(r)];
      if (rm) (rm.material as THREE.MeshBasicMaterial).color.set(color);
    },
  }));

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30);
    const im = mesh.current;
    if (!im) return;
    for (let i = 0; i < MAX; i++) {
      const d = drops[i];
      if (!d.alive) {
        m.makeScale(0, 0, 0);
        im.setMatrixAt(i, m);
        continue;
      }
      d.life -= dt;
      d.v.y -= 9.8 * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < d.floor) {
        d.p.y = d.floor;
        d.v.y *= -0.25;
        d.v.x *= 0.6;
        d.v.z *= 0.6;
      }
      if (d.life <= 0) d.alive = false;
      const t = Math.max(0, d.life / d.max);
      // Drops stretch along their motion while they fly.
      const speed = d.v.length();
      sc.set(d.size, d.size * (1 + Math.min(2.5, speed * 0.25)), d.size).multiplyScalar(Math.sqrt(t));
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.v.clone().normalize());
      m.compose(d.p, q, sc);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;

    rings.forEach((r, i) => {
      const rm = ringRefs.current[i];
      if (!rm) return;
      if (!r.alive) {
        rm.visible = false;
        return;
      }
      r.life -= dt;
      if (r.life <= 0) r.alive = false;
      const t = 1 - Math.max(0, r.life / r.max);
      rm.visible = true;
      rm.position.copy(r.p);
      rm.scale.setScalar(r.size * (0.3 + t * 1.4));
      (rm.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t);
    });
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshPhysicalMaterial roughness={0.15} clearcoat={1} />
      </instancedMesh>
      {rings.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.85, 1, 64]} />
          <meshBasicMaterial transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
});
