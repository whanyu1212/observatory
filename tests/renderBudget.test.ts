import assert from 'node:assert/strict';
import test from 'node:test';
import { scenePixelRatio, shouldRefreshShadows } from '../src/components/observatory/renderBudget.ts';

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
