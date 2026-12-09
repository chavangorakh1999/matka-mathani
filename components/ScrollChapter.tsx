'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { FrameSequence } from '@/lib/frame-sequence';
import { useLoadProgress } from './LoadProgress';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  id?: string;
  /**
   * Frame URL patterns with `{n}`; desktop is used at 768px and wider. Without a mobile set,
   * phones get the desktop frames cropped around `mobileFocusX` (0 = left, 1 = right).
   */
  frames: { desktop: string; mobile?: string; count: number; mobileFocusX?: number };
  /** When true, this chapter's loading drives the preloader and starts immediately. */
  reportsLoading?: boolean;
  /** Heading level of the chapter title: 1 for the first chapter, 2 after it. */
  headingLevel?: 1 | 2;
  eyebrow: string;
  title: ReactNode;
  titleId: string;
  narration: ReactNode;
  /** Scroll length of the chapter in viewport heights. */
  length?: number;
};

const DESKTOP = '(min-width: 768px)';

/**
 * A full-screen scene whose frame sequence plays as the visitor scrolls.
 * The section is tall; the stage inside is CSS-sticky. One scrubbed GSAP timeline maps scroll to:
 * the film over the first 85%, then the text and mist veil easing in from 62%.
 */
export function ScrollChapter({
  id,
  frames,
  reportsLoading,
  headingLevel = 2,
  eyebrow,
  title,
  titleId,
  narration,
  length = 4.2,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seqRef = useRef<FrameSequence | null>(null);
  const { report, finish } = useLoadProgress();
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);

  // Pick the frame set for this viewport, and follow changes across the breakpoint.
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    setDesktop(mq.matches);
    setReduced(rm.matches);
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Later chapters wait until the visitor is about two screens away before loading.
  const [near, setNear] = useState(Boolean(reportsLoading));
  useEffect(() => {
    if (near || !sectionRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '200% 0px' },
    );
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, [near]);

  // Load the frames into the canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || desktop === null || !near) return;
    const useMobileSet = !desktop && Boolean(frames.mobile);
    const seq = new FrameSequence(canvas, {
      pattern: useMobileSet ? frames.mobile! : frames.desktop,
      count: frames.count,
      focusX: desktop || useMobileSet ? 0.5 : (frames.mobileFocusX ?? 0.5),
    });
    seqRef.current = seq;
    seq.resize();

    const onResize = () => seq.resize();
    window.addEventListener('resize', onResize);

    seq
      .load((loaded, total) => {
        if (reportsLoading) report(loaded / total);
      })
      .then(() => {
        if (reduced) seq.draw(frames.count - 1, true);
        if (reportsLoading) finish();
        ScrollTrigger.refresh();
      });

    return () => {
      window.removeEventListener('resize', onResize);
      seq.destroy();
      seqRef.current = null;
    };
  }, [desktop, reduced, near, frames.desktop, frames.mobile, frames.mobileFocusX, frames.count, reportsLoading, report, finish]);

  // Scroll-driven timeline.
  useGSAP(
    () => {
      if (reduced) return;
      const proxy = { frame: 0 };
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
        },
      });

      tl.to(
        proxy,
        {
          frame: frames.count - 1,
          duration: 0.85,
          onUpdate: () => seqRef.current?.draw(proxy.frame),
        },
        0,
      )
        .to('.scroll-hint', { autoAlpha: 0, duration: 0.08 }, 0)
        .fromTo('.chapter-veil', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22, ease: 'power2.out' }, 0.62)
        .fromTo('.chapter-copy', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power3.out' }, 0.62)
        .to({}, { duration: 0.15 }); // hold at the end so the timeline spans the full scroll
    },
    { scope: sectionRef, dependencies: [reduced, frames.count] },
  );

  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`chapter${reduced ? ' is-static' : ''}`}
      style={{ height: reduced ? undefined : `${length * 100}vh` }}
      aria-labelledby={titleId}
    >
      <div className="chapter-stage">
        <canvas ref={canvasRef} className="chapter-canvas" aria-hidden="true" />
        <div className="chapter-veil" aria-hidden="true" />
        <div className="chapter-copy">
          <p className="eyebrow-pill">{eyebrow}</p>
          <Heading className="chapter-title display-xl" id={titleId}>
            {title}
          </Heading>
          <p className="chapter-text narration">{narration}</p>
        </div>
        <p className="scroll-hint" aria-hidden="true">
          Scroll
        </p>
      </div>
    </section>
  );
}
