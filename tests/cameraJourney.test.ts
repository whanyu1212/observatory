import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { createCameraJourney } from '../src/components/observatory/cameraJourney.ts';

const setup = () => {
  const position = new Vector3(17, 23, 21);
  const target = new Vector3(0, 0.8, 0);
  return { position, target, initial: position.clone(), initialTarget: target.clone(), journey: createCameraJourney(position, target) };
};
const finish = (journey: ReturnType<typeof createCameraJourney>) => { for (let i = 0; i < 60; i++) journey.update(1 / 60, true); };

test('closing a project restores the exact original orbit after visiting multiple projects', () => {
  const { position, target, initial, initialTarget, journey } = setup();
  journey.focus(new Vector3(-8, 2.1, 4), 20);
  finish(journey);
  assert.ok(Math.abs(position.distanceTo(target) - 20) < 1e-9);
  journey.focus(new Vector3(7, 2.1, -5), 15);
  finish(journey);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, initial);
  assert.deepEqual(target, initialTarget);
});

test('disabling motion completes focus and restoration immediately', () => {
  const { position, target, initial, initialTarget, journey } = setup();
  const destination = new Vector3(8, 2, -4);
  journey.focus(destination, 15);
  journey.update(0, false);
  assert.deepEqual(target, destination);
  assert.ok(Math.abs(position.distanceTo(target) - 15) < 1e-9);
  journey.restore();
  journey.update(0, false);
  assert.deepEqual(position, initial);
  assert.deepEqual(target, initialTarget);
});

test('manual input interrupts focus without losing the return viewpoint', () => {
  const { position, target, initial, initialTarget, journey } = setup();
  journey.focus(new Vector3(8, 2, -4), 15);
  journey.update(.2, true);
  journey.interrupt();
  position.set(-20, 15, 10);
  finish(journey);
  assert.deepEqual(position, new Vector3(-20, 15, 10));
  journey.restore();
  finish(journey);
  assert.deepEqual(position, initial);
  assert.deepEqual(target, initialTarget);
});

test('a new visit during restoration still returns to the original view', () => {
  const { position, initial, journey } = setup();
  journey.focus(new Vector3(8, 2, -4), 15);
  finish(journey);
  journey.restore();
  journey.update(.3, true);
  journey.focus(new Vector3(-7, 2, 5), 18);
  finish(journey);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, initial);
});

test('camera interpolation maintains safe orbit radius across manual rotation', () => {
  const { position, target, journey } = setup();
  journey.focus(new Vector3(8, 2, -4), 15);
  finish(journey);
  position.copy(target).add(new Vector3(-1, 1, -1).normalize().multiplyScalar(15));
  journey.restore();
  for (let i = 0; i < 60; i++) {
    journey.update(1 / 60, true);
    assert.ok(position.distanceTo(target) >= 15 - 1e-9);
  }
});

test('reset discards the old saved viewpoint', () => {
  const { position, journey } = setup();
  journey.focus(new Vector3(8, 2, -4), 15);
  finish(journey);
  journey.discard();
  position.set(10, 20, 30);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, new Vector3(10, 20, 30));
});

test('a flight follows distance travelled, widens halfway and settles at the original radius', () => {
  const { position, target, journey, initial, initialTarget } = setup();
  const destination = new Vector3(20, 2, -3);
  const radius = initial.distanceTo(initialTarget);
  journey.depart(destination, 20);
  journey.update(.02, true, 0);
  assert.ok(position.distanceTo(initial) < 1e-9);
  journey.update(.02, true, .5);
  assert.ok(target.distanceTo(initialTarget.lerp(destination, .5)) < 1e-9);
  assert.ok(position.distanceTo(target) > radius);
  journey.update(.02, true, 1);
  assert.ok(target.distanceTo(destination) < 1e-9);
  assert.ok(Math.abs(position.distanceTo(target) - radius) < 1e-9);
  assert.equal(journey.active, false);
});

test('retargeting mid-flight keeps the current framing and the first return pose', () => {
  const { position, target, journey, initial, initialTarget } = setup();
  journey.depart(new Vector3(6, 1, 3), 8);
  journey.update(.02, true, .5);
  const atTurn = position.clone();
  const next = new Vector3(-7, 1, 8);
  journey.depart(next, 14);
  journey.update(.02, true, 0);
  assert.ok(position.distanceTo(atTurn) < 1e-9);
  journey.update(0, false, .3);
  assert.equal(journey.active, false);
  assert.ok(target.distanceTo(next) < 1e-9);
  journey.focus(next, 16);
  finish(journey);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, initial);
  assert.deepEqual(target, initialTarget);
});

test('taking the controls during a flight stops automated movement', () => {
  const { position, journey } = setup();
  journey.depart(new Vector3(-8, 2, -2), 10);
  journey.update(.02, true, .4);
  journey.interrupt();
  const stopped = position.clone();
  finish(journey);
  assert.deepEqual(position, stopped);
  assert.equal(journey.flying, false);
});

test('the constellation reveal becomes the return view for the next island', () => {
  const { journey, position, target } = setup();
  journey.focus(new Vector3(2, 2, 4), 15);
  finish(journey);
  const overview = { position: new Vector3(20, 22, 28), target: new Vector3(0, 1, 0) };
  journey.restore(overview);
  finish(journey);
  journey.focus(new Vector3(3, 3, 6), 15);
  finish(journey);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, overview.position);
  assert.deepEqual(target, overview.target);
});

test('a flight from a portrait overview starts without snapping to the old desktop limit', () => {
  const { position, target, journey } = setup();
  position.copy(target).add(new Vector3(0, 0, 83));
  const start = position.clone();
  journey.depart(new Vector3(-9, 0, 12), 14);
  journey.update(.016, true, 0);
  assert.ok(position.distanceTo(start) < 1e-9);
});

test('the flight itself reaches the reveal pose with no second zoom when the card opens', () => {
  const { position, target, journey, initial } = setup();
  const destination = new Vector3(-7, -.3, -41.1);
  const reveal = new Vector3(-.3, .5, -.8).normalize();
  journey.depart(destination, 45, 23, reveal);
  journey.update(.016, true, .5, new Vector3(4, 6, 0));
  assert.ok(target.y > destination.y);
  journey.update(.016, true, 1);
  assert.ok(position.distanceTo(destination.clone().addScaledVector(reveal, 23)) < 1e-9);
  journey.focus(destination, 23, reveal);
  assert.equal(journey.active, false);
  journey.restore();
  finish(journey);
  assert.deepEqual(position, initial);
});
