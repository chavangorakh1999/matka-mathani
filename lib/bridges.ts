// Scroll-driven hand-offs drawn over the chapter frames, so one chapter's action carries into the
// next instead of only crossfading:
//   pour-milk  (chapter 3 intro): the brass bucket swings in and pours the morning's milk into the
//              handi on the chulha, a clay lid drops on and rattles, then lifts away into the boil.
//   pour-ghee  (chapter 6 outro): the kadhai softens into the background while a ladle pours the
//              ghee into a glass jar; the green lid drops and twists on, the label appears.
// While a bridge plays, the chapter's frames hold still (splitFrame). Coordinates are the 16:9
// frame in a 1600x900 viewBox, matching the cover-scaled canvas. Framework-free, shared with the
// prototype.

export type BridgeKind = 'pour-milk' | 'pour-ghee';
export type Bridge = { kind: BridgeKind; /** share of the chapter's frame progress the bridge uses */ share: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0..1 progress of t through [a, b]. */
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x: number) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Splits a chapter's frame progress into the frames' own progress and the bridge's. */
export function splitFrame(frame: number, intro?: Bridge, outro?: Bridge) {
  if (intro) return { frame: seg(frame, intro.share, 1), bridge: seg(frame, 0, intro.share) };
  if (outro) return { frame: seg(frame, 0, 1 - outro.share), bridge: seg(frame, 1 - outro.share, 1) };
  return { frame, bridge: 0 };
}

