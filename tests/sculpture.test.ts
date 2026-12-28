import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Raycaster, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { createIslandRockGeometry } from '../src/components/observatory/rockGeometry.ts';
import { Inlay, gold, mint } from '../src/components/observatory/sculpture.ts';

test('the landing surface stays level, pickable and closed at the mineral seam', () => {
  const geometry = createIslandRockGeometry(2.4, 1.75, 41, '#ffaccc');
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true }));
  const ray = new Raycaster(new Vector3(.3, 8, .2), new Vector3(0, -1, 0));
  const hits = ray.intersectObject(mesh);
  assert.equal(hits.length, 1);
  assert.ok(Math.abs(hits[0].point.y - .7) < 1e-6);
  const { position, normal, color } = geometry.attributes;
  assert.equal(position.count, color.count);
  assert.ok(position.count / 3 <= 420);
  const edges = new Map<string, number>();
  const point = (index: number) => new Vector3().fromBufferAttribute(position, index).toArray().join(',');
  for (let i = 0; i < position.count; i++) {
    assert.ok(new Vector3().fromBufferAttribute(normal, i).length() > .99);
    const key = [point(i), point(i % 3 === 2 ? i - 2 : i + 1)].sort().join('/');
    edges.set(key, (edges.get(key) ?? 0) + 1);
  }
  assert.ok([...edges.values()].every(count => count === 2));
});

test('a moving assembly carries mixed indexed and unindexed details in one pickable mesh', () => {
  const pilot = new Group();
  pilot.position.set(2, 1, 3);
  const trim = new Inlay();
  trim.box([1, 1, 1], mint, [0, 0, 0], undefined, true);
  trim.jewel([.2, .3, .2], gold, [0, 1, 0]);
  const mesh = trim.mount(pilot);
  pilot.updateMatrixWorld();
  assert.equal(pilot.children.length, 1);
  assert.equal(mesh.geometry.groups.length, 0);
  assert.equal(mesh.geometry.index!.count, (12 + 8) * 3);
  const ray = new Raycaster(new Vector3(2.01, 4, 3.03), new Vector3(0, -1, 0));
  assert.ok(ray.intersectObject(pilot)[0].point.y > 2);
});
