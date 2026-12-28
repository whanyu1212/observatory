import * as THREE from 'three';
import type { ProjectId } from './curiosity';

/**
 * Each star and each thread is one camera-facing quad, all in one draw.
 * The GPU clips the newest thread to the ship's progress. Only a change
 * of course or a discovery rewrites the small, fixed-size vertex buffers.
 */
export function createConstellationLayer(anchors: Partial<Record<ProjectId, THREE.Vector3>>) {
  const total = Object.keys(anchors).length;
  const capacity = Math.max(0, total * 2 - 1);
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(capacity * 12), 3);
  const directions = new THREE.BufferAttribute(new Float32Array(capacity * 12), 3);
  const corners = new THREE.BufferAttribute(new Float32Array(capacity * 16), 4);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('direction', directions);
  geometry.setAttribute('corner', corners);
  const indices = [];
  for (let i = 0; i < capacity * 4; i += 4) indices.push(i, i+1, i+2, i+2, i+1, i+3);
  geometry.setIndex(indices);
  const uniforms = {
    height: { value: 1 }, head: { value: 0 }, flare: { value: 0 },
    reveal: { value: 0 }, strength: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `
      attribute vec3 direction;
      attribute vec4 corner;
      uniform float height, head, flare, reveal;
      varying vec4 v;
      void main() {
        v = corner;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vec2 offset;
        if (corner.w > 0.) {
          float pulse = flare * (1. - smoothstep(.0, .35, abs(head - corner.z)));
          offset = corner.xy * (17. + 9. * pulse + 6. * reveal);
        } else {
          // Offset perpendicular to the projected segment, in CSS pixels.
          vec3 d = mat3(modelViewMatrix) * direction;
          vec2 t = d.z * p.xy - p.z * d.xy;
          offset = vec2(-t.y, t.x) / max(length(t), .0001) * corner.y * 2.4;
        }
        p.xy += offset * (-2. * p.z / (height * projectionMatrix[1][1]));
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform float head, flare, reveal, strength;
      varying vec4 v;
      void main() {
        float behind = head - v.z;
        if (behind < -.001) discard;
        float wave = flare * (1. - smoothstep(0., .24, behind));
        float brightness;
        float alpha;
        if (v.w > 0.) {
          vec2 q = abs(v.xy);
          float r = length(q);
          float ray = max(q.x, q.y) + 5. * min(q.x, q.y);
          float core = 1. - smoothstep(.065, .19, r);
          brightness = core + .93 * (1. - smoothstep(.25, .72, ray));
          alpha = brightness + exp(-5. * r) * (.94 + wave + reveal);
        } else {
          float side = abs(v.y);
          float dust = pow(max(0., cos(175. * behind)), 6.) * wave;
          brightness = wave + reveal + dust;
          alpha = (1. - smoothstep(.02, .48, side)) * (.63 * strength + brightness)
                + (1. - side) * (.09 + .4 * brightness);
        }
        gl_FragColor = vec4(mix(vec3(1., .69, .27), vec3(1., .97, .79),
          min(1., brightness)), clamp(alpha, 0., 1.));
      }
    `,
  });
  const object = new THREE.Mesh(geometry, material);
  object.name = 'personal-constellation';
  object.renderOrder = 4;
  object.frustumCulled = false;
  object.visible = false;
  const vector = new THREE.Vector3();
  let count = 0;
  function quad(a: THREE.Vector3, b: THREE.Vector3, order: number, star: boolean) {
    vector.subVectors(b, a);
    for (let i = 0; i < 4; i++) {
      const end = i % 2;
      const vertex = 4 * count + i;
      const point = end ? b : a;
      positions.setXYZ(vertex, point.x, point.y, point.z);
      directions.setXYZ(vertex, vector.x, vector.y, vector.z);
      corners.setXYZW(vertex, end * 2 - 1, i < 2 ? -1 : 1, star ? order : order - 1 + end, star ? 1 : 0);
    }
    count++;
  }
  let route: readonly ProjectId[] | undefined;
  let course: ProjectId | null = null;
  let stars = 0;
  let tracing = false;
  let pendingReveal = false;
  let celebration = 0;
  let ignition = 0;
  return {
    object,
    get complete() { return pendingReveal; },
    celebrate() { pendingReveal = false; celebration = 2.8; },
    update(ids: readonly ProjectId[], destination: ProjectId | null, fraction: number,
           dt: number, animate: boolean, height: number, distance: number) {
      if (ids !== route || destination !== course) {
        const path = ids.filter(id => anchors[id]);
        if (!path.length) {
          pendingReveal = false;
          celebration = ignition = 0;
        } else if (route && path.length > stars) {
          ignition = 1;
          if (path.length === total) pendingReveal = true;
        }
        stars = path.length;
        route = ids;
        course = destination;
        if (destination && anchors[destination] && stars && !path.includes(destination)) path.push(destination);
        tracing = path.length > stars;
        count = 0;
        for (let i = 1; i < path.length; i++) quad(anchors[path[i - 1]]!, anchors[path[i]]!, i, false);
        path.forEach((id, i) => { if (i < stars) quad(anchors[id]!, anchors[id]!, i, true); });
        geometry.setDrawRange(0, count * 6);
        positions.needsUpdate = true;
        directions.needsUpdate = true;
        corners.needsUpdate = true;
        object.visible = count > 0;
        uniforms.head.value = path.length - 1;
      }
      if (!object.visible) return;
      ignition = animate ? Math.max(0, ignition - dt) : 0;
      celebration = animate ? Math.max(0, celebration - dt) : 0;
      uniforms.height.value = height;
      if (tracing) uniforms.head.value = stars - 1 + fraction;
      uniforms.flare.value = tracing ? 1 : ignition;
      uniforms.reveal.value = Math.sin(celebration / 2.8 * Math.PI);
      uniforms.strength.value = .42 + .58 * THREE.MathUtils.smoothstep(distance, 15, 33);
    },
  };
}
