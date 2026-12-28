import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute, Color, Mesh, Object3D, Quaternion } from 'three';
import { createFlightFeel } from '../src/components/observatory/flightFeel.ts';

test('wake samples wrap in order, fade out and stop uploading at rest', () => {
  const ship = new Object3D();
  const flight = createFlightFeel(ship, new Color());
  const wake = flight.object.getObjectByName('explorer-wake') as Mesh;
  const heading = new Quaternion();
  const step = () => flight.update(1 / 60, true, 0, heading, ship.position);
  for (let frame = 0; frame < 300; frame++) {
    ship.position.x += .12;
    step();
  }
  assert.ok(wake.visible);
  const positions = wake.geometry.getAttribute('position');
  assert.ok(positions instanceof BufferAttribute);
  assert.equal(wake.geometry.drawRange.count, (positions.count / 2 - 1) * 6);
  for (let i = 2; i < positions.count; i += 2) {
    assert.ok(positions.getX(i) < positions.getX(i - 2));
  }
  for (let frame = 0; frame < 180; frame++) step();
  assert.equal(wake.visible, false);
  const version = positions.version;
  step();
  assert.equal(positions.version, version);
});