const svg = (kind: BridgeKind, body: string) =>
  `<svg class="bridge bridge-${kind}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;

// Handi mouth in chapter 3's first frame.
const MX = 832;
const MY = 432;
// Spout of the bucket while pouring (it pours from the right, over the empty wall).
const SX = 975;
const SY = 236;

export const BRIDGE_SVG: Record<BridgeKind, string> = {
  'pour-milk': svg(
    'pour-milk',
    `
    <defs>
      <linearGradient id="br-brass" x1="0" x2="1">
        <stop offset="0" stop-color="#7a5414"/><stop offset=".35" stop-color="#f3d27a"/><stop offset=".6" stop-color="#c8952f"/><stop offset="1" stop-color="#6e4a12"/>
      </linearGradient>
      <linearGradient id="br-milk" x1="0" x2="1"><stop offset="0" stop-color="#efe6d2"/><stop offset=".5" stop-color="#fffdf7"/><stop offset="1" stop-color="#e8dcc4"/></linearGradient>
      <linearGradient id="br-clay" x1="0" x2="1">
        <stop offset="0" stop-color="#6e3216"/><stop offset=".4" stop-color="#c06a36"/><stop offset=".7" stop-color="#a4552a"/><stop offset="1" stop-color="#5a2810"/>
      </linearGradient>
      <filter id="br-soft"><feGaussianBlur stdDeviation="10"/></filter>
    </defs>
    <path data-b="stream" pathLength="1" d="M${SX} ${SY} C${SX - 50} ${SY + 10} ${MX + 20} ${MY - 150} ${MX + 6} ${MY - 4}" fill="none" stroke="url(#br-milk)" stroke-width="20" stroke-linecap="round"/>
    <path data-b="stream2" pathLength="1" d="M${SX} ${SY} C${SX - 50} ${SY + 10} ${MX + 20} ${MY - 150} ${MX + 6} ${MY - 4}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/>
    <g data-b="splash" fill="#fffaf0">
      <ellipse class="br-ripple" cx="${MX + 6}" cy="${MY}" rx="40" ry="8" fill="none" stroke="#fffaf0" stroke-width="3"/>
      <circle class="br-drop d1" cx="${MX + 6}" cy="${MY - 4}" r="5"/><circle class="br-drop d2" cx="${MX + 6}" cy="${MY - 4}" r="4"/>
      <circle class="br-drop d3" cx="${MX + 6}" cy="${MY - 4}" r="3.5"/><circle class="br-drop d4" cx="${MX + 6}" cy="${MY - 4}" r="4.5"/>
    </g>
    <g data-b="bucket">
      <g transform="translate(${SX} ${SY}) scale(-1 1)">
        <path d="M-236 6 L-206 214 Q-130 236 -44 214 L-14 6 Z" fill="url(#br-brass)" stroke="#5e3f0e" stroke-width="3"/>
        <path d="M-226 70 Q-125 92 -24 70 M-216 150 Q-125 170 -34 150" stroke="#8a611c" stroke-width="5" fill="none" opacity=".7"/>
        <ellipse cx="-125" cy="6" rx="111" ry="20" fill="#f6dc8e" stroke="#7a5414" stroke-width="4"/>
        <ellipse cx="-125" cy="8" rx="96" ry="13" fill="url(#br-milk)"/>
        <path d="M-232 18 C-240 -110 -10 -110 -18 18" fill="none" stroke="#a87b2a" stroke-width="7"/>
      </g>
    </g>
    <g data-b="steam" filter="url(#br-soft)" fill="#fffaf2">
      <circle cx="${MX - 120}" cy="${MY - 6}" r="26"/><circle cx="${MX + 118}" cy="${MY - 8}" r="22"/><circle cx="${MX}" cy="${MY - 90}" r="40"/>
    </g>
    <g data-b="lid">
      <ellipse cx="${MX}" cy="${MY + 2}" rx="138" ry="25" fill="#5a2810"/>
      <path d="M${MX - 136} ${MY} Q${MX} ${MY - 118} ${MX + 136} ${MY} Q${MX} ${MY + 22} ${MX - 136} ${MY} Z" fill="url(#br-clay)" stroke="#4a200c" stroke-width="3"/>
      <path d="M${MX - 96} ${MY - 30} Q${MX} ${MY - 86} ${MX + 96} ${MY - 30}" fill="none" stroke="#e7a36d" stroke-opacity=".5" stroke-width="4"/>
      <ellipse cx="${MX}" cy="${MY - 62}" rx="24" ry="12" fill="#8f4420" stroke="#4a200c" stroke-width="3"/>
      <ellipse cx="${MX}" cy="${MY - 68}" rx="16" ry="7" fill="#c06a36"/>
    </g>`,
  ),

  'pour-ghee': svg(
    'pour-ghee',
    `
    <defs>
      <linearGradient id="br-ghee" x1="0" x2="1"><stop offset="0" stop-color="#c8790f"/><stop offset=".45" stop-color="#ffcf5a"/><stop offset="1" stop-color="#d98a16"/></linearGradient>
      <linearGradient id="br-ghee-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd977"/><stop offset="1" stop-color="#d5860f"/></linearGradient>
      <linearGradient id="br-lid" x1="0" x2="1"><stop offset="0" stop-color="#1f4a26"/><stop offset=".4" stop-color="#4f8f4c"/><stop offset="1" stop-color="#1c4022"/></linearGradient>
      <linearGradient id="br-brass2" x1="0" x2="1"><stop offset="0" stop-color="#7a5414"/><stop offset=".4" stop-color="#f3d27a"/><stop offset="1" stop-color="#8a611c"/></linearGradient>
      <radialGradient id="br-vig" cx=".55" cy=".55" r=".75"><stop offset=".45" stop-color="#140b05" stop-opacity="0"/><stop offset="1" stop-color="#140b05" stop-opacity=".75"/></radialGradient>
      <clipPath id="br-jar-in"><rect x="712" y="452" width="216" height="356" rx="26"/></clipPath>
    </defs>
    <rect data-b="vignette" x="0" y="0" width="1600" height="900" fill="url(#br-vig)"/>
    <line data-b="stream" x1="836" y1="300" x2="836" y2="300" stroke="#eea726" stroke-width="15" stroke-linecap="round"/>
    <line data-b="stream2" x1="833" y1="300" x2="833" y2="300" stroke="#ffe39a" stroke-width="4" stroke-linecap="round"/>
    <g data-b="ladle">
      <path d="M836 296 L1180 -40" stroke="url(#br-brass2)" stroke-width="16" stroke-linecap="round"/>
      <path d="M836 296 Q836 226 916 226 Q996 226 996 290 Z" fill="url(#br-brass2)" stroke="#6e4a12" stroke-width="3"/>
      <ellipse cx="916" cy="292" rx="80" ry="14" fill="#ffcf5a"/>
    </g>
    <g data-b="jar">
      <ellipse cx="820" cy="826" rx="150" ry="20" fill="#000" opacity=".35"/>
      <rect x="700" y="440" width="240" height="384" rx="36" fill="rgba(255,255,255,.07)"/>
      <g clip-path="url(#br-jar-in)">
        <rect data-b="fill" x="700" y="452" width="240" height="356" fill="url(#br-ghee-v)"/>
        <ellipse data-b="surface" cx="820" cy="808" rx="110" ry="9" fill="#ffe08a"/>
      </g>
      <rect x="700" y="440" width="240" height="384" rx="36" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="4"/>
      <rect x="722" y="410" width="196" height="38" rx="10" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
      <path d="M728 480 V780" stroke="#fff" stroke-opacity=".35" stroke-width="14" stroke-linecap="round"/>
      <path d="M754 470 V560" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>
      <g data-b="label">
        <rect x="700" y="610" width="240" height="96" fill="#f4ede0"/>
        <text x="820" y="652" text-anchor="middle" class="br-label-brand">MATKA &amp; MATHANI</text>
        <text x="820" y="686" text-anchor="middle" class="br-label-name">bilona ghee</text>
      </g>
      <g data-b="lid">
        <rect x="712" y="380" width="216" height="46" rx="10" fill="url(#br-lid)" stroke="#173a1c" stroke-width="3"/>
        <path d="M740 386 V420 M768 386 V420 M796 386 V420 M824 386 V420 M852 386 V420 M880 386 V420 M908 386 V420" stroke="#173a1c" stroke-opacity=".5" stroke-width="3"/>
      </g>
    </g>`,
  ),
};

type Parts = Record<string, SVGElement | null>;
const cache = new WeakMap<Element, Parts>();
function parts(root: Element): Parts {
  let p = cache.get(root);
  if (!p) {
    p = {};
    root.querySelectorAll<SVGElement>('[data-b]').forEach((el) => {
      p![el.dataset.b!] = el;
    });
    cache.set(root, p);
  }
  return p;
}
const set = (el: SVGElement | null, style: Partial<Record<string, string>>) => {
  if (el) Object.assign(el.style, style);
};

/**
 * Poses a bridge at progress t (0..1). Returns a CSS filter for the chapter's frame canvas
 * (the ghee pour softens the kadhai behind the jar), or '' for none.
 */
export function applyBridge(root: Element, kind: BridgeKind, t: number): string {
  const p = parts(root);
  if (kind === 'pour-milk') {
    // Bucket: swings in (0-.16), tips to pour (.12-.22), tips back and leaves (.62-.76).
    const enter = easeOut(seg(t, 0, 0.16));
    const leave = easeInOut(seg(t, 0.62, 0.76));
    const tip = easeInOut(seg(t, 0.1, 0.22)) * (1 - easeInOut(seg(t, 0.6, 0.7)));
    const dx = lerp(560, 0, enter) + lerp(0, 600, leave);
    const dy = lerp(-380, 0, enter) + lerp(0, -260, leave);
    set(p.bucket, {
      transform: `translate(${dx}px, ${dy}px) rotate(${lerp(8, -72, tip)}deg)`,
      transformOrigin: `${SX}px ${SY}px`,
      transformBox: 'view-box',
      opacity: String(t >= 1 ? 0 : 1),
    });
    // Stream: grows from the spout (.2-.27), holds, its tail falls away (.6-.68).
    const head = easeOut(seg(t, 0.19, 0.27));
    const tail = easeInOut(seg(t, 0.6, 0.68));
    for (const s of [p.stream, p.stream2]) {
      set(s, {
        strokeDasharray: `${Math.max(0.0001, head - tail)} 2`,
        strokeDashoffset: String(-tail),
        opacity: head > 0 && tail < 1 ? '1' : '0',
      });
    }
    const pouring = head > 0.95 && tail < 0.2;
    root.classList.toggle('is-pouring', pouring);
    set(p.splash, { opacity: String(seg(t, 0.25, 0.3) * (1 - seg(t, 0.62, 0.66))) });
    // Lid: drops on with a bounce (.7-.8), rattles with the boil (.8-.92), lifts away (.92-1).
    const drop = easeOutBack(seg(t, 0.7, 0.8));
    const lift = easeInOut(seg(t, 0.92, 1));
    const rattle = seg(t, 0.8, 0.92) > 0 && lift === 0 ? Math.sin(t * 900) * 2.2 : 0;
    set(p.lid, {
      transform: `translate(${lift * 160}px, ${lerp(-520, 0, drop) - lift * 380 + Math.abs(rattle) * -1.5}px) rotate(${rattle + lift * 18}deg)`,
      transformOrigin: `${MX}px ${MY}px`,
      transformBox: 'view-box',
      opacity: String(t <= 0.7 ? 0 : 1 - seg(t, 0.95, 1)),
    });
    const puff = seg(t, 0.82, 0.98);
    set(p.steam, {
      opacity: String(Math.sin(puff * Math.PI) * 0.75),
      transform: `translateY(${-puff * 60}px) scale(${1 + puff * 0.6})`,
      transformOrigin: `${MX}px ${MY}px`,
      transformBox: 'view-box',
    });
    return '';
  }

  // pour-ghee
  const jarIn = easeOut(seg(t, 0, 0.16));
  set(p.jar, { transform: `translateY(${lerp(560, 0, jarIn)}px)` });
  set(p.vignette, { opacity: String(seg(t, 0, 0.2)) });
  const ladleIn = easeOut(seg(t, 0.1, 0.2));
  const ladleOut = easeInOut(seg(t, 0.7, 0.8));
  const tip = easeInOut(seg(t, 0.16, 0.24)) * (1 - easeInOut(seg(t, 0.66, 0.72)));
  set(p.ladle, {
    transform: `translate(${lerp(260, 0, ladleIn) + ladleOut * 320}px, ${lerp(-420, 0, ladleIn) - ladleOut * 420}px) rotate(${-tip * 38}deg)`,
    transformOrigin: '836px 296px',
    transformBox: 'view-box',
  });
  const fill = easeInOut(seg(t, 0.24, 0.68));
  const surfaceY = 808 - fill * 330;
  set(p.fill, { transform: `translateY(${surfaceY - 452}px)` });
  p.surface?.setAttribute('cy', surfaceY.toFixed(1));
  const head = seg(t, 0.22, 0.26);
  const tail = seg(t, 0.66, 0.71);
  for (const s of [p.stream, p.stream2]) {
    if (!s) continue;
    s.setAttribute('y1', lerp(300, surfaceY, tail).toFixed(1));
    s.setAttribute('y2', lerp(300, surfaceY, head).toFixed(1));
    s.style.opacity = head > 0 && tail < 1 ? '1' : '0';
  }
  const drop = easeOutBack(seg(t, 0.76, 0.86));
  const twist = seg(t, 0.86, 0.95);
  set(p.lid, {
    transform: `translateY(${lerp(-460, 0, drop)}px) scaleX(${1 - Math.abs(Math.sin(twist * Math.PI * 2)) * 0.08})`,
    transformOrigin: '820px 403px',
    transformBox: 'view-box',
    opacity: String(t > 0.76 ? 1 : 0),
  });
  set(p.label, { opacity: String(easeOut(seg(t, 0.9, 1))) });
  const soft = seg(t, 0, 0.2);
  return soft > 0 ? `blur(${(soft * 7).toFixed(2)}px) brightness(${(1 - soft * 0.3).toFixed(3)})` : '';
}
