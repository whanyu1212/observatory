import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { flightProgress, planFlight } from '../src/components/observatory/flightPath.ts';
import { islandPositions } from '../src/components/observatory/islandPositions.ts';

const planet = new Vector3(-4, 0, -33);
const clearance = 4.4;
const start = new Vector3(...islandPositions.krill);
const end = new Vector3(...islandPositions['shipping-ml']);

test('progress has gentle acceleration, a steady cruise and a symmetric landing', () => {
  assert.equal(flightProgress(0), 0);
  assert.equal(flightProgress(1), 1);
  assert.ok(flightProgress(.01) < .0001);
  for (let i = 1; i <= 100; i++) {
    const t = i / 100;
    assert.ok(flightProgress(t) > flightProgress(t - .01));
    assert.ok(Math.abs(flightProgress(t) + flightProgress(1 - t) - 1) < 1e-12);
  }
  const step = (t: number) => flightProgress(t + .1) - flightProgress(t);
  assert.ok(Math.abs(step(.25) - step(.6)) < 1e-12);
});

test('longer trips take more time and sample the same path across refresh rates', () => {
  const short = planFlight(start, start.clone().lerp(end, .25), planet, clearance);
  const reference = planFlight(start, end, planet, clearance);
  assert.ok(short.duration < reference.duration && reference.duration < 4);
  const halfway = new Vector3();
  reference.update(halfway, reference.duration / 2, true);
  assert.ok(halfway.y > Math.max(start.y, end.y));
  for (const frames of [30, 60, 90, 144]) {
    const route = planFlight(start, end, planet, clearance);
    const ship = start.clone();
    for (let i = 0; i < frames; i++) route.update(ship, route.duration / (2 * frames), true);
    assert.ok(ship.distanceTo(halfway) < 1e-9);
    assert.ok(Math.abs(route.boost - 1) < 1e-9);
    route.update(ship, route.duration, true);
    assert.deepEqual(ship, end);
    assert.equal(route.boost, 0);
  }
});

test('changing course keeps the current engine boost and pausing motion finishes immediately', () => {
  const ship = start.clone();
  const first = planFlight(ship, end, planet, clearance);
  first.update(ship, first.duration * .4, true);
  const next = planFlight(ship, start, planet, clearance, first.boost);
  const atTurn = ship.clone();
  next.update(ship, 0, true);
  assert.deepEqual(ship, atTurn);
  assert.equal(next.boost, first.boost);
  next.update(ship, 0, false);
  assert.equal(next.progress, 1);
  assert.equal(next.boost, 0);
  assert.deepEqual(ship, start);
});

test('all routes from the home viewing angle clear the planet and landmark cores', () => {
  const forward = new Vector3(-15, 0, -21).normalize();
  const right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0));
  const worlds = Object.entries(islandPositions).map(([id, xyz]) => {
    const point = new Vector3(...xyz);
    const berth = point.clone().addScaledVector(right, id === 'alpha-workbench' ? -3.87 : -3.45).addScaledVector(forward, .3);
    return { id, point, berth };
  });
  const ship = new Vector3();
  for (const from of worlds) for (const to of worlds) {
    if (from === to) continue;
    const route = planFlight(from.berth, to.berth, planet, clearance);
    const label = from.id + ' to ' + to.id;
    for (let frame = 0; frame < 240; frame++) {
      route.update(ship, route.duration / 240, true);
      assert.ok(Math.hypot(ship.x - planet.x, ship.z - planet.z) >= clearance, label);
      for (const { point } of worlds) {
        if (Math.hypot(ship.x - point.x, ship.z - point.z) < 1.5) {
          assert.ok(ship.y - point.y >= 2.3, label);
        }
      }
    }
    assert.deepEqual(ship, to.berth);
  }
});
