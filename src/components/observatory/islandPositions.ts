import type { ProjectId } from './curiosity';

export const islandPositions: Record<ProjectId, [number, number, number]> = {
  // Island origins: Y is the elevation of the whole island, including its sculpture.
  // Leave an open launch area: projects sit about 12% farther from the home rock.
  'gem-dota': [-2.13, 2.4, -8.56],
  wisp: [-3.58, 2.6, 5.78],
  krill: [-9.52, -0.9, 12.94],
  opencouch: [6.27, -1.9, -6.43],
  nimble: [9.86, 2.9, -10.69],
  quantrl: [-1.46, -0.6, 15.63],
  'fractional-bonds': [12.1, 0.2, 6.22],
  'shipping-ml': [16.91, -1.2, -3.63],
  'mental-gym': [5.38, 1.2, 9.7],
  'claude-code-anatomy': [-7.73, 1.4, -3.97],
  // Hidden directly behind the ringed planet as seen from the home view.
  'alpha-workbench': [-7.0, -2.4, -41.1],
};
