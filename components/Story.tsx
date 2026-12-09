'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { FrameSequence } from '@/lib/frame-sequence';
import { mixHex, storyLength, storyState } from '@/lib/story-timeline';
import { useLoadProgress } from './LoadProgress';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type ChapterField = 'dawn' | 'milk' | 'clay' | 'night' | 'lime' | 'butter' | 'ghee';

export type StoryChapter = {
  field: ChapterField;
  /** Frame URL patterns with `{n}`. Without a mobile set, phones crop the desktop frames at `mobileFocusX`. */
  frames: { desktop: string; mobile?: string; count: number; mobileFocusX?: number };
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
 * The whole story as one pinned stage. The scene window stays in place while each chapter's frames
 * play inside it; between chapters the frames crossfade, the background colour melts from one field
 * to the next, and the outgoing text and ghost word leave before the next ones arrive. At the end the
 * stage fades into `exitField` so the page carries on without a hard edge.
 * The timing maths lives in lib/story-timeline.ts.
 */
export function Story({ id, label, chapters, exitField }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ghostRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const countRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const dotRefs = useRef<(HTMLLIElement | null)[]>([]);
  const seqs = useRef<FrameSequence[]>([]);
  const { report, finish } = useLoadProgress();
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);

  const lengths = chapters.map((c) => c.length);
  const total = storyLength(lengths);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    setDesktop(mq.matches);
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Frames: chapter 1 first (it drives the preloader), then the rest one after another.
  useEffect(() => {
    if (desktop === null) return;
    let cancelled = false;
    const list = chapters.map((c, i) => {
      const useMobileSet = !desktop && Boolean(c.frames.mobile);
      const seq = new FrameSequence(canvasRefs.current[i]!, {
        pattern: useMobileSet ? c.frames.mobile! : c.frames.desktop,
        count: c.frames.count,
        focusX: desktop || useMobileSet ? 0.5 : (c.frames.mobileFocusX ?? 0.5),
      });
      seq.observe();
      return seq;
    });
    seqs.current = list;

    (async () => {
      await list[0].load((loaded, totalFrames) => report(loaded / totalFrames));
      if (cancelled) return;
      if (reduced) list[0].draw(chapters[0].frames.count - 1, true);
      finish();
      ScrollTrigger.refresh();
      for (let i = 1; i < list.length && !cancelled; i++) {
        await list[i].load();
        if (reduced) list[i].draw(chapters[i].frames.count - 1, true);
      }
    })();

    return () => {
      cancelled = true;
      list.forEach((s) => s.destroy());
      seqs.current = [];
    };
    // chapters is static page data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, reduced, report, finish]);

  // One ScrollTrigger maps scroll to story position; storyState() says what each layer does.
  useGSAP(
    () => {
      if (reduced) return;
      const fields = chapters.map((c) => cssVar(`--field-${c.field}`));
      const inks = chapters.map((c) => cssVar(`--on-field-${c.field}`));
      const exitColor = cssVar(`--field-${exitField}`);

      const render = (progress: number) => {
        const st = storyState(progress * total, lengths);
        const stage = stageRef.current;
        const win = windowRef.current;
        if (!stage || !win) return;

        const to = st.toExit ? exitColor : fields[Math.min(st.from + 1, fields.length - 1)];
        stage.style.backgroundColor = mixHex(fields[st.from], to, st.mix);
        stage.style.color = inks[st.active];
        gsap.set(win, { autoAlpha: 1 - st.exit, scale: (1 - 0.05 * st.breath) * (1 - 0.08 * st.exit) });

        st.chapters.forEach((c, i) => {
          const canvas = canvasRefs.current[i];
          if (canvas) canvas.style.opacity = String(i === 0 ? 1 : c.enter);
          seqs.current[i]?.draw(c.frame * (chapters[i].frames.count - 1));

          const layer = layerRefs.current[i];
          if (layer) gsap.set(layer, { autoAlpha: c.text, y: (1 - c.textEnter) * 36 - c.textLeave * 36 });
          const ghost = ghostRefs.current[i];
          if (ghost) gsap.set(ghost, { opacity: 0.28 * c.text, xPercent: -10 + 20 * c.drift });

          const count = countRefs.current[i];
          const countTo = chapters[i].stat.countTo;
          if (count && countTo !== undefined) count.textContent = String(Math.round(countTo * c.frame));
          dotRefs.current[i]?.classList.toggle('is-active', i === st.active);
        });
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
    { scope: sectionRef, dependencies: [reduced, total] },
  );

  // Reduced motion: each chapter as its own still screen with its text.
  if (reduced) {
    return (
      <section ref={sectionRef} id={id} className="story is-static" aria-label={label}>
        {chapters.map((c, i) => (
          <div key={c.eyebrow} className={`chapter-stage story-static field-${c.field}`} style={{ background: 'var(--field)' }}>
            <div className="chapter-window">
              <canvas
                ref={(el) => {
                  canvasRefs.current[i] = el;
                }}
                className="chapter-canvas"
                aria-hidden="true"
              />
            </div>
            <ChapterText chapter={c} index={i} countRefs={countRefs} reduced />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section ref={sectionRef} id={id} className="story" style={{ height: `${(total + 1) * 100}vh` }} aria-label={label}>
      <div ref={stageRef} className="story-stage">
        {chapters.map((c, i) => (
          <p
            key={`ghost-${c.ghostWord}`}
            ref={(el) => {
              ghostRefs.current[i] = el;
            }}
            className={`chapter-ghost story-ghost field-${c.field}`}
            aria-hidden="true"
          >
            {c.ghostWord}
          </p>
        ))}

        <div ref={windowRef} className="chapter-window">
          {chapters.map((c, i) => (
            <canvas
              key={`canvas-${c.eyebrow}`}
              ref={(el) => {
                canvasRefs.current[i] = el;
              }}
              className={`story-canvas${i === 0 ? ' is-first' : ''}`}
              aria-hidden="true"
            />
          ))}
        </div>

        {chapters.map((c, i) => (
          <div
            key={`layer-${c.eyebrow}`}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            className={`story-layer field-${c.field}${i === 0 ? ' is-first' : ''}`}
          >
            <ChapterText chapter={c} index={i} countRefs={countRefs} />
          </div>
        ))}

        <ol className="story-progress" aria-hidden="true">
          {chapters.map((c, i) => (
            <li
              key={`dot-${c.eyebrow}`}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
            />
          ))}
        </ol>
      </div>
    </section>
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
          {c.titleLines.map((line) => (
            <span key={line} className="line">
              {line}
            </span>
          ))}
          <span className="accent">{c.accent}</span>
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
