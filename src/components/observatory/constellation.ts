import type { ProjectId } from './curiosity';

/** Keep the order of first discovery, even when reading an older logbook. */
export function readRoute(saved: unknown, islands: readonly ProjectId[]): ProjectId[] {
  if (!Array.isArray(saved)) return [];
  return [...new Set(saved.filter((id): id is ProjectId => islands.includes(id)))];
}
