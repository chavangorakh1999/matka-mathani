'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Gets a scene ready to draw before it is seen: compiles its shaders without blocking (compileAsync uses
 * the GPU's parallel shader compile where it exists) and uploads its textures one per frame. Without
 * this, the first frame a scene is drawn compiles every shader and uploads every texture at once,
 * which shows as a freeze. Put it inside the Suspense boundary with the models, so they are in the
 * scene when it runs. Works while the canvas's frameloop is 'never'.
 */
export function Warmup({ onWarm }: { onWarm?: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Let sibling Suspense boundaries that resolved in the same tick commit their meshes.
      await nextFrame();
      await nextFrame();
      if (cancelled) return;
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        // Older three or no parallel compile: the first draw compiles instead.
      }
      const textures = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!mat) return;
        for (const m of Array.isArray(mat) ? mat : [mat]) {
          for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture);
        }
      });
      for (const t of textures) {
        if (cancelled) return;
        gl.initTexture(t);
        await nextFrame();
      }
      if (cancelled) return;
      // One draw with everything shown (packs still waiting to drop in, splashes) compiles the
      // shaders compileAsync can't see: hidden objects and the shadow-map passes. Off screen and in
      // idle time, so its cost never shows; the frame is not kept.
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      try {
        gl.render(scene, camera);
      } finally {
        hidden.forEach((o) => (o.visible = false));
      }
      onWarm?.();
    })();
    return () => {
      cancelled = true;
    };
    // Runs once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
