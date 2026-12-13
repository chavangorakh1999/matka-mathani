// A crown splash at the peak of a pour seam: when the milk flood (chapter 2 into 3) or the gold
// (chapter 5 into 6) covers the screen, the splash model bursts up in the middle of it and sinks
// back as the liquid drains. It plays on the liquid, between chapters, never on a painted scene.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const URL = '/models/milk-crown-splash.glb';

export class SeamSplash {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private holder: THREE.Group | null = null;
  private materials: THREE.MeshStandardMaterial[] = [];
  private width = 1;
  private envTex: THREE.Texture;

  constructor(renderer: THREE.WebGLRenderer) {
    this.camera.position.set(0, 2.2, 10);
    this.camera.lookAt(0, 0, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTex;
    const key = new THREE.DirectionalLight('#fff2dc', 2.4);
    key.position.set(-3, 6, 5);
    this.scene.add(key, new THREE.AmbientLight('#ffffff', 0.35));
    this.scene.visible = false;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(URL, (gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const c = box.getCenter(new THREE.Vector3());
      root.position.set(-c.x, -box.min.y, -c.z);
      this.width = box.max.x - box.min.x;
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.frustumCulled = false;
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        mat.roughness = 0.12;
        m.material = mat;
        this.materials.push(mat);
      });
      this.holder = new THREE.Group();
      this.holder.add(root);
      this.scene.add(this.holder);
    });
  }

  /**
   * `kind` is the seam's liquid, `mix` its progress 0..1. The burst rises over the middle of the
   * seam, when the liquid covers the screen.
   */
  update(kind: 'milk' | 'gold' | null, mix: number, W: number, H: number, time: number) {
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    // Only while the liquid fully covers the lower screen, so it never sits on a painted scene.
    const p = kind ? (mix - 0.41) / 0.31 : -1;
    const on = Boolean(this.holder) && p > 0 && p < 1;
    this.scene.visible = on;
    if (!on || !this.holder) return false;
    // Up fast, settle slowly.
    const rise = Math.sin(Math.min(1, p / 0.35) * Math.PI * 0.5);
    const sink = 1 - Math.pow(Math.max(0, (p - 0.55) / 0.45), 2);
    const k = rise * sink;
    const viewH = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(15));
    const size = (viewH * (W < 768 ? 0.6 : 0.5)) / this.width;
    this.holder.scale.set(size * (0.2 + 0.8 * k), size * k * 1.05, size * (0.2 + 0.8 * k));
    this.holder.position.set(W < 768 ? 0 : viewH * (W / H) * 0.08, -viewH * 0.17, 0);
    this.holder.rotation.y = time * 0.4;
    const colour = kind === 'gold' ? new THREE.Color('#f0a82e') : new THREE.Color('#ffffff');
    for (const m of this.materials) {
      m.color.copy(colour);
      m.emissive.set(kind === 'gold' ? '#6b3803' : '#2a2620');
      m.emissiveIntensity = 0.35;
    }
    return true;
  }

  dispose() {
    this.envTex.dispose();
  }
}
