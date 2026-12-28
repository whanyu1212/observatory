import { Group, InstancedMesh, Mesh, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Bake rigid siblings in parent space, so an animated parent can still move
 * all of them together. Named parts are handles for reactions and glow sources. */
export function batchStaticParts(parent: Group) {
  const batches = new Map<string, Mesh<BufferGeometry, Material>[]>();
  for (const part of parent.children) {
    if (part instanceof Group) batchStaticParts(part);
    if (!(part instanceof Mesh) || part instanceof InstancedMesh || part.name || part.children.length ||
        !part.visible || Array.isArray(part.material) || part.material.transparent ||
        Object.keys(part.userData).some(key => key !== 'decorative')) continue;

    part.updateMatrix();
    if (part.matrix.determinant() <= 0) continue;
    part.matrixAutoUpdate = false;
    const key = [part.material.id, part.castShadow, part.receiveShadow, !!part.userData.decorative,
      !!part.geometry.index, Object.keys(part.geometry.attributes).sort().join(',')].join('/');
    const batch = batches.get(key);
    if (batch) batch.push(part);
    else batches.set(key, [part]);
  }

  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const combined = mergeGeometries(parts.map(part => part.geometry.clone().applyMatrix4(part.matrix)));
    const [first, ...rest] = parts;
    first.geometry = combined;
    first.position.set(0, 0, 0);
    first.quaternion.identity();
    first.scale.setScalar(1);
    first.updateMatrix();
    parent.remove(...rest);
  }
}
