import assert from 'node:assert/strict';
import test from 'node:test';
import { createOrbitInput } from '../src/components/observatory/orbitInput.ts';
import { islandPositions } from '../src/components/observatory/islandPositions.ts';

const angle = Math.PI / 7;

test('button turns ease in and out, landing at the exact angle at different refresh rates', () => {
  for (const fps of [15, 30, 60, 90, 144]) {
    const input = createOrbitInput();
    input.turn(-angle);
    const steps: number[] = [];
    while (input.active && steps.length < fps) steps.push(input.sample(1 / fps, 0, true).yaw);
    assert.ok(Math.abs(steps.reduce((a, b) => a + b) - angle) < 1e-10);
    assert.ok(steps[0] < steps[1] && steps.at(-1)! < steps.at(-2)!);
    assert.ok(steps.every(step => step > 0 && step < angle / 5));
    assert.equal(input.active, false);
  }
});

test('the drag follows the same path with one or many pointer events between frames', () => {
  function sweep(events: number) {
    const input = createOrbitInput();
    input.start(3, 0, 0);
    const path: number[] = [];
    let yaw = 0, pitch = 0;
    for (let frame = 0; frame < 16; frame++) {
      for (let i = 1; i <= events; i++) {
        const x = frame * 8 + i * 8 / events;
        input.move(3, x, -x / 2);
        input.move(4, 800, 500);
      }
      if (frame === 15) input.end(3);
      const step = input.sample(.016, .005, true);
      yaw += step.yaw;
      pitch += step.pitch;
      path.push(yaw, pitch);
    }
    for (let i = 0; i < 60 && input.active; i++) {
      const step = input.sample(.016, .005, true);
      yaw += step.yaw;
      pitch += step.pitch;
    }
    assert.ok(Math.abs(yaw + .64) < 1e-10 && Math.abs(pitch - .32) < 1e-10);
    assert.equal(input.active, false);
    return path;
  }
  assert.deepEqual(sweep(1), sweep(16));
});

test('reset discards unfinished movement and reduced motion completes turns immediately', () => {
  const input = createOrbitInput();
  input.start(5, 40, 50);
  input.move(5, 20, 20);
  input.turn(angle);
  input.clear();
  input.move(5, 100, 100);
  const rest = input.sample(.016, 1, true);
  assert.ok(rest.yaw === 0 && rest.pitch === 0);
  for (let i = 0; i < 14; i++) input.turn(angle);
  assert.ok(Math.abs(input.sample(.016, 1, false).yaw + Math.PI * 2) < 1e-10);
  assert.equal(input.active, false);
});

test('public world centres have room for both landscapes and the explorer between them', () => {
  const sites = Object.entries(islandPositions).filter(([id]) => id !== 'alpha-workbench');
  for (const [id, [x, , z]] of sites) {
    for (const [other, [u, , v]] of sites) {
      if (id !== other) assert.ok(Math.hypot(x-u, z-v) > 9, id + ' and ' + other);
    }
  }
});
