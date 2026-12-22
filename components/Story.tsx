'use client';

import { useEffect, useRef, useState, type CSSProperties, type MutableRefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { FrameSequence } from '@/lib/frame-sequence';
import { mixHex, storyLength, storyState } from '@/lib/story-timeline';
import { applyStoryElements, particleWeights, type Callout } from '@/lib/story-elements';
import { Particles, type ParticleMode } from '@/lib/particles';
import { SKETCHES, type SketchKind } from '@/lib/scene-sketches';
import { BRIDGE_SVG, applyBridge, splitFrame, type Bridge } from '@/lib/bridges';
// The WebGL stage (three.js and the pours) loads on demand, out of the page's first bundle.
import type { StoryGL, GLTransition, GLView } from '@/lib/story-gl';
import type { LiveKind } from '@/lib/story-live';
import { useLoadReport } from './LoadProgress';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type ChapterField = 'dawn' | 'milk' | 'clay' | 'night' | 'lime' | 'butter' | 'ghee';

// The vector pours (lib/bridges.ts) looked flat next to the painted video; the 3D pour replaces them.
const DRAWN_BRIDGES = false;

// Live 3D chapters are built but not yet the default: chapter 1's video has Gauri waking up, the 3D
// scene has her standing still until her rigged model arrives. Switch on per visit with `?live`.
const liveChaptersOn = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('live');

export type StoryChapter = {
  field: ChapterField;
  /**
   * Frame URL patterns with `{n}`. Without a mobile set, phones crop the desktop frames at `mobileFocusX`.
   * Leave out until the chapter's video exists: the stage then shows a placeholder scene with `pending`.
   */
  frames?: { desktop: string; mobile?: string; count: number; mobileFocusX?: number };
  /** Short description of the scene still to be made (notes for whoever makes the video). */
  pending?: string;
  /** Animated line-art scene shown until the video exists. */
  sketch?: SketchKind;
  /** Labels that draw a line to points in the frame (desktop frames only). */
  callouts?: Callout[];
  /** Particles over the scene while this chapter is on screen. */
  particles?: ParticleMode;
  /** An animated hand-off played over the chapter's first frame before its video moves. */
  intro?: Bridge;
  /** An animated hand-off played over the chapter's last frame after its video ends. */
  outro?: Bridge;
  /** How the WebGL stage carries the previous chapter into this one (default 'fade'). */
  transition?: GLTransition;
  /** Width of the hand-over into this chapter in viewport heights (default 0.7; pours want more). */
  seam?: number;
  /** A real 3D pour (WebGL) into a pot in this chapter's first frame, played over its `intro`. */
  pour3d?: { model: string; mouth: [number, number]; mouthWidth: number };
  /** Play the 3D ghee pour into the jar over this chapter's `outro`, in front of its softened last frame. */
  gheePour3d?: boolean;
  /**
   * Draw the chapter as a live 3D scene (lib/story-live.ts) instead of its frames, which stay as the
   * fallback (no WebGL, reduced motion, or a scene that fails to load). Off unless the address has
   * `?live` (LIVE_CHAPTERS below), until the 3D scenes have their animations.
   */
  live?: LiveKind;
  ghostWord: string;
  eyebrow: string;
  titleLines: string[];
  accent: string;
  note: { label: string; text: string };
  stat: { value?: string; countTo?: number; unit: string; caption: string };
  /** Scroll length in viewport heights. */
  length: number;
};

type Props = {
  id?: string;
  label: string;
  chapters: StoryChapter[];
  /** Field colour the stage fades into at the end, matching the section after it. */
  exitField: ChapterField;
};

const DESKTOP = '(min-width: 768px)';
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * The whole story as one pinned, borderless stage. Each chapter's frames fill the screen height with
 * feathered edges that melt into an ambient glow (a tiny blurred copy of the same frame), so there is
 * no box anywhere. Between chapters the frames crossfade and the outgoing text and ghost word leave
 * before the next ones arrive; each chapter slowly pushes in. At the end the stage fades into
 * `exitField` so the page carries on without a hard edge.
 * The timing maths lives in lib/story-timeline.ts.
 */
function webglSupported() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Story({ id, label, chapters, exitField }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ambientRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<(HTMLElement | null)[]>([]);
  const ambientRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ghostRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const countRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const markRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bridgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const railFillRef = useRef<HTMLSpanElement>(null);
  const railStepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particles | null>(null);
  const seqs = useRef<(FrameSequence | null)[]>([]);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<StoryGL | null>(null);
  const [gl, setGl] = useState<boolean | null>(null);
  const { report, finish } = useLoadReport();
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const [liveOn, setLiveOn] = useState(false);

  const lengths = chapters.map((c) => c.length);
  const seams = chapters.map((c) => c.seam);
  const total = storyLength(lengths);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    setDesktop(mq.matches);
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduced(isReduced);
    setLiveOn(!isReduced && liveChaptersOn());
    // The WebGL stage needs every chapter to have frames; otherwise the 2D canvases draw the story.
    setGl(!isReduced && chapters.every((c) => c.frames) && webglSupported());
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
    // chapters is static page data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // WebGL stage: one Three.js shader draws every chapter and the transitions between them.
  useEffect(() => {
    if (desktop === null || !gl || !glCanvasRef.current) return;
    let cancelled = false;
    let stage: StoryGL | null = null;
    const onResize = () => stage?.resize();
    (async () => {
      const { StoryGL } = await import('@/lib/story-gl');
      if (cancelled || !glCanvasRef.current) return;
      stage = new StoryGL(
        glCanvasRef.current,
        chapters.map((c) => {
          const f = c.frames!;
          const mobileSet = !desktop && Boolean(f.mobile);
          return {
            pattern: mobileSet ? f.mobile! : f.desktop,
            count: f.count,
            focusX: desktop || mobileSet ? 0.5 : (f.mobileFocusX ?? 0.5),
            boxAspect: desktop ? 16 / 9 : 9 / 16,
            transition: c.transition ?? 'fade',
            pour: c.pour3d,
            gheePour: c.gheePour3d,
            live: liveOn ? c.live : undefined,
          };
        }),
        cssVar('--scene-base') || '#1c120b',
      );
      glRef.current = stage;
      window.addEventListener('resize', onResize);
      await stage.load(0, (loaded, totalFrames) => report(loaded / totalFrames));
      if (cancelled) return;
      finish();
      stage.startLoop();
      ScrollTrigger.refresh();
      for (let i = 1; i < chapters.length && !cancelled; i++) await stage.load(i);
    })();
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      stage?.destroy();
      glRef.current = null;
    };
    // chapters is static page data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, gl, report, finish, liveOn]);

  // 2D fallback: chapter 1 first (it drives the preloader), then the rest one after another.
  useEffect(() => {
    if (desktop === null || gl !== false) return;
    let cancelled = false;
    const list = chapters.map((c, i) => {
      const canvas = canvasRefs.current[i];
      if (!c.frames || !(canvas instanceof HTMLCanvasElement)) return null;
      const useMobileSet = !desktop && Boolean(c.frames.mobile);
      const seq = new FrameSequence(canvas, {
        pattern: useMobileSet ? c.frames.mobile! : c.frames.desktop,
        count: c.frames.count,
        focusX: desktop || useMobileSet ? 0.5 : (c.frames.mobileFocusX ?? 0.5),
        ambient: ambientRefs.current[i],
      });
      seq.observe();
      return seq;
    });
    seqs.current = list;
    const lastFrame = (i: number) => (chapters[i].frames?.count ?? 1) - 1;

    (async () => {
      // Chapter 1 always has frames: it drives the preloader.
      await list[0]?.load((loaded, totalFrames) => report(loaded / totalFrames));
      if (cancelled) return;
      if (reduced) list[0]?.draw(lastFrame(0), true);
      finish();
      ScrollTrigger.refresh();
      for (let i = 1; i < list.length && !cancelled; i++) {
        await list[i]?.load();
        if (reduced) list[i]?.draw(lastFrame(i), true);
      }
    })();

    return () => {
      cancelled = true;
      list.forEach((s) => s?.destroy());
      seqs.current = [];
    };
    // chapters is static page data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, reduced, gl, report, finish]);

  // Particles: one loop for the whole stage; chapters only change the mix.
  useEffect(() => {
    if (reduced || !particleCanvasRef.current) return;
    const p = new Particles(particleCanvasRef.current);
    particlesRef.current = p;
    p.start();
    const onResize = () => p.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      p.stop();
      particlesRef.current = null;
    };
  }, [reduced]);

  // Off screen (past the story, or before it on a jump), the WebGL stage and the particles stop.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      glRef.current?.setActive(e.isIntersecting);
      if (e.isIntersecting) particlesRef.current?.start();
      else particlesRef.current?.stop();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [gl, reduced]);

  // One ScrollTrigger maps scroll to story position; storyState() says what each layer does.
  useGSAP(
    () => {
      if (reduced) return;
      const baseColor = cssVar('--scene-base');
      const exitColor = cssVar(`--field-${exitField}`);

      // The header's progress line reads --story-progress; set on the header only, so a scroll frame
      // restyles the header and not the whole document.
      const header = document.querySelector<HTMLElement>('.site-header');
      // Chapters that were on screen last frame: off-screen chapters are skipped, after one last write.
      const wasOn: boolean[] = chapters.map(() => true);

      const render = (progress: number) => {
        const st = storyState(progress * total, lengths, seams);
        const stage = stageRef.current;
        if (!stage) return;

        stage.style.backgroundColor = mixHex(baseColor, exitColor, st.exit);
        // The header draws its story progress line from this.
        header?.style.setProperty('--story-progress', String(progress));

        // WebGL: which chapter is on screen, and during a seam which one is arriving.
        if (glRef.current) {
          const shown = st.chapters
            .map((c, i) => ({ i, v: i === 0 ? 1 - c.leave : c.visible }))
            .filter((x) => x.v > 0.001);
          const a = shown[0]?.i ?? 0;
          const b = shown[1]?.i ?? a;
          const fr = (i: number) => {
            const ch = chapters[i];
            return splitFrame(st.chapters[i].frame, ch.intro, ch.outro).frame * ((ch.frames?.count ?? 1) - 1);
          };
          // The 3D pour starts once the seam into its chapter has cleared.
          const pourIdx = chapters.findIndex((c) => c.pour3d && c.intro);
          let pour: GLView['pour'];
          if (pourIdx >= 0) {
            const pc = st.chapters[pourIdx];
            const bridge = splitFrame(pc.frame, chapters[pourIdx].intro).bridge;
            const t = Math.min(1, Math.max(0, (bridge - 0.3) / 0.7));
            if (pc.visible > 0.001) pour = { chapter: pourIdx, t };
          }
          // The ghee pour: over the outro, holding its last pose while the story exits.
          const gIdx = chapters.findIndex((c) => c.gheePour3d && c.outro);
          let ghee: GLView['ghee'];
          if (gIdx >= 0) {
            const gc = st.chapters[gIdx];
            const outro = chapters[gIdx].outro!;
            const t = gc.frame >= 1 - outro.share ? splitFrame(gc.frame, undefined, outro).bridge : 0;
            const shown = gIdx === st.chapters.length - 1 ? 1 - st.exit : gc.visible;
            if (t > 0 && shown > 0.001) ghee = { t: Math.max(t, 0.0001), veil: Math.min(1, t / 0.14) };
          }
          const view: GLView = {
            pour,
            ghee,
            a,
            b,
            mix: b !== a ? st.chapters[b].enter : 0,
            frameA: fr(a),
            frameB: fr(b),
            driftA: st.chapters[a].drift,
            driftB: st.chapters[b].drift,
          };
          glRef.current.set(view);
        }

        st.chapters.forEach((c, i) => {
          const on = c.visible > 0.001 || c.text > 0.001 || (i === 0 && c.leave < 0.999);
          if (!on && !wasOn[i]) return;
          wasOn[i] = on;
          // Frames crossfade between chapters; each chapter slowly pushes in.
          const opacity = i === 0 ? 1 : c.enter;
          const canvas = canvasRefs.current[i];
          // With the WebGL stage the 2D canvases are unused.
          if (canvas && !glRef.current) gsap.set(canvas, { opacity, scale: 1 + 0.07 * c.drift });
          const glow = ambientRefs.current[i];
          if (glow) glow.style.opacity = String(opacity);
          const ch = chapters[i];
          const split = splitFrame(c.frame, ch.intro, ch.outro);
          seqs.current[i]?.draw(split.frame * ((ch.frames?.count ?? 1) - 1));
          const bridge = ch.intro ?? ch.outro;
          const bridgeEl = bridgeRefs.current[i];
          if (bridge && bridgeEl) {
            const live = ch.intro ? split.bridge < 1 : split.bridge > 0;
            bridgeEl.style.opacity = String(live ? (i === 0 ? 1 - c.leave : c.visible) : 0);
            const filter = applyBridge(bridgeEl, bridge.kind, split.bridge);
            if (canvas) canvas.style.filter = filter;
          }

          const layer = layerRefs.current[i];
          if (layer) gsap.set(layer, { autoAlpha: c.text, y: (1 - c.textEnter) * 36 - c.textLeave * 36 });
          const ghost = ghostRefs.current[i];
          if (ghost) gsap.set(ghost, { opacity: 0.5 * c.text, xPercent: -10 + 20 * c.drift });

          const count = countRefs.current[i];
          const countTo = chapters[i].stat.countTo;
          if (count && countTo !== undefined) count.textContent = String(Math.round(countTo * c.frame));
        });

        // Title masks, callouts, sketches, the rail and the exit into the next section.
        applyStoryElements(
          st,
          {
            layers: layerRefs.current,
            marks: markRefs.current,
            scenes: canvasRefs.current,
            rail: railRef.current,
            railFill: railFillRef.current,
            railSteps: railStepRefs.current,
            scene: glRef.current ? glCanvasRef.current : sceneRef.current,
            ambient: glRef.current ? null : ambientRef.current,
            scrim: scrimRef.current,
          },
          chapters.map((c) => (liveOn && c.live ? undefined : c.callouts)),
        );
        particlesRef.current?.setWeights(particleWeights(st, chapters.map((c) => c.particles)));
      };

      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => render(self.progress),
        onRefresh: (self) => render(self.progress),
      });
      render(trigger.progress);
    },
    { scope: sectionRef, dependencies: [reduced, total, gl, liveOn] },
  );

  // Reduced motion: each chapter as its own still screen with its text.
  if (reduced) {
    return (
      <section ref={sectionRef} id={id} className="story is-static" aria-label={label}>
        {chapters.map((c, i) => (
          <div key={c.eyebrow} className="story-static">
            <div className="story-scene">
              <SceneLayer
                chapter={c}
                className="is-first"
                setRef={(el) => {
                  canvasRefs.current[i] = el;
                }}
              />
            </div>
            <div className="story-scrim" />
            <div className="story-layer is-first">
              <ChapterText chapter={c} index={i} countRefs={countRefs} reduced />
            </div>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section ref={sectionRef} id={id} className="story" style={{ height: `${(total + 1) * 100}vh` }} aria-label={label}>
      <div ref={stageRef} className="story-stage">
        {gl && <canvas ref={glCanvasRef} className="story-gl" aria-hidden="true" />}

        {gl === false && (
        <>
        <div ref={ambientRef} className="story-ambient" aria-hidden="true">
          {chapters.map((c, i) => (
            <canvas
              key={`glow-${c.eyebrow}`}
              ref={(el) => {
                ambientRefs.current[i] = el;
              }}
              className={i === 0 ? 'is-first' : undefined}
            />
          ))}
        </div>

        <div ref={sceneRef} className="story-scene">
          {chapters.map((c, i) => (
            <SceneLayer
              key={`canvas-${c.eyebrow}`}
              chapter={c}
              className={i === 0 ? 'is-first' : ''}
              setRef={(el) => {
                canvasRefs.current[i] = el;
              }}
            />
          ))}
        </div>
        </>
        )}

        <div ref={scrimRef} className="story-scrim" />

        <canvas ref={particleCanvasRef} className="story-particles" aria-hidden="true" />

        {DRAWN_BRIDGES && (
        <div className="story-bridges" aria-hidden="true">
          {chapters.map((c, i) => {
            const bridge = c.intro ?? c.outro;
            if (!bridge) return null;
            return (
              <div
                key={`bridge-${c.eyebrow}`}
                ref={(el) => {
                  bridgeRefs.current[i] = el;
                }}
                className="story-bridge"
                dangerouslySetInnerHTML={{ __html: BRIDGE_SVG[bridge.kind] }}
              />
            );
          })}
        </div>
        )}

        <div className="story-marks" aria-hidden="true">
          {chapters.map((c, i) => (
            <div
              key={`marks-${c.eyebrow}`}
              ref={(el) => {
                markRefs.current[i] = el;
              }}
              className="story-mark-set"
            >
              {(liveOn && c.live ? undefined : c.callouts)?.map((co) => (
                <div
                  key={co.label}
                  className={`callout is-${co.side ?? 'right'}`}
                  style={{ '--x': co.x, '--y': co.y } as CSSProperties}
                >
                  <span className="callout-dot" />
                  <svg className="callout-line" viewBox="0 0 90 46" preserveAspectRatio="none">
                    <path d="M0 46 L34 2 H90" pathLength={1} />
                  </svg>
                  <span className="callout-label">{co.label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {chapters.map((c, i) => (
          <p
            key={`ghost-${c.ghostWord}`}
            ref={(el) => {
              ghostRefs.current[i] = el;
            }}
            className="chapter-ghost story-ghost"
            aria-hidden="true"
          >
            {c.ghostWord}
          </p>
        ))}

        {chapters.map((c, i) => (
          <div
            key={`layer-${c.eyebrow}`}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            className={`story-layer${i === 0 ? ' is-first' : ''}`}
          >
            <ChapterText chapter={c} index={i} countRefs={countRefs} />
          </div>
        ))}

        <div ref={railRef} className="story-rail" aria-hidden="true">
          <span className="story-rail-track">
            <span ref={railFillRef} className="story-rail-fill" />
          </span>
          <ol>
            {chapters.map((c, i) => (
              <li
                key={`rail-${c.ghostWord}`}
                ref={(el) => {
                  railStepRefs.current[i] = el;
                }}
                className={`story-rail-step${i === 0 ? ' is-done is-active' : ''}`}
              >
                <span className="story-rail-dot" />
                <span className="story-rail-label">{c.ghostWord}</span>
              </li>
            ))}
          </ol>
        </div>

      </div>
    </section>
  );
}

/** The chapter's picture: its frame canvas, or a placeholder scene until the video exists. */
function SceneLayer({
  chapter: c,
  className,
  setRef,
}: {
  chapter: StoryChapter;
  className: string;
  setRef: (el: HTMLElement | null) => void;
}) {
  if (c.frames) return <canvas ref={setRef} className={`story-canvas ${className}`} aria-hidden="true" />;
  return (
    <div ref={setRef} className={`story-canvas story-placeholder field-${c.field} ${className}`} aria-hidden="true">
      {c.sketch && <div className="story-sketch" dangerouslySetInnerHTML={{ __html: SKETCHES[c.sketch] }} />}
      <span className="story-placeholder-tag">Sketch · video in production</span>
    </div>
  );
}

function ChapterText({
  chapter: c,
  index,
  countRefs,
  reduced,
}: {
  chapter: StoryChapter;
  index: number;
  countRefs: MutableRefObject<(HTMLSpanElement | null)[]>;
  reduced?: boolean;
}) {
  const Heading = index === 0 ? 'h1' : 'h2';
  const counts = c.stat.countTo !== undefined;
  return (
    <>
      <div className="chapter-head">
        <p className="chapter-micro">{c.eyebrow}</p>
        <Heading className="chapter-title">
          {c.titleLines.map((line, k) => (
            <span key={line} className="line">
              <span className="line-inner" style={{ '--i': k } as CSSProperties}>
                {line}
              </span>
            </span>
          ))}
          <span className="accent">
            <span className="line-inner" style={{ '--i': c.titleLines.length } as CSSProperties}>
              {c.accent}
            </span>
          </span>
        </Heading>
      </div>
      <div className="chapter-note">
        <p className="chapter-micro">{c.note.label}</p>
        <p className="chapter-text">{c.note.text}</p>
      </div>
      <div className="chapter-stat">
        <span className="chapter-stat-num">
          {counts ? (
            <span
              ref={(el) => {
                countRefs.current[index] = el;
              }}
            >
              {reduced ? c.stat.countTo : 0}
            </span>
          ) : (
            c.stat.value
          )}
          <span className="chapter-stat-unit">{c.stat.unit}</span>
        </span>
        <span className="chapter-stat-caption">{c.stat.caption}</span>
      </div>
    </>
  );
}
