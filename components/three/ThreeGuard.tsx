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
 */
export function ThreeGuard({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(webglAvailable()), []);
  if (!ok) return <>{fallback}</>;
  return <Boundary fallback={fallback}>{children}</Boundary>;
}
