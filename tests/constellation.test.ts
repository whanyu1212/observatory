import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { readRoute } from '../src/components/observatory/constellation.ts';
import { createConstellationLayer } from '../src/components/observatory/constellationLayer.ts';
import type { ProjectId } from '../src/components/observatory/curiosity.ts';

const anchors = { wisp: new Vector3(0, 1, 0), krill: new Vector3(4, 3, 0), nimble: new Vector3(0, 1, 8) };
const islands: ProjectId[] = ['wisp', 'krill', 'nimble'];

test('loading the logbook keeps first-visit order and excludes duplicates, secrets and invalid entries', () => {
  assert.deepEqual(readRoute(['nimble', 'alpha-workbench', 'wisp', false, 'nimble', 'other'], islands), ['nimble', 'wisp']);
  assert.deepEqual(readRoute(null, islands), []);
  assert.deepEqual(readRoute({ wisp: true }, islands), []);
});

test('a new flight only previews a thread, and interruption removes it without a discovery', () => {
  const layer = createConstellationLayer(anchors);
  const { geometry, material } = layer.object;
  const route: ProjectId[] = ['krill'];
  layer.update([], null, 0, .016, true, 640, 32);
  assert.equal(layer.object.visible, false);
  layer.update(route, 'nimble', .5, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 12);
  assert.equal(material.uniforms.head.value, .5);
  assert.equal(geometry.getAttribute('position').getX(0), anchors.krill.x);
  assert.equal(geometry.getAttribute('position').getZ(1), anchors.nimble.z);
  layer.update(route, null, 1, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 6);
  layer.update(route, 'krill', .4, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 6);
  layer.update(route, 'alpha-workbench', .4, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 6);
});

test('rotating and flying reuse the same buffers, with one quad per star and thread', () => {
  const layer = createConstellationLayer(anchors);
  const { geometry, material } = layer.object;
  const route: ProjectId[] = ['nimble', 'krill'];
  layer.update(route, 'wisp', 0, .016, true, 640, 32);
  const versions = () => Object.values(geometry.attributes).map(a => 'version' in a ? a.version : -1);
  const before = versions();
  for (let i = 1; i <= 100; i++) layer.update(route, 'wisp', i / 100, .016, true, 640, 32 + i / 5);
  assert.deepEqual(versions(), before);
  assert.equal(material.uniforms.head.value, 2);
  assert.equal(layer.complete, false);
  layer.update([...route, 'wisp', 'alpha-workbench'], 'wisp', 1, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 6 * 5);
  assert.equal(layer.complete, true);
  layer.celebrate();
  layer.update(islands, null, 1, .3, true, 640, 32);
  assert.ok(material.uniforms.reveal.value > 0);
  layer.update(islands, null, 1, 0, false, 640, 32);
  assert.equal(material.uniforms.reveal.value, 0);
  assert.equal(layer.complete, false);
});

test('returning with a completed map does not replay the celebration', () => {
  const layer = createConstellationLayer(anchors);
  layer.update(islands, null, 1, .016, true, 640, 32);
  assert.equal(layer.complete, false);
  assert.equal(layer.object.material.uniforms.flare.value, 0);
});

test('a fresh route clears a pending reveal and can complete again in a different order', () => {
  const layer = createConstellationLayer(anchors);
  const { geometry, material } = layer.object;
  layer.update(islands.slice(0, 2), 'nimble', .7, .016, true, 640, 32);
  layer.update(islands, null, 1, .016, true, 640, 32);
  assert.equal(layer.complete, true);
  layer.update(['alpha-workbench'], null, 0, .016, true, 640, 32);
  assert.equal(layer.complete, false);
  assert.equal(layer.object.visible, false);
  assert.equal(geometry.drawRange.count, 0);

  const reverse = [...islands].reverse();
  layer.update(reverse, null, 1, .016, true, 640, 32);
  assert.equal(layer.complete, true);
  assert.equal(geometry.getAttribute('position').getZ(0), anchors.nimble.z);
  layer.celebrate();
  layer.update(reverse, null, 1, .8, true, 640, 32);
  assert.ok(material.uniforms.reveal.value > 0);
  layer.update([], null, 0, .016, true, 640, 32);
  layer.update(['krill'], null, 1, .016, true, 640, 32);
  assert.equal(material.uniforms.reveal.value, 0);
  assert.equal(geometry.drawRange.count, 6);
});

test('reset during a flight removes the preview without replacing the layer buffers', () => {
  const layer = createConstellationLayer(anchors);
  const { geometry } = layer.object;
  const positions = geometry.getAttribute('position');
  layer.update(['wisp'], 'krill', .5, .016, true, 640, 32);
  assert.equal(geometry.drawRange.count, 12);
  layer.update([], null, 0, .016, false, 640, 32);
  assert.equal(layer.object.visible, false);
  assert.equal(geometry.drawRange.count, 0);
  layer.update(['nimble'], null, 1, .016, false, 640, 32);
  assert.equal(geometry.getAttribute('position'), positions);
  assert.equal(positions.getZ(0), anchors.nimble.z);
  assert.equal(geometry.drawRange.count, 6);
});
