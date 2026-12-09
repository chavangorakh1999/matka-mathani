// Compiles design-system/tokens.json into web/styles/tokens.css.
// Run: node scripts/build-tokens.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(resolve(root, 'design-system/tokens.json'), 'utf8'));

const themes = tokens.color.themes.map((t) => t.id);
const [first] = themes;

const colorValue = (v) => {
  const m = /^\{(.+)\}$/.exec(v);
  return m ? `var(--${m[1]})` : v;
};
const valueFor = (token, theme) => {
  if (typeof token.value === 'string') return theme === first ? token.value : undefined;
  return token.value[theme];
};

const lines = [`/* ${tokens.name} — generated from tokens.json */`];

for (const theme of themes) {
  const selector = theme === first ? `:root, [data-theme="${theme}"]` : `[data-theme="${theme}"]`;
  lines.push(`${selector} {`);
  for (const t of tokens.color.tokens) {
    const v = valueFor(t, theme) ?? (theme === first ? undefined : valueFor(t, first));
    if (v) lines.push(`  --${t.name}: ${colorValue(v)};`);
  }
  for (const t of tokens.shadow?.tokens ?? []) {
    const v = valueFor(t, theme) ?? valueFor(t, first);
    if (v) lines.push(`  --${t.name}: ${v};`);
  }
  lines.push('}');
}

lines.push(':root {');
for (const family of ['spacing', 'radius']) {
  for (const t of tokens[family].tokens) lines.push(`  --${t.name}: ${t.value};`);
}
for (const [key, stack] of Object.entries(tokens.type.families)) lines.push(`  --font-${key}: ${stack};`);
lines.push('}');

const px = (v) => (typeof v === 'number' ? `${v}px` : v);
for (const group of tokens.type.groups) {
  for (const s of group.styles) {
    const decl = [
      `font-family: var(--font-${s.family ?? group.family})`,
      `font-size: ${px(s.fontSize)}`,
      s.lineHeight && `line-height: ${px(s.lineHeight)}`,
      s.fontWeight && `font-weight: ${s.fontWeight}`,
      s.letterSpacing && `letter-spacing: ${s.letterSpacing}`,
      s.fontStyle && `font-style: ${s.fontStyle}`,
    ].filter(Boolean);
    lines.push(`.${s.name} { ${decl.join('; ')}; }`);
  }
}

const out = resolve(root, 'web/styles/tokens.css');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n') + '\n');
console.log(`Wrote ${out}`);
