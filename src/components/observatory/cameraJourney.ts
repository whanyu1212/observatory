import { MAX_ORBIT_DISTANCE } from './islandPositions.ts';
import { MathUtils, Spherical, Vector3 } from 'three';

type Pose = { position: Vector3; target: Vector3 };

/** Owns temporary framing; the original pose survives a change of destination. */
export function createCameraJourney(position: Vector3, target: Vector3) {
  let saved: Pose | null = null;
  let transition: { from: Pose; to: Pose; elapsed: number; restoring: boolean } | null = null;
  let flight: { from: Pose; destination: Vector3; length: number } | null = null;
  const pose = (): Pose => ({ position: position.clone(), target: target.clone() });
  const fromOrbit = new Spherical();
  const toOrbit = new Spherical();
  const orbit = new Spherical();
  const offset = new Vector3();

  return {
    /** Follow the ship's progress directly between islands. Keep the first
     * overview as the return pose, even when changing course mid-flight. */
    depart(destination: Vector3, length: number) {
      saved ??= pose();
      transition = null;
      flight = { from: pose(), destination: destination.clone(), length: Math.max(length, 0.001) };
    },
    get flying() { return flight !== null; },
    /** Frames `point` from `distance` away, along `from` (a unit direction) or the current view. */
    focus(point: Vector3, distance: number, from?: Vector3) {
      flight = null;
      saved ??= pose();
      const direction = from ? from.clone().normalize() : position.clone().sub(target).normalize();
      transition = {
        from: pose(),
        to: { position: point.clone().addScaledVector(direction, distance), target: point.clone() },
        elapsed: 0, restoring: false,
      };
    },
    restore(overview?: Pose) {
      flight = null;
      if (overview) saved = { position: overview.position.clone(), target: overview.target.clone() };
      if (saved) transition = { from: pose(), to: saved, elapsed: 0, restoring: true };
    },
    interrupt() {
      flight = null;
      // A deliberate gesture supersedes an in-progress return journey.
      if (transition?.restoring) saved = null;
      transition = null;
    },
    discard() { flight = null; transition = null; saved = null; },
    get active() { return flight !== null || transition !== null; },
    update(dt: number, motion: boolean, remaining = 0) {
      if (flight) {
        const { from, destination, length } = flight;
        const progress = motion ? MathUtils.clamp(1 - remaining / length, 0, 1) : 1;
        const eased = progress * progress * (3 - 2 * progress);
        target.lerpVectors(from.target, destination, eased);
        // Open the framing slightly in mid-flight. The orbit direction stays
        // continuous and the pullback has zero velocity at both endpoints.
        const arc = Math.sin(Math.PI * eased);
        offset.subVectors(from.position, from.target);
        const distance = Math.min(MAX_ORBIT_DISTANCE, offset.length() + Math.min(length * .22, 6) * arc);
        position.copy(target).add(offset.setLength(distance));
        if (progress === 1) flight = null;
        return;
      }
      if (!transition) return;
      transition.elapsed += dt;
      const progress = motion ? Math.min(1, transition.elapsed / 0.9) : 1;
      const eased = progress * progress * (3 - 2 * progress);
      if (progress === 1) {
        position.copy(transition.to.position);
        target.copy(transition.to.target);
        if (transition.restoring) saved = null;
        transition = null;
        return;
      }
      fromOrbit.setFromVector3(offset.copy(transition.from.position).sub(transition.from.target));
      toOrbit.setFromVector3(offset.copy(transition.to.position).sub(transition.to.target));
      const turn = Math.atan2(Math.sin(toOrbit.theta - fromOrbit.theta), Math.cos(toOrbit.theta - fromOrbit.theta));
      orbit.set(MathUtils.lerp(fromOrbit.radius, toOrbit.radius, eased), MathUtils.lerp(fromOrbit.phi, toOrbit.phi, eased), fromOrbit.theta + turn * eased);
      target.lerpVectors(transition.from.target, transition.to.target, eased);
      position.copy(target).add(offset.setFromSpherical(orbit));
    },
  };
}
