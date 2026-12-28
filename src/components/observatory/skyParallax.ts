import type { Vector3 } from 'three';

/**
 * Use the absolute orbit so the sky tracks interrupted flights and always
 * returns to its original composition. One turn spans one tiled panorama.
 */
export function skyTransform(
  azimuth: number, polar: number, distance: number, target: Vector3,
  homeDirection: Vector3, homeDistance: number, homeTarget: Vector3,
) {
  const yaw = azimuth - Math.atan2(homeDirection.x, homeDirection.z);
  const pitch = polar - Math.acos(homeDirection.y);

  // Project the flight onto the camera's right and up axes. The horizontal
  // offset is periodic, while vertical travel stays within the extra sky.
  const x = target.x - homeTarget.x, y = target.y - homeTarget.y, z = target.z - homeTarget.z;
  const sin = Math.sin(azimuth), cos = Math.cos(azimuth);
  const right = x * cos - z * sin;
  const up = y * Math.sin(polar) - (x * sin + z * cos) * Math.cos(polar);
  const turns = yaw / (2 * Math.PI) - right / 320;
  const elevation = pitch * 1.55 + up / 22 + (distance - homeDistance) / 112;

  // Percentages are relative to the CSS layer (250% wide and 125% tall).
  // Each repeat is 60% of it. Only 10% top and bottom are outside the clip.
  const tx = (turns - Math.round(turns)) * 60;
  const ty = Math.tanh(elevation) * 9.5;
  return `translate3d(${tx.toFixed(4)}%, ${ty.toFixed(4)}%, 0)`;
}
