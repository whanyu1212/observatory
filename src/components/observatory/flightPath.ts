import { MathUtils, Vector3 } from 'three';

// Integrate smoothstep velocity at both ends. The central part of a long
// journey cruises at constant speed, without a second easing pass on camera.
const ramp = .24;
function departure(t: number) {
  const u = t / ramp;
  return ramp * u * u * u * (1 - u / 2) / (1 - ramp);
}

export function flightProgress(time: number) {
  if (time <= 0) return 0;
  if (time >= 1) return 1;
  if (time < ramp) return departure(time);
  if (time > 1 - ramp) return 1 - departure(1 - time);
  return (time - ramp / 2) / (1 - ramp);
}

/** The bends, duration and planet clearance are computed only at departure.
 * The ship, camera and constellation all sample this same route. */
export function planFlight(start: Vector3, end: Vector3, planet: Vector3, clearance: number, initialBoost = 0) {
  const from = start.clone();
  const to = end.clone();
  const length = from.distanceTo(to);
  const duration = .92 + .23 * Math.sqrt(length) + .036 * length;
  const across = new Vector3(to.z - from.z, 0, from.x - to.x).normalize();
  const relative = planet.clone().sub(from);
  const lateral = relative.dot(across);
  const along = relative.z * across.x - relative.x * across.z;
  const run = Math.hypot(to.x - from.x, to.z - from.z);
  let bend = Math.min(2.8, length * .095);

  // When the planet is near either end, turn away early. A plain parabola
  // would need a huge mid-flight detour to clear the rim on departure.
  const crossesPlanet = Math.abs(lateral) < clearance && along > 0 && along < run;
  const curve = (arch: number) => crossesPlanet ? 1 - Math.exp(-arch * run / 8) : arch;
  if (crossesPlanet) {
    for (let i = 1; i < 64; i++) {
      const u = i / 64;
      const span = clearance ** 2 - (along - u * run) ** 2;
      if (span > 0) bend = Math.max(bend, (Math.sqrt(span) - Math.abs(lateral) + .12) / curve(4 * u * (1 - u)));
    }
  }
  across.multiplyScalar(lateral > 0 ? -bend : bend);
  const lift = Math.min(crossesPlanet ? 8 : 7, 1 + length * .5);
  const peakBoost = MathUtils.smoothstep(length, 4, 20);
  let elapsed = 0;
  let progress = 0;
  const deviation = new Vector3();

  return {
    length, duration, deviation,
    get progress() { return progress; },
    get boost() {
      const value = peakBoost * 4 * progress * (1 - progress);
      // Keep FOV and engine glow continuous if the visitor changes course.
      return initialBoost ? MathUtils.lerp(initialBoost, value, MathUtils.smoothstep(elapsed, 0, .45)) : value;
    },
    update(position: Vector3, dt: number, animate: boolean) {
      elapsed = animate ? Math.min(duration, elapsed + dt) : duration;
      progress = flightProgress(elapsed / duration);
      const arch = 4 * progress * (1 - progress);
      deviation.copy(across).multiplyScalar(curve(arch));
      // Clear the nearby sculpture early, then level off over the map.
      deviation.y = lift * (1 - Math.exp(-arch * length / 10));
      position.lerpVectors(from, to, progress).add(deviation);
      if (progress === 1) position.copy(to);
    },
  };
}
