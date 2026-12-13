import * as THREE from 'three';

/**
 * Gets a plain three.js scene ready before it first shows: compiles every shader (hidden objects too)
 * without blocking where the GPU allows parallel compiles, then uploads its textures one per frame.
 * Used by the pours in the story stage, whose models would otherwise compile and upload on the frame
 * they first appear, mid-scroll. The React scenes use components/three/Warmup.tsx.
 */
export function warmScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  let pending: Promise<unknown>;
  try {
    // compileAsync collects the materials synchronously, so visibility can be restored right after.
    pending = renderer.compileAsync(scene, camera);
  } catch {
    pending = Promise.resolve();
  } finally {
    hidden.forEach((o) => (o.visible = false));
  }
  void pending
    .catch(() => undefined)
    .then(async () => {
      const textures = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!mat) return;
        for (const m of Array.isArray(mat) ? mat : [mat]) {
          for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture);
        }
      });
      for (const t of textures) {
        renderer.initTexture(t);
        await new Promise((r) => requestAnimationFrame(r));
      }
    });
}
