import type { ProjectId } from './curiosity';

// The outer worlds need extra room on portrait phones. Flights start from
// that same distance even when it exceeds the desktop zoom range.
export const MAX_ORBIT_DISTANCE = 108;

export const islandPositions: Record<ProjectId, [number, number, number]> = {
  // Stagger neighbours along the home camera's depth axis so the front
  // row leaves a clear view of the ship and the worlds behind it.
  'gem-dota': [-2.95, 2.4, -11.53],
  wisp: [-6.14, 2.6, 8.19],
  krill: [-13.26, -0.46, 15.3],
  opencouch: [7.22, -1.9, -6.75],
  nimble: [11.68, 2.9, -15.66],
  quantrl: [-0.97, -0.6, 18.39],
  'fractional-bonds': [15.21, 0.2, 7.02],
  'shipping-ml': [21.36, -1.2, -4.93],
  'mental-gym': [6.67, 1.2, 11.76],
  'claude-code-anatomy': [-10.15, 1.4, -5.35],
  // Hidden directly behind the ringed planet as seen from the home view.
  'alpha-workbench': [-7.0, -2.4, -41.1],
};
