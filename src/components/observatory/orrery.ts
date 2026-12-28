import * as THREE from 'three';

// Below the home rock, so even the innermost path passes behind the ship.
// Small moons move faster on the inner tracks. The islands stay easy to aim at.
const tracks = [
  { radius: 5.6, size: .26, phase: -.4, color: 0xffc783 },
  { radius: 13.2, size: .42, phase: 2.9, color: 0x89e6ee },
  { radius: 22.3, size: .5, phase: .23, color: 0xb3a4ff },
];

export function createOrrery() {
  const object = new THREE.Group();
  object.name = 'orrery';
  object.position.set(0, -1.9, .4);

  // The arcs, subdivisions and longer hour marks share one line buffer.
  const positions: number[] = [];
  const colors: number[] = [];
  for (const { radius, color } of tracks) {
    const tint = new THREE.Color(color).lerp(new THREE.Color(0xe6f3ff), .58);
    const vertex = (angle: number, r: number, intensity: number) => {
      positions.push(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      colors.push(tint.r * intensity, tint.g * intensity, tint.b * intensity);
    };
    for (let i = 0; i < 240; i++) {
      const angle = i * Math.PI / 120;
      const light = .22 + .5 * Math.pow(Math.cos(angle - radius), 4);
      vertex(angle, radius, light);
      vertex(angle + Math.PI / 120, radius, light);
      if (i % 5 === 0) {
        const major = i % 20 === 0;
        vertex(angle, radius - .04, major ? 1 : .45);
        vertex(angle, radius + (major ? .26 : .1), major ? 1 : .45);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const dial = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .42, depthWrite: false, toneMapped: false,
  }));
  object.add(dial);

  // Banded surfaces share one sphere. Light comes from the existing sun.
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const points = sphere.getAttribute('position');
  const bands = [];
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const value = .76 + .17 * Math.sin(y * 18) + .07 * Math.cos(y * 9);
    bands.push(value, value, value);
  }
  sphere.setAttribute('color', new THREE.Float32BufferAttribute(bands, 3));
  const moons = new THREE.InstancedMesh(sphere, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .76, metalness: .1,
  }), tracks.length);
  moons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  moons.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.max(...tracks.map(track => track.radius + track.size)));
  tracks.forEach(({ color }, i) => moons.setColorAt(i, new THREE.Color(color)));
  object.add(moons);

  const transform = new THREE.Object3D();
  let time = 0;
  function placeMoons() {
    tracks.forEach(({ radius, size, phase }, i) => {
      const angle = phase + time * 1.7 / Math.pow(radius, 1.5);
      transform.position.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      transform.rotation.set(0, angle, .25 + i * .22);
      transform.scale.setScalar(size);
      transform.updateMatrix();
      moons.setMatrixAt(i, transform.matrix);
    });
    moons.instanceMatrix.needsUpdate = true;
  }
  placeMoons();

  return {
    object,
    update(dt: number, animate: boolean) {
      if (!animate || !object.visible) return;
      time += dt;
      placeMoons();
    },
  };
}
