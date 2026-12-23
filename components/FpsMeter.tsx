'use client';

import { useEffect, useState } from 'react';

/**
 * A frame-rate readout for checking real devices, shown only with `?fps` in the address. It counts
 * browser frames over the last second and the slowest frame in it, so a scroll that drops frames
 * shows as a low number and a long worst frame. Nothing runs without the flag.
 */
export default function FpsMeter() {
  const [on, setOn] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => {
    setOn(new URLSearchParams(location.search).has('fps'));
  }, []);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    let last = performance.now();
    let start = last;
    let frames = 0;
    let worst = 0;
    const gl = document.createElement('canvas').getContext('webgl2');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    const gpu = gl && dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \(|\)$/g, '') : 'unknown GPU';
    const tick = (t: number) => {
      frames++;
      worst = Math.max(worst, t - last);
      last = t;
      if (t - start >= 1000) {
        setText(`${Math.round((frames * 1000) / (t - start))} fps · worst ${Math.round(worst)} ms · DPR ${devicePixelRatio} · ${gpu}`);
        start = t;
        frames = 0;
        worst = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  if (!on) return null;
  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 9999, maxWidth: 'calc(100vw - 16px)', padding: '6px 10px', borderRadius: 8, background: 'rgba(0,0,0,0.72)', color: '#e9f59a', font: '12px/1.3 ui-monospace, monospace', pointerEvents: 'none' }}
    >
      {text || 'measuring…'}
    </div>
  );
}
