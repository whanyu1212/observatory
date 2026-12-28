import * as THREE from 'three';

function noise(seed: number, x: number, y: number, z: number) {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 59.31) * 43758.5453;
  return value - Math.floor(value);
}

/** Shared low-cost asteroid shape for the belt and island fragments. */
export function createAsteroidGeometry(seed: number, detail = 1): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(positions.count * 3);
  const normals = new Float32Array(positions.count * 3);
  const keys: string[] = [];
  const normalByKey = new Map<string, THREE.Vector3>();
  const phase = seed * 1.37;

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const key = `${Math.round(x * 100000)},${Math.round(y * 100000)},${Math.round(z * 100000)}`;
    keys.push(key);
    const ridges = Math.sin(x * 4.7 + phase) * Math.sin(z * 3.6 - phase * 0.6)
      + Math.sin(y * 5.3 - phase * 0.75) * 0.55;
    const chip = noise(seed, Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000)) - 0.5;
    const radius = 0.93 + ridges * 0.11 + chip * 0.23;
    positions.setXYZ(index, x * radius, y * radius * 0.84, z * radius * 1.08);
    const shade = THREE.MathUtils.clamp(0.82 + ridges * 0.075 + chip * 0.13, 0.65, 0.98);
    colors[index * 3] = shade;
    colors[index * 3 + 1] = shade * 0.99;
    colors[index * 3 + 2] = shade * 0.98;
  }

  // IcosahedronGeometry repeats vertices per face and around its UV seam.
  // Accumulate face normals by original position so every copy shades alike.
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 3) {
    a.fromBufferAttribute(positions, index);
    b.fromBufferAttribute(positions, index + 1);
    c.fromBufferAttribute(positions, index + 2);
    const faceNormal = ab.subVectors(b, a).cross(ac.subVectors(c, a));
    for (let corner = 0; corner < 3; corner += 1) {
      const key = keys[index + corner];
      const normal = normalByKey.get(key) ?? new THREE.Vector3();
      normal.add(faceNormal);
      normalByKey.set(key, normal);
    }
  }
  for (let index = 0; index < positions.count; index += 1) {
    const normal = normalByKey.get(keys[index])!.normalize();
    normals[index * 3] = normal.x;
    normals[index * 3 + 1] = normal.y;
    normals[index * 3 + 2] = normal.z;
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}
