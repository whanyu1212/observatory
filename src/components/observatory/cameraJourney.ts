import { MAX_ORBIT_DISTANCE } from './islandPositions.ts';
import { MathUtils, Spherical, Vector3 } from 'three';

type Pose = { position: Vector3; target: Vector3 };

/** Owns temporary framing; the original pose survives a change of destination. */
export function createCameraJourney(position: Vector3, target: Vector3) {
  let saved: Pose | null = null;
  let transition: { from: Pose; to: Pose; elapsed: number; restoring: boolean } | null = null;
  let flight: {
    from: Pose; destination: Vector3; length: number;
    start: Spherical; end: Spherical; turn: number;
  } | null = null;
  const pose = (): Pose => ({ position: position.clone(), target: target.clone() });
  const fromOrbit = new Spherical();
  const toOrbit = new Spherical();
  const orbit = new Spherical();
  const offset = new Vector3();

  return {
    /** Follow the ship's progress directly between islands. Keep the first
     * overview as the return pose, even when changing course mid-flight. */
    depart(destination: Vector3, length: number, arrivalDistance?: number, reveal?: Vector3) {
      saved ??= pose();
      transition = null;
      const start = new Spherical().setFromVector3(offset.subVectors(position, target));
      const end = reveal ? new Spherical().setFromVector3(reveal) : start.clone();
      end.radius = arrivalDistance ?? start.radius;
      const turn = Math.atan2(Math.sin(end.theta - start.theta), Math.cos(end.theta - start.theta));
      flight = { from: pose(), destination: destination.clone(), length: Math.max(length, .001), start, end, turn };
    },
    get flying() { return flight !== null; },
    /** Frames `point` from `distance` away, along `from` (a unit direction) or the current view. */
    focus(point: Vector3, distance: number, from?: Vector3) {
      flight = null;
      saved ??= pose();
      const direction = from ? from.clone().normalize() : position.clone().sub(target).normalize();
      const destination = point.clone().addScaledVector(direction, distance);
      // A completed flight already framed the project unless an overlay moved.
      if (target.distanceToSquared(point) < 1e-10 && position.distanceToSquared(destination) < 1e-10) {
        transition = null;
        return;
      }
      transition = {
        from: pose(),
        to: { position: destination, target: point.clone() },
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
    update(dt: number, motion: boolean, travel = 1, deviation?: Vector3) {
      if (flight) {
        const { from, destination, length, start, end, turn } = flight;
        const progress = motion ? MathUtils.clamp(travel, 0, 1) : 1;
        const arch = 4 * progress * (1 - progress);
        target.lerpVectors(from.target, destination, progress);
        if (deviation && motion) {
          target.x += deviation.x * .68;
          target.z += deviation.z * .68;
          target.y += deviation.y * .36;
        }
        // A shallow crane up reveals the route. Ease into the close-up while
        // still travelling. Logarithmic radius gives an even apparent zoom
        // from the much wider overview on portrait phones.
        const radius = start.radius * Math.pow(end.radius / start.radius, progress);
        const rise = Math.min(1, length / 30) * arch;
        orbit.set(
          Math.min(MAX_ORBIT_DISTANCE, radius + Math.min(length * .31, 12) * arch * arch),
          Math.max(.48, MathUtils.lerp(start.phi, end.phi, progress) - .13 * rise),
          start.theta + turn * progress,
        );
        position.copy(target).add(offset.setFromSpherical(orbit));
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
