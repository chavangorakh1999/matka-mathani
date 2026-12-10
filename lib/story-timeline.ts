// Pure maths for the continuous story: given how far the visitor has scrolled through the pinned
// stage (in viewport heights), returns what every layer should look like. Shared by the React
// component and mirrored in prototype/js/story-timeline.js.

export const TRANSITION = 0.7; // width of a crossfade between chapters, in viewport heights
export const EXIT = 0.7; // length of the fade into the next section at the end
export const FRAMES_SHARE = 0.78; // part of a chapter during which its frames play; the rest holds the last frame

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export type ChapterState = {
  visible: number; // 0..1
  enter: number; // 0..1, 1 once fully in
  leave: number; // 0..1, 1 once fully out
  text: number; // 0..1 text visibility: the outgoing text leaves before the incoming one arrives
  textEnter: number;
  textLeave: number;
  frame: number; // 0..1 through this chapter's frames
  drift: number; // 0..1 through the whole chapter
};

export type StoryState = {
  chapters: ChapterState[];
  /** Index of the chapter whose colour the background is moving from, and how far towards the next (or the exit). */
  from: number;
  mix: number;
  toExit: boolean;
  exit: number;
  breath: number; // 0..1 peak at chapter boundaries
  active: number;
};

export function storyLength(lengths: number[]) {
  return lengths.reduce((a, b) => a + b, 0) + EXIT;
}

/**
 * `seams[i]` is how wide (in viewport heights) the hand-over into chapter i is; it defaults to
 * TRANSITION. Pours get wider seams so the liquid lingers.
 */
export function storyState(u: number, lengths: number[], seams: (number | undefined)[] = []): StoryState {
  const T = (i: number) => seams[i] ?? TRANSITION;
  const starts: number[] = [];
  let acc = 0;
  for (const L of lengths) {
    starts.push(acc);
    acc += L;
  }
  const last = lengths.length - 1;
  const end = acc;
  const exit = smooth(end, end + EXIT, u);

  let breath = 0;
  const chapters = lengths.map((L, i) => {
    const s = starts[i];
    const tIn = T(i);
    const tOut = T(i + 1);
    const enter = i === 0 ? 1 : smooth(s - tIn / 2, s + tIn / 2, u);
    const leave = i === last ? exit : smooth(s + L - tOut / 2, s + L + tOut / 2, u);
    if (i > 0) breath = Math.max(breath, 1 - Math.min(1, Math.abs(u - s) / (tIn / 2)));
    const textEnter = i === 0 ? 1 : smooth(s, s + tIn / 2, u);
    const textLeave = i === last ? exit : smooth(s + L - tOut / 2, s + L, u);
    return {
      visible: enter * (1 - leave),
      enter,
      leave,
      text: textEnter * (1 - textLeave),
      textEnter,
      textLeave,
      frame: clamp((u - s) / (L * FRAMES_SHARE)),
      drift: clamp((u - s) / L),
    };
  });

  // Background: find the boundary we are crossing.
  let from = 0;
  let mix = 0;
  let toExit = false;
  for (let i = 0; i < lengths.length; i++) {
    const boundary = starts[i] + lengths[i];
    if (i < last) {
      const m = smooth(boundary - TRANSITION / 2, boundary + TRANSITION / 2, u);
      if (u >= starts[i]) {
        from = i;
        mix = m;
      }
      if (m >= 1) {
        from = i + 1;
        mix = 0;
      }
    } else if (u >= starts[i]) {
      from = i;
      mix = exit;
      toExit = true;
    }
  }

  let active = 0;
  chapters.forEach((c, i) => {
    if (c.visible >= chapters[active].visible) active = i;
  });

  return { chapters, from, mix, toExit, exit, breath, active };
}

/** Linear blend of two #rrggbb colours. */
export function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.replace('#', ''), 16);
  const pb = parseInt(b.replace('#', ''), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
