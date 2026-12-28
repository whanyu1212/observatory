// Limit the multisampled 3D buffer. Labels and controls stay at native resolution.
export function scenePixelRatio(width: number, height: number, dpr: number) {
  const pixelBudget = 1_600_000;
  return Math.min(dpr, 2, Math.max(1, Math.sqrt(pixelBudget / (width * height))));
}

// The light is fixed. Shadow detail can trail the ship by one frame, and the
// small idle bobs need even fewer updates. Never skip an explicit redraw.
// On slower devices the time budget alone would run the full shadow pass
// on every draw. Reuse the map for one frame even when a frame took >33 ms.
export function shouldRefreshShadows(elapsedMs: number, interactive: boolean, force: boolean, refreshedLastDraw = false) {
  return force || (!refreshedLastDraw && elapsedMs >= 1000 / (interactive ? 30 : 15) - 2);
}

// OrbitControls normally consumes a fixed fraction of the turn on every
// pointer event AND every frame. Consume it only on the display clock.
export function orbitDamping(dt: number, dragging: boolean) {
  return 1 - Math.exp(-(dragging ? 18 : 9) * dt);
}

// Follow the projected island exactly. Only ease the collision correction,
// which can flip sides in a single frame as two labels pass each other.
export function easeLabelOffset(previous: number, next: number, dt: number) {
  const delta = next - previous;
  if (Math.abs(delta) < .25) return next;
  const step = delta * (1 - Math.exp(-22 * dt));
  return previous + Math.max(-28, Math.min(28, step));
}
