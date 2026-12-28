import * as THREE from 'three';

function noise(seed: number, x: number, y: number, z: number) {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 59.31) * 43758.5453;
  return value - Math.floor(value);
}

/** A level landing surface, a brass rim, then a broken geode tapering to a
 * crystal. Each belt shares its boundary with the next. Splitting the faces
 * gives crisp facets and lets the mineral seam change colour in one draw. */
export function createIslandRockGeometry(rx: number, rz: number, seed: number, tint: string) {
  const sides = 20;
  const mineral = new THREE.Color(tint);
  const slate = new THREE.Color(0x374872).lerp(mineral, .07);
  const brass = new THREE.Color(0xffc579);
  const positions: number[] = [];
  const colors: number[] = [];
  const ring = (radius: number, height: number, roughness = 0, twist = 0) =>
    Array.from({ length: sides }, (_, i) => {
      const a = i * Math.PI * 2 / sides + twist;
      const r = radius * (1 + roughness * (.09 * Math.sin(a * 3 + seed) + .18 * (noise(seed, i, 0, 0) - .5)));
      const y = height + roughness * (noise(seed, i, 1, 0) - .5) * .42;
      return new THREE.Vector3(rx * Math.cos(a) * r, y, rz * Math.sin(a) * r);
    });
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color, value: number) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < 3; i++) colors.push(color.r * value, color.g * value, color.b * value);
  };
  let upper = ring(0, .7);
  const belt = (lower: THREE.Vector3[], color: THREE.Color, value: number, variation = 0) => {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const strength = value * (1 + variation * (noise(seed, i, value, 1) - .5));
      if (!upper[i].equals(upper[j]))
        face(upper[i], upper[j], lower[i], color, strength);
      if (!lower[i].equals(lower[j]))
        face(lower[i], upper[j], lower[j], color, strength * (1 + variation * (noise(seed, i, value, 2) - .5)));
    }
    upper = lower;
  };
  belt(ring(.66, .7), slate, .58);
  belt(ring(.68, .7), mineral, 1.2);
  belt(ring(.86, .69), slate, 1.2, .3);
  belt(ring(.9, .64), brass, 1.65);
  belt(ring(.916, .52), slate, .45);
  belt(ring(1, .28, .78), slate, 1.5, 1);
  belt(ring(.97, .13, 1), mineral, 5.4, 1.1);
  belt(ring(.84, -.4, 1.5, .13), slate, 1.1, 1.6);
  belt(ring(.49, -.84, 1.9, -.06), slate, 1.8, 1.65);
  belt(ring(.29, -1.14, .6), mineral, 2.2, 1.7);
  belt(ring(0, -1.63), mineral, 6, 1.6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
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
