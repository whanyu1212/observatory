import * as THREE from 'three';
import { createAsteroidGeometry } from './rockGeometry';
import { createRockMaterial } from './rockSurface';

export const SUN_POSITION = new THREE.Vector3(0, 1, -48);
export const PLANET_POSITION = new THREE.Vector3(-4, 0, -33);
/** How close to the planet's centre (horizontally) the explorer may fly. */
export const PLANET_CLEARANCE = 4.4;

// Distant landmarks add scale and parallax without extra lights or particle loops.
export function createCelestialScenery() {
  const object = new THREE.Group();
  object.name = 'celestial-scenery';

  // Bake the small solar disc and soft corona once; no bloom or animated shader.
  const sunCanvas = document.createElement('canvas');
  sunCanvas.width = sunCanvas.height = 128;
  const context = sunCanvas.getContext('2d')!;
  const corona = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  corona.addColorStop(0, '#fff8e3');
  corona.addColorStop(0.16, '#fff2c8');
  corona.addColorStop(0.25, '#ffdf91');
  corona.addColorStop(0.28, '#ffc76b');
  corona.addColorStop(0.32, 'rgba(242,170,80,0.18)');
  corona.addColorStop(0.55, 'rgba(235,157,67,0.055)');
  corona.addColorStop(1, 'rgba(235,157,67,0)');
  context.fillStyle = corona;
  context.fillRect(0, 0, 128, 128);
  const sunTexture = new THREE.CanvasTexture(sunCanvas);
  sunTexture.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunTexture, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  }));
  sun.name = 'distant-sun';
  sun.position.copy(SUN_POSITION);
  sun.scale.set(9, 9, 1);
  const sunMaterial = sun.material;
  object.add(sun);

  const planetSystem = new THREE.Group();
  planetSystem.position.copy(PLANET_POSITION);
  planetSystem.rotation.z = 0.3;
  const planetGeometry = new THREE.SphereGeometry(3.2, 32, 20);
  // Shade the small disc in the existing planet draw. Latitude is local to
  // the tilted planet, while the terminator always faces the world-space sun.
  const planet = new THREE.Mesh(planetGeometry, new THREE.ShaderMaterial({
    uniforms: { sunDirection: { value: SUN_POSITION.clone().sub(PLANET_POSITION).normalize() } },
    vertexShader: `
      varying vec3 normalView;
      varying vec3 local;
      varying vec3 toEye;
      void main() {
        local = normal;
        normalView = normalMatrix * normal;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        toEye = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      varying vec3 normalView;
      varying vec3 local;
      varying vec3 toEye;
      void main() {
        vec3 n = normalize(local);
        vec3 facing = normalize(normalView);
        vec3 sun = mat3(viewMatrix) * sunDirection;
        float light = dot(facing, sun);
        float edge = 1. - clamp(dot(facing, normalize(toEye)), 0., 1.);
        float latitude = n.y + .037 * sin(6. * n.x + 3. * n.z + 5. * n.y);
        float stripe = sin(latitude * 18.) * .28 + sin(latitude * 42.) * .12
                     + sin(latitude * 108.) * .045;
        vec3 albedo = mix(vec3(.19,.135,.48), vec3(.095,.63,.86), .53 + stripe);
        float day = smoothstep(-.35, .65, light);
        vec3 body = albedo * (.075 + .96 * day) + vec3(.003,.007,.023);
        vec3 air = mix(vec3(.15,.46,.98), vec3(1.,.57,.23), smoothstep(-.24,.22,light));
        body += air * edge * edge * (.34 + 2.4 * day);
        gl_FragColor = vec4(body, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  planet.name = 'ringed-planet';
  planetSystem.add(planet);

  // Use the four radial bands already present to pick out an inner gold rim
  // and a dark gap between the two rings.
  const ringGeometry = new THREE.RingGeometry(3.9, 5.7, 80, 4);
  const ringPositions = ringGeometry.getAttribute('position');
  const ringColors = new Float32Array(ringPositions.count * 3);
  const bands = [0xffda96, 0xc68660, 0x1b2446, 0xf6bd87, 0x818ac8].map(hex => new THREE.Color(hex));
  const color = new THREE.Color();
  for (let i = 0; i < ringPositions.count; i++) {
    const radius = Math.hypot(ringPositions.getX(i), ringPositions.getY(i));
    const band = Math.round((radius - 3.9) / .45);
    const sunlight = ringPositions.getX(i) / radius;
    color.copy(bands[band]).multiplyScalar(.73 + sunlight * .36);
    color.toArray(ringColors, i * 3);
  }
  ringGeometry.setAttribute('color', new THREE.BufferAttribute(ringColors, 3));
  const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: .74, side: THREE.DoubleSide, depthWrite: false, fog: false,
  }));
  ring.material.forceSinglePass = true;
  ring.rotation.x = Math.PI / 2;
  planetSystem.add(ring);
  object.add(planetSystem);

  const moonGeometry = new THREE.IcosahedronGeometry(1.45, 2);
  const moonPositions = moonGeometry.getAttribute('position');
  const moonColors = new Float32Array(moonPositions.count * 3);
  const moonColor = new THREE.Color(0x5a6371);
  for (let i = 0; i < moonPositions.count; i++) {
    const x = moonPositions.getX(i), y = moonPositions.getY(i), z = moonPositions.getZ(i);
    const mottling = Math.sin(x * 4 + z * 2) * Math.sin(y * 5 - z * 3);
    color.copy(moonColor).multiplyScalar(0.8 + mottling * 0.2);
    color.toArray(moonColors, i * 3);
  }
  moonGeometry.setAttribute('color', new THREE.BufferAttribute(moonColors, 3));
  const moon = new THREE.Mesh(moonGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  moon.name = 'distant-moon';
  // Low and wide of the western islands, so it never sits behind a sculpture on arrival.
  moon.position.set(-27, -11, -9);
  object.add(moon);

  // All rocks share one draw call; their transforms are uploaded only at creation.
  const belt = new THREE.InstancedMesh(
    createAsteroidGeometry(9173),
    createRockMaterial(),
    44,
  );
  belt.name = 'asteroid-belt';
  const transform = new THREE.Object3D();
  let seed = 9173;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < belt.count; i++) {
    const angle = (i + random() * 0.8) / belt.count * Math.PI * 2;
    const radius = 23 + random() * 5;
    const size = (0.14 + random() * 0.32) * (i % 11 === 0 ? 1.4 : 1);
    transform.position.set(Math.cos(angle) * radius, -5 - random() * 3, Math.sin(angle) * radius * 0.88);
    transform.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    transform.scale.set(size * (1.15 + random() * 0.55), size * (0.7 + random() * 0.4), size);
    transform.updateMatrix();
    belt.setMatrixAt(i, transform.matrix);
    color.setHex(i % 3 === 0 ? 0xe4d4bc : 0xd5d8df).multiplyScalar(0.72 + random() * 0.28);
    belt.setColorAt(i, color);
  }
  belt.instanceMatrix.needsUpdate = true;
  if (belt.instanceColor) belt.instanceColor.needsUpdate = true;
  belt.computeBoundingSphere();
  object.add(belt);

  return {
    object,
    sunTint: sunMaterial.color,
    update(dt: number, motionEnabled: boolean) {
      if (motionEnabled) belt.rotation.y += dt * 0.003;
    },
    // Scene teardown owns shared geometries/materials; InstancedMesh owns its buffers.
    dispose() { belt.dispose(); },
  };
}
