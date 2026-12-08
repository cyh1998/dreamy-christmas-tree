import test from 'node:test';
import assert from 'node:assert/strict';
import { createTreeData, createSceneData, treeRadius, starPoint } from '../src/tree-shape.js';
import { Timeline, formationProgress } from '../src/timeline.js';
import { CONFIG } from '../src/config.js';

// Catches malformed geometry, escaping particles, and accidental solid-cone density.
test('tree particles form a layered, finite cone with surface and interior depth', () => {
  const data = createTreeData({ count: 6000, height: 7.5, radius: 2.4, seed: 42 });
  assert.equal(data.positions.length, 18000);
  assert.equal(data.origins.length, 18000);
  let interior = 0;
  let surface = 0;
  for (let i = 0; i < 6000; i++) {
    const [x, y, z] = data.positions.subarray(i * 3, i * 3 + 3);
    assert.ok([x, y, z].every(Number.isFinite));
    assert.ok(y >= 0 && y <= 7.5);
    const r = Math.hypot(x, z);
    assert.ok(r <= 2.4 * (1 - y / 7.5) + 0.001);
    const ratio = r / Math.max(treeRadius(y / 7.5, 2.4), 0.001);
    if (ratio < 0.6) interior++;
    if (ratio > 0.85) surface++;
  }
  assert.ok(interior > 200, 'the tree needs interior depth');
  assert.ok(surface > 2000, 'the tree needs a legible silhouette');
  assert.deepEqual(data.positions, createTreeData({ count: 6000, height: 7.5, radius: 2.4, seed: 42 }).positions);
});

test('the five-point star alternates full-radius tips and inset corners', () => {
  const points = Array.from({ length: 10 }, (_, i) => starPoint(i / 10, 0.5));
  assert.ok(Math.abs(points[0][0]) < 1e-7);
  assert.equal(points[0][1], 0.5);
  points.forEach(([x, y], i) => assert.ok(Math.abs(Math.hypot(x, y) - (i % 2 ? 0.22 : 0.5)) < 1e-6));
});

// A missing cluster write or incomplete BufferAttribute would cause WebGL artifacts.
test('every tree, decoration, and environment point has complete finite GPU attributes', () => {
  const data = createSceneData(CONFIG);
  const count = data.positions.length / 3;
  for (const [name, components] of [['positions', 3], ['origins', 3], ['seeds', 4], ['colors', 3], ['sizes', 1], ['kinds', 1]]) {
    assert.equal(data[name].length, count * components, `${name} must cover every point`);
    assert.ok(data[name].every(Number.isFinite), `${name} must be finite`);
  }
  assert.ok(data.sizes.every(n => n > 0));
  assert.ok(data.colors.every(n => n >= 0 && n <= 1));
  assert.ok(data.kinds.every(n => Number.isInteger(n) && n >= 0 && n <= 7));
});

test('aggregation starts scattered and eases monotonically into a stable shape for every seed', () => {
  for (const seed of [0, 0.3, 0.7, 1]) {
    assert.equal(formationProgress(0, seed), 0);
    assert.equal(formationProgress(15, seed), 1);
    let previous = 0;
    for (let t = 0; t <= 16; t += 0.1) {
      const value = formationProgress(t, seed);
      assert.ok(value >= previous && value <= 1);
      previous = value;
    }
  }
  assert.ok(formationProgress(5, 0) > formationProgress(5, 1), 'arrivals must be staggered');
});

test('timeline pauses without jumping, resumes by delta time, and replays from darkness', () => {
  const timeline = new Timeline();
  timeline.update(0.5);
  timeline.update(0.5);
  assert.equal(timeline.elapsed, 1);
  timeline.paused = true;
  timeline.update(20);
  assert.equal(timeline.elapsed, 1);
  timeline.paused = false;
  timeline.update(0.2);
  assert.equal(timeline.elapsed, 1.2);
  timeline.replay();
  assert.equal(timeline.elapsed, 0);
  assert.equal(timeline.paused, false);
});
