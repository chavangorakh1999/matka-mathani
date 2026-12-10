// GENERATED from lib/story-timeline.ts — do not edit.
// Pure maths for the continuous story: given how far the visitor has scrolled through the pinned
// stage (in viewport heights), returns what every layer should look like. Shared by the React
// component and mirrored in prototype/js/story-timeline.js.
export const TRANSITION = 0.7; // width of a crossfade between chapters, in viewport heights
export const EXIT = 0.7; // length of the fade into the next section at the end
export const FRAMES_SHARE = 0.78; // part of a chapter during which its frames play; the rest holds the last frame
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
export function storyLength(lengths) {
    return lengths.reduce((a, b) => a + b, 0) + EXIT;
}
/**
 * `seams[i]` is how wide (in viewport heights) the hand-over into chapter i is; it defaults to
 * TRANSITION. Pours get wider seams so the liquid lingers.
 */
export function storyState(u, lengths, seams = []) {
    const T = (i) => seams[i] ?? TRANSITION;
    const starts = [];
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
        if (i > 0)
            breath = Math.max(breath, 1 - Math.min(1, Math.abs(u - s) / (tIn / 2)));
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
        }
        else if (u >= starts[i]) {
            from = i;
            mix = exit;
            toExit = true;
        }
    }
    let active = 0;
    chapters.forEach((c, i) => {
        if (c.visible >= chapters[active].visible)
            active = i;
    });
    return { chapters, from, mix, toExit, exit, breath, active };
}
/** Linear blend of two #rrggbb colours. */
export function mixHex(a, b, t) {
    const pa = parseInt(a.replace('#', ''), 16);
    const pb = parseInt(b.replace('#', ''), 16);
    const ch = (shift) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
    return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
