// Unit tests for the story's scroll maths (lib/story-timeline.ts). Run with `npm test`
// (Node's built-in runner; Node 22.18+ runs TypeScript directly).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXIT, mixHex, smooth, storyLength, storyState } from '../lib/story-timeline.ts';

// The page's real chapter lengths and seams (app/page.tsx).
const lengths = [3.2, 3.8, 4.4, 2.6, 2.8, 4.6];
const seams = [undefined, undefined, 1.5, undefined, undefined, 1.5];
const total = lengths.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

test('storyLength is the chapters plus the exit', () => {
  assert.ok(near(storyLength(lengths), total + EXIT));
});

test('smooth clamps outside its range and is 0.5 in the middle', () => {
  assert.equal(smooth(0, 1, -1), 0);
  assert.equal(smooth(0, 1, 2), 1);
  assert.ok(near(smooth(0, 1, 0.5), 0.5));
});

test('at the very start only chapter 1 shows, at its first frame', () => {
  const s = storyState(0, lengths, seams);
  assert.equal(s.chapters[0].visible, 1);
  for (const c of s.chapters.slice(1)) assert.equal(c.visible, 0);
  assert.equal(s.chapters[0].frame, 0);
  assert.equal(s.exit, 0);
});

test('every value stays within 0..1 and something is always on screen', () => {
  for (let u = 0; u <= storyLength(lengths); u += 0.05) {
    const s = storyState(u, lengths, seams);
    for (const c of s.chapters) {
      for (const [k, v] of Object.entries(c)) assert.ok(v >= -1e-9 && v <= 1 + 1e-9, `${k}=${v} at u=${u.toFixed(2)}`);
    }
    if (u < total) assert.ok(Math.max(...s.chapters.map((c) => c.visible)) > 0.4, `nothing visible at u=${u.toFixed(2)}`);
  }
});

test('frames only move forward as you scroll down', () => {
  const prev = lengths.map(() => 0);
  for (let u = 0; u <= total; u += 0.02) {
    const s = storyState(u, lengths, seams);
    s.chapters.forEach((c, i) => {
      assert.ok(c.frame >= prev[i] - 1e-9, `chapter ${i + 1} frame went back at u=${u.toFixed(2)}`);
      prev[i] = c.frame;
    });
  }
});

test('in the middle of each chapter it is the only one visible', () => {
  let start = 0;
  lengths.forEach((L, i) => {
    const s = storyState(start + L / 2, lengths, seams);
    s.chapters.forEach((c, j) => assert.equal(c.visible > 0.99 ? 1 : 0, j === i ? 1 : 0, `chapter ${j + 1} at the middle of ${i + 1}`));
    start += L;
  });
});

test('the exit runs from 0 to 1 after the last chapter', () => {
  assert.equal(storyState(total - 0.01, lengths, seams).exit, 0);
  assert.equal(storyState(total + EXIT + 0.01, lengths, seams).exit, 1);
});

test('mixHex blends colours', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0).toLowerCase(), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 1).toLowerCase(), '#ffffff');
});
