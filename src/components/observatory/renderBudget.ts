// Limit the multisampled 3D buffer. Labels and controls stay at native resolution.
export function scenePixelRatio(width: number, height: number, dpr: number) {
  const pixelBudget = 1_600_000;
  return Math.min(dpr, 2, Math.max(1, Math.sqrt(pixelBudget / (width * height))));
}

// The light is fixed. Shadow detail can trail the ship by one frame, and the
// small idle bobs need even fewer updates. Never skip an explicit redraw.
export function shouldRefreshShadows(elapsedMs: number, interactive: boolean, force: boolean) {
  return force || elapsedMs >= 1000 / (interactive ? 30 : 15) - 2;
}
