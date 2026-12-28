import assert from 'node:assert/strict';
import test from 'node:test';
import { easeLabelOffset, orbitDamping, scenePixelRatio, shouldRefreshShadows } from '../src/components/observatory/renderBudget.ts';

test('a compact world stays sharp without supersampling beyond 2x', () => {
  assert.equal(scenePixelRatio(390, 573, 3), 2);
  assert.equal(scenePixelRatio(390, 573, 1.25), 1.25);
});

test('large Retina canvases limit pixel work while retaining at least CSS resolution', () => {
  const ratio = scenePixelRatio(1280, 518, 2);
  assert.ok(ratio > 1 && ratio < 2);
  assert.ok(Math.floor(1280 * ratio) * Math.floor(518 * ratio) <= 1_600_000);
  assert.equal(scenePixelRatio(2560, 738, 2), 1);
  assert.equal(scenePixelRatio(1280, 518, 1), 1);
});

test('shadows update at half the idle and interactive render rates', () => {
  assert.equal(shouldRefreshShadows(16.7, true, false), false);
  assert.equal(shouldRefreshShadows(33.3, true, false), true);
  assert.equal(shouldRefreshShadows(33.3, false, false), false);
  assert.equal(shouldRefreshShadows(66.6, false, false), true);
});

test('a forced or paused draw always gets fresh shadows', () => {
  assert.equal(shouldRefreshShadows(0, false, true), true);
  assert.equal(shouldRefreshShadows(0, true, true), true);
});

test('orbit damping consumes the same turn over 100ms across display rates', () => {
  for (const dragging of [false, true]) {
    const remaining = [30, 60, 90, 120].map(rate => (1 - orbitDamping(1 / rate, dragging)) ** (rate / 10));
    assert.ok(Math.max(...remaining) - Math.min(...remaining) < 1e-9);
  }
  assert.ok(orbitDamping(.016, true) > orbitDamping(.016, false));
});

test('label collision offsets settle without snapping or overshooting', () => {
  let value = -95;
  for (let i = 0; i < 60; i++) {
    const next = easeLabelOffset(value, 99, 1 / 60);
    assert.ok(next >= value && next <= 99 && next - value <= 28);
    value = next;
  }
  assert.equal(value, 99);
  assert.equal(easeLabelOffset(value, -95, .08), 71);
});

test('slow renderers reuse the fixed-light map for one draw unless explicitly invalidated', () => {
  assert.equal(shouldRefreshShadows(75, true, false, true), false);
  assert.equal(shouldRefreshShadows(150, true, false, false), true);
  assert.equal(shouldRefreshShadows(75, false, true, true), true);
});
