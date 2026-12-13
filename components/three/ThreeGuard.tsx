'use client';

import { Component, useEffect, useState, type ReactNode } from 'react';

let supported: boolean | null = null;

/** True once we know the browser can make a WebGL context (checked once, on the client). */
export function webglAvailable() {
  if (supported !== null) return supported;
  try {
    const c = document.createElement('canvas');
    supported = Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    supported = false;
  }
  return supported;
}

/** Phones and small devices that report 4 GB of memory or less (Chrome reports it; others don't). */
function lowMemory() {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return mem !== undefined && mem <= 4;
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D scene skipped:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Wraps a 3D scene: renders `fallback` when WebGL is unavailable, and if the scene throws (a context
 * that can't be created, a model that fails to load) it falls back instead of taking the page down.
 * `decorative` scenes are also skipped on low-memory devices.
 */
export function ThreeGuard({ children, fallback = null, decorative = false }: { children: ReactNode; fallback?: ReactNode; decorative?: boolean }) {
  const [ok, setOk] = useState<boolean | null>(null);
  // Decorative scenes (Gauri, the basket's flight and spin) are skipped on low-memory devices, so the
  // story and the shelf keep the GPU memory there; the page works the same without them.
  useEffect(() => setOk(webglAvailable() && !(decorative && lowMemory())), [decorative]);
  if (!ok) return <>{fallback}</>;
  return <Boundary fallback={fallback}>{children}</Boundary>;
}
