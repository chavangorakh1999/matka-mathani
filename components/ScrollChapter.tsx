'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { FrameSequence } from '@/lib/frame-sequence';
import { useLoadProgress } from './LoadProgress';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type ChapterField = 'dawn' | 'milk' | 'clay' | 'night' | 'lime' | 'butter' | 'ghee';

type Props = {
  id?: string;
  /** Background colour field for the chapter (see the design system's field-* tokens). */
  field: ChapterField;
  /**
   * Frame URL patterns with `{n}`; desktop is used at 768px and wider. Without a mobile set,
   * phones get the desktop frames cropped around `mobileFocusX` (0 = left, 1 = right).
   */
  frames: { desktop: string; mobile?: string; count: number; mobileFocusX?: number };
  /** When true, this chapter's loading drives the preloader and starts immediately. */
  reportsLoading?: boolean;
  /** Heading level of the chapter title: 1 for the first chapter, 2 after it. */
  headingLevel?: 1 | 2;
  /** One giant outlined word behind the scene, e.g. "Subah". */
  ghostWord: string;
  eyebrow: string;
  titleId: string;
  /** The loud uppercase lines of the title. */
  titleLines: string[];
  /** The soft italic line under them. */
  accent: string;
  /** Bottom-left: a micro label (time · place) and one or two sentences. */
  note: { label: string; text: string };
  /** Bottom-right: one big number. With `countTo`, it counts up with the scroll. */
  stat: { value?: string; countTo?: number; unit: string; caption: string };
  /** Scroll length of the chapter in viewport heights. */
  length?: number;
};

const DESKTOP = '(min-width: 768px)';

/**
 * A scroll chapter built as a layered stage: colour field, giant ghost word, the frame sequence in a
 * rounded window at its own aspect ratio, and the title, note and stat on the field around it.
 * Entrance (section top moving up the screen): the window scales in, the ghost word fades up, the
 * title lines rise one after another. While pinned: the frames scrub over the first 85%, the ghost
 * word drifts, the note and stat fade in and the number counts up.
 */
export function ScrollChapter({
  id,
  field,
  frames,
  reportsLoading,
  headingLevel = 2,
  ghostWord,
  eyebrow,
  titleId,
  titleLines,
  accent,
  note,
  stat,
  length = 4.2,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const seqRef = useRef<FrameSequence | null>(null);
  const { report, finish } = useLoadProgress();
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const [near, setNear] = useState(Boolean(reportsLoading));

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
    seq.observe();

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
      seq.destroy();
      seqRef.current = null;
    };
  }, [desktop, reduced, near, frames.desktop, frames.mobile, frames.mobileFocusX, frames.count, reportsLoading, report, finish]);

  // Scroll animations.
  useGSAP(
    () => {
      if (reduced) {
        if (countRef.current && stat.countTo !== undefined) countRef.current.textContent = String(stat.countTo);
        return;
      }

      // Entrance: from the section's top entering at the bottom of the screen until it reaches the top.
      gsap
        .timeline({
          scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'top top', scrub: 0.6 },
        })
        .fromTo('.chapter-window', { scale: 0.86 }, { scale: 1, ease: 'power2.out', duration: 1 }, 0)
        .fromTo('.chapter-ghost', { autoAlpha: 0 }, { autoAlpha: 0.28, ease: 'none', duration: 1 }, 0)
        .fromTo('.chapter-head .chapter-micro', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.3)
        .fromTo(
          '.chapter-title > span',
          { autoAlpha: 0, y: 48 },
          { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.45, stagger: 0.14 },
          0.35,
        );

      // While pinned: frames, ghost drift, corners.
      const proxy = { frame: 0, count: 0 };
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        })
        .to(
          proxy,
          {
            frame: frames.count - 1,
            count: stat.countTo ?? 0,
            duration: 0.85,
            onUpdate: () => {
              seqRef.current?.draw(proxy.frame);
              if (countRef.current && stat.countTo !== undefined) countRef.current.textContent = String(Math.round(proxy.count));
            },
          },
          0,
        )
        .fromTo('.chapter-ghost', { xPercent: -8 }, { xPercent: 8, duration: 1 }, 0)
        .to('.scroll-hint', { autoAlpha: 0, duration: 0.06 }, 0)
        .fromTo(
          ['.chapter-note', '.chapter-stat'],
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.2, stagger: 0.05 },
          0.3,
        );
    },
    { scope: sectionRef, dependencies: [reduced, frames.count, stat.countTo] },
  );

  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`chapter field-${field}${reduced ? ' is-static' : ''}`}
      style={{ height: reduced ? undefined : `${length * 100}vh` }}
      aria-labelledby={titleId}
    >
      <div className="chapter-stage">
        <p className="chapter-ghost" aria-hidden="true">
          {ghostWord}
        </p>
        <div className="chapter-window">
          <canvas ref={canvasRef} className="chapter-canvas" aria-hidden="true" />
        </div>
        <div className="chapter-head">
          <p className="chapter-micro">{eyebrow}</p>
          <Heading className="chapter-title" id={titleId}>
            {titleLines.map((line) => (
              <span key={line} className="line">
                {line}
              </span>
            ))}
            <span className="accent">{accent}</span>
          </Heading>
        </div>
        <div className="chapter-note">
          <p className="chapter-micro">{note.label}</p>
          <p className="chapter-text">{note.text}</p>
        </div>
        <div className="chapter-stat">
          <span className="chapter-stat-num">
            {stat.countTo !== undefined ? <span ref={countRef}>0</span> : stat.value}
            <span className="chapter-stat-unit">{stat.unit}</span>
          </span>
          <span className="chapter-stat-caption">{stat.caption}</span>
        </div>
        {reportsLoading && (
          <p className="scroll-hint" aria-hidden="true">
            Scroll
          </p>
        )}
      </div>
    </section>
  );
}
