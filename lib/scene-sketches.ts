// Animated line-art scenes for chapters whose video is not made yet. Each is an SVG drawn in the
// stage's 16:9 space; CSS animates the loops (flames, steam, churning) and the chapter's scroll
// progress arrives as `--p` (0..1) for the main change (malai thickening, night to dawn, butter
// rising, white butter turning gold). Trusted static markup, shared with the prototype.

export type SketchKind = 'boil' | 'curd' | 'churn' | 'ghee';

const C = '#fbf6ec'; // cream line
const svg = (kind: SketchKind, body: string) =>
  `<svg class="sketch sketch-${kind}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;

const chulha = `
  <ellipse cx="1050" cy="806" rx="430" ry="34" fill="#000" opacity=".28"/>
  <path d="M818 806 L858 636 H1242 L1282 806 Z" fill="#7a3b1c" stroke="${C}" stroke-opacity=".3" stroke-width="3"/>
  <path d="M858 636 H1242" stroke="${C}" stroke-opacity=".45" stroke-width="4"/>
  <path d="M985 806 Q985 712 1050 712 Q1115 712 1115 806 Z" fill="#1a0f08"/>
  <ellipse cx="1050" cy="790" rx="70" ry="26" fill="#ff8a2a" opacity=".35" class="sk-glow"/>
  <g class="sk-flames">
    <path class="sk-flame" d="M1020 800 C1005 770 1022 750 1030 728 C1040 752 1050 770 1040 800 Z" fill="#ffb347"/>
    <path class="sk-flame f2" d="M1042 802 C1030 764 1050 740 1056 712 C1070 744 1082 768 1064 802 Z" fill="#ffd27a"/>
    <path class="sk-flame f3" d="M1066 800 C1058 774 1072 758 1078 738 C1090 760 1094 780 1084 800 Z" fill="#ff9a3c"/>
  </g>
  <g stroke="#8a5a34" stroke-width="12" stroke-linecap="round" opacity=".9">
    <path d="M700 800 L800 760"/><path d="M690 784 L792 748"/><path d="M712 770 L806 736"/>
  </g>`;

const steam = (x: number, y: number) => `
  <g class="sk-steam" fill="none" stroke="${C}" stroke-width="7" stroke-linecap="round">
    <path class="s1" pathLength="1" d="M${x - 40} ${y} c-24 -40 24 -70 0 -110 c-24 -40 24 -70 0 -110"/>
    <path class="s2" pathLength="1" d="M${x} ${y - 10} c-24 -40 24 -70 0 -110 c-24 -40 24 -70 0 -120"/>
    <path class="s3" pathLength="1" d="M${x + 40} ${y} c-24 -40 24 -70 0 -110 c-24 -40 24 -70 0 -100"/>
  </g>`;

export const SKETCHES: Record<SketchKind, string> = {
  boil: svg(
    'boil',
    `
    <g>
      <ellipse cx="1050" cy="548" rx="178" ry="128" fill="#b4602f" stroke="${C}" stroke-opacity=".35" stroke-width="3"/>
      <path d="M940 548 Q1050 600 1160 548" stroke="${C}" stroke-opacity=".25" stroke-width="3" fill="none"/>
      <path d="M948 446 Q960 476 912 500 L1188 500 Q1140 476 1152 446 Z" fill="#9a4f25"/>
      <ellipse cx="1050" cy="446" rx="108" ry="22" fill="#7a3b1c" stroke="${C}" stroke-opacity=".4" stroke-width="3"/>
      <ellipse cx="1050" cy="447" rx="94" ry="15" fill="#fbfaf4"/>
      <ellipse class="sk-malai" cx="1050" cy="446" rx="90" ry="13" fill="#f1dca2"/>
      <path class="sk-malai" d="M985 446 q15 -6 30 0 t30 0 t30 0 t30 0" stroke="#d9b977" stroke-width="3" fill="none"/>
    </g>
    ${chulha}
    ${steam(1050, 420)}`,
  ),

  curd: svg(
    'curd',
    `
    <defs><clipPath id="sk-curd-win"><rect x="1190" y="150" width="250" height="290" rx="6"/></clipPath></defs>
    <rect x="1190" y="150" width="250" height="290" rx="6" class="sk-sky"/>
    <g clip-path="url(#sk-curd-win)">
      <g class="sk-stars" fill="${C}">
        <circle cx="1230" cy="190" r="3"/><circle class="t2" cx="1300" cy="230" r="2"/><circle cx="1400" cy="200" r="3"/>
        <circle class="t2" cx="1360" cy="290" r="2"/><circle cx="1250" cy="320" r="2"/><circle class="t2" cx="1420" cy="370" r="2.5"/>
      </g>
      <g class="sk-moon"><circle cx="1250" cy="260" r="30" fill="#f7efd8"/><circle cx="1264" cy="250" r="27" class="sk-moon-cut"/></g>
      <path d="M1190 400 Q1260 370 1330 395 T1440 385 V440 H1190 Z" fill="#0b1a12" opacity=".7"/>
    </g>
    <rect x="1190" y="150" width="250" height="290" rx="6" fill="none" stroke="#8a5a34" stroke-width="14"/>
    <path d="M1315 150 V440 M1190 295 H1440" stroke="#8a5a34" stroke-width="8"/>
    <path d="M640 330 H1120" stroke="#8a5a34" stroke-width="12" stroke-linecap="round"/>
    <g fill="#c9a24a"><ellipse cx="720" cy="306" rx="34" ry="24"/><ellipse cx="820" cy="300" rx="26" ry="30"/></g>
    <ellipse cx="950" cy="762" rx="150" ry="22" fill="none" stroke="#c49a5a" stroke-width="10"/>
    <ellipse cx="950" cy="612" rx="156" ry="146" fill="#a85a2c" stroke="${C}" stroke-opacity=".3" stroke-width="3"/>
    <path d="M820 560 Q950 620 1080 560" stroke="${C}" stroke-opacity=".2" stroke-width="3" fill="none"/>
    <path d="M888 470 L900 492 H1000 L1012 470 Z" fill="#8f4a22"/>
    <path d="M866 474 Q950 436 1034 474 L1050 524 Q1026 508 1004 528 Q978 508 952 528 Q926 508 900 528 Q874 508 850 524 Z" fill="#f4ede0" stroke="${C}" stroke-width="2"/>
    <path d="M872 492 Q950 478 1028 492" stroke="#b08b5a" stroke-width="4" fill="none"/>
    <g transform="translate(1150 728)"><path d="M-50 0 Q0 40 50 0 Z" fill="#d9a441"/><ellipse cx="0" cy="0" rx="50" ry="10" fill="#e8bd5c"/><path d="M10 -2 L70 -40" stroke="#d9a441" stroke-width="8" stroke-linecap="round"/></g>
    <g transform="translate(680 742)">
      <circle r="70" fill="#ffb347" opacity=".18" class="sk-glow"/>
      <path d="M-44 0 Q0 30 44 0 Q20 -8 0 -8 Q-20 -8 -44 0 Z" fill="#b4602f"/>
      <path class="sk-flame" d="M-8 -6 C-14 -28 0 -40 2 -58 C10 -38 16 -26 8 -6 Z" fill="#ffd27a"/>
    </g>`,
  ),

  churn: svg(
    'churn',
    `
    <rect x="1290" y="160" width="36" height="650" rx="6" fill="#8a5a34" stroke="${C}" stroke-opacity=".25" stroke-width="3"/>
    <path d="M1060 300 C1120 280 1230 280 1292 296 M1060 318 C1120 300 1230 300 1292 314" stroke="#c9a46a" stroke-width="6" fill="none"/>
    <ellipse cx="1040" cy="806" rx="250" ry="30" fill="#000" opacity=".28"/>
    <ellipse cx="1040" cy="640" rx="176" ry="160" fill="#a85a2c" stroke="${C}" stroke-opacity=".3" stroke-width="3"/>
    <path d="M890 600 Q1040 664 1190 600" stroke="${C}" stroke-opacity=".2" stroke-width="3" fill="none"/>
    <path d="M972 486 L984 512 H1096 L1108 486 Z" fill="#8f4a22"/>
    <ellipse cx="1040" cy="486" rx="86" ry="18" fill="#7a3b1c" stroke="${C}" stroke-opacity=".4" stroke-width="3"/>
    <ellipse cx="1040" cy="487" rx="74" ry="12" fill="#f6f1e4"/>
    <ellipse class="sk-swirl" cx="1040" cy="487" rx="44" ry="6" fill="none" stroke="#e3d8c0" stroke-width="3"/>
    <g class="sk-butter" fill="#f8e7a2" stroke="#e9cf76" stroke-width="2">
      <circle cx="1004" cy="482" r="12"/><circle class="b2" cx="1074" cy="480" r="10"/><circle class="b3" cx="1036" cy="476" r="14"/>
    </g>
    <rect x="1030" y="150" width="20" height="340" rx="8" fill="#c28a52" stroke="${C}" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="1040" cy="146" r="18" fill="#a66f3c" stroke="${C}" stroke-opacity=".35" stroke-width="2"/>
    <g class="sk-twist"><g stroke="#efe2c4" stroke-width="6" stroke-linecap="round">
      <path d="M1028 340 L1052 354"/><path d="M1028 356 L1052 370"/><path d="M1028 372 L1052 386"/><path d="M1028 388 L1052 402"/>
    </g></g>
    <g class="sk-ropes" stroke="#efe2c4" stroke-width="6" fill="none" stroke-linecap="round">
      <path class="r1" d="M1030 360 C940 370 860 400 760 430"/>
      <path class="r2" d="M1050 384 C1140 394 1220 420 1340 450"/>
    </g>
    <g class="sk-later" transform="translate(1210 700)">
      <path d="M-34 -70 L-28 70 H28 L34 -70 Z" fill="#f4f0e6" opacity=".85" stroke="${C}" stroke-width="3"/>
      <rect x="-30" y="-20" width="58" height="88" fill="#eee7d6"/>
    </g>`,
  ),

  ghee: svg(
    'ghee',
    `
    ${chulha}
    <path d="M796 560 Q1050 780 1304 560 Z" fill="#2a2522" stroke="${C}" stroke-opacity=".3" stroke-width="3"/>
    <ellipse cx="1050" cy="560" rx="254" ry="32" fill="#3a332e" stroke="${C}" stroke-opacity=".35" stroke-width="3"/>
    <circle cx="784" cy="566" r="22" fill="none" stroke="#3a332e" stroke-width="10"/><circle cx="1316" cy="566" r="22" fill="none" stroke="#3a332e" stroke-width="10"/>
    <ellipse class="sk-ghee" cx="1050" cy="564" rx="228" ry="24"/>
    <ellipse class="sk-lump" cx="1050" cy="552" rx="96" ry="30" fill="#fbf3d0" stroke="#eadcae" stroke-width="2"/>
    <g class="sk-bubbles" fill="none" stroke="#fff4c8" stroke-width="3">
      <circle cx="940" cy="562" r="7"/><circle class="b2" cx="1120" cy="566" r="5"/><circle class="b3" cx="1010" cy="568" r="6"/><circle cx="1180" cy="560" r="4"/>
    </g>
    <path class="sk-shimmer" d="M900 500 q20 -16 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="${C}" stroke-opacity=".35" stroke-width="3" fill="none"/>
    <path d="M1160 556 L1290 420" stroke="#d9a441" stroke-width="10" stroke-linecap="round"/>
    <g class="sk-later">
      <rect x="1330" y="770" width="260" height="22" rx="4" fill="#8a5a34"/>
      <rect x="1350" y="640" width="96" height="130" rx="20" fill="#f2b33d" fill-opacity=".85" stroke="${C}" stroke-width="3"/>
      <rect x="1356" y="620" width="84" height="26" rx="6" fill="#2f6b3a"/>
      <rect x="1350" y="684" width="96" height="30" fill="#f4ede0" opacity=".9"/>
      <path d="M1480 770 V680 Q1480 650 1520 646 Q1560 650 1560 680 V770 Z" fill="#cfd3d8" stroke="${C}" stroke-width="3"/>
      <path d="M1486 650 Q1520 610 1554 650" fill="#b9bec5"/>
      <path d="M1486 690 Q1520 560 1554 690" fill="none" stroke="#9aa0a8" stroke-width="5"/>
    </g>`,
  ),
};
