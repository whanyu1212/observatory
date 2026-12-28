import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { batchStaticParts } from '../src/components/observatory/staticParts.ts';

test('rigid siblings retain world bounds and triangle count under a moving parent', () => {
  const group = new Group();
  group.rotation.y = .75;
  const material = new MeshStandardMaterial();
  const geometry = new BoxGeometry();
  const left = new Mesh(geometry, material);
  const right = new Mesh(geometry, material);
  left.position.x = -3;
  right.rotation.z = .3;
  right.scale.set(1, 2, 3);
  group.add(left, right);
  const before = new Box3().setFromObject(group, true);
  batchStaticParts(group);
  const after = new Box3().setFromObject(group, true);
  assert.equal(group.children.length, 1);
  assert.equal(left.geometry.index!.count, 2 * geometry.index!.count);
  assert.ok(after.min.distanceTo(before.min) < 1e-6 && after.max.distanceTo(before.max) < 1e-6);
});

test('reaction handles, glow layers, pick targets and shadow variants stay separate', () => {
  const group = new Group();
  const base = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
  const named = base.clone();
  named.name = 'animated';
  const overlay = base.clone();
  overlay.material = new MeshStandardMaterial({ transparent: true });
  const decoration = base.clone();
  decoration.userData.decorative = true;
  const caster = base.clone();
  caster.castShadow = true;
  group.add(base, named, overlay, overlay.clone(), decoration, caster);
  batchStaticParts(group);
  assert.equal(group.children.length, 6);
  assert.equal(named.matrixAutoUpdate, true);
});
