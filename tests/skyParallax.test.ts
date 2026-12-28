import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { skyTransform } from '../src/components/observatory/skyParallax.ts';

const home = new Vector3(.5, .8, .5);
const direction = new Vector3(15, 14, 21).normalize();
const azimuth = Math.atan2(direction.x, direction.z);
const polar = Math.acos(direction.y);

function offset(turn = 0, target = home, pitch = polar, distance = 33) {
  const transform = skyTransform(azimuth + turn, pitch, distance, target, direction, 33, home);
  const [, x, y] = transform.match(/^translate3d\(([-.\d]+)%, ([-.\d]+)%, 0\)$/)!;
  return [Number(x), Number(y)];
}

test('every full orbit restores the same composition without accumulated drift', () => {
  for (const turns of [-101, -1, 0, 1, 101]) {
    const [x, y] = offset(turns * Math.PI * 2);
    assert.ok(x === 0 && y === 0);
  }
  assert.ok(offset(Math.PI / 7)[0] > 0 && offset(-Math.PI / 7)[0] < 0);
});

test('camera movement across the wrap stays continuous modulo the 60% sky tile', () => {
  const target = new Vector3(-7, -.3, -41.1);
  let previous = offset(0, target)[0];
  for (let i = 1; i <= 720; i++) {
    const [x] = offset(i * Math.PI / 360, target);
    const step = (x - previous + 60) % 60;
    assert.ok(step > 0 && step < .16);
    assert.ok(Math.abs(x) <= 30);
    previous = x;
  }
});

test('lateral flights shift the sky opposite travel and tilt stays inside vertical overscan', () => {
  const right = new Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
  const [x, y] = offset(0, home.clone().addScaledVector(right, 15));
  assert.ok(x < -2 && Math.abs(y) < .0001);
  assert.ok(offset(0, home, .48)[1] < 0 && offset(0, home, 1.18)[1] > 0);
  for (const pitch of [.48, 1.18]) for (const distance of [15, 64]) {
    for (const z of [-46, 19]) {
      const [, shift] = offset(0, new Vector3(18, 4, z), pitch, distance);
      assert.ok(Math.abs(shift) < 10);
    }
  }
});
