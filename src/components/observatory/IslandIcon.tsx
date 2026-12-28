import type { ReactNode } from 'react';
import type { ProjectId } from './curiosity';

const gold = '#ffda8e';

// The silhouettes and colours echo the sculptures. Reuse the same artwork in
// the camera labels, navigation and saved map, including outside the app's CSS.
const islands: Record<ProjectId, { color: string; art: ReactNode }> = {
  'gem-dota': {
    color: '#74f5d7',
    art: <>
      <path d="M2 9 7 3h10l5 6-10 13Z" fill="currentColor" fillOpacity=".17" />
      <path d="M2 9h20M12 22 8 9l4-6 4 6-4 13" strokeWidth="1.5" />
      <path d="m12 3 4 6h-4Z" fill={gold} stroke="none" />
    </>,
  },
  wisp: {
    color: '#86f6ff',
    art: <>
      <path d="M18 2c0 7-7 4-7 10-1-1-2-2-2-4-6 4-5 13 3 13 7 0 11-7 6-19Z" fill="currentColor" fillOpacity=".17" />
      <path d="M3 7 5 4m-3 9 1-1" />
      <path d="M12 18c-2-3 3-4 3-7 3 5 0 9-3 7Z" fill={gold} stroke="none" />
    </>,
  },
  krill: {
    color: '#ffa78e',
    art: <>
      <path d="M20 8C12 3 2 7 2 14c0 5 4 7 9 6l4 2v-6l-4 1c-3 0-3-4 0-4h5q4 0 4-5Z" fill="currentColor" fillOpacity=".16" />
      <path d="M13 6q-3 3-1 7M6 8l3 3m-7 4 6-1m10-7q0-5 4-5M18 7l4-1" />
      <circle cx="16" cy="9.5" r="1.5" fill={gold} stroke="none" />
    </>,
  },
  opencouch: {
    color: '#d4b5ff',
    art: <>
      <path d="M5 10V7q0-3 3-3h8q3 0 3 3v3M5 18v2m14-2v2" />
      <path d="M2 12.5a2.5 2.5 0 0 1 5 0V14h10v-1.5a2.5 2.5 0 0 1 5 0V16q0 2-2 2H4q-2 0-2-2Z" fill="currentColor" fillOpacity=".2" />
      <path d="m12 6 .9 2.1L15 9l-2.1.9L12 12l-.9-2.1L9 9l2.1-.9Z" fill={gold} stroke="none" />
    </>,
  },
  nimble: {
    color: '#ccf795',
    art: <>
      <rect x="4" y="7" width="16" height="13" rx="5" fill="currentColor" fillOpacity=".12" />
      <path d="M12 7V4M1.5 12v3m21-3v3M9 13v1m6-1v1" strokeWidth="2.3" />
      <circle cx="12" cy="3" r="2.2" stroke="none" fill={gold} />
    </>,
  },
  quantrl: {
    color: '#91e2d9',
    art: <>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M12 17v4m-4 0h8" />
      <path d="m5 13 5-5 4 3 5-5" stroke={gold} />
    </>,
  },
  'fractional-bonds': {
    color: '#ffcf80',
    art: <>
      <path d="M10 3a9.5 9.5 0 1 0 11 11H10Z" fill="currentColor" fillOpacity=".17" />
      <path d="M14 2v8h8a9 9 0 0 0-8-8Z" stroke="#c5b9ff" fill="#c5b9ff" fillOpacity=".4" />
      <path d="m10 14-5 5" />
    </>,
  },
  'shipping-ml': {
    color: '#a2d6ff',
    art: <>
      <path d="m14 3 8 4v10l-8 4-8-4V7Z" fill="currentColor" fillOpacity=".12" />
      <path d="m6 7 8 4 8-4m-8 4v10M1 10h2m-1 4h1" />
      <path d="m10 5 8 4v4" stroke={gold} />
    </>,
  },
  'mental-gym': {
    color: '#ffaccc',
    art: <>
      <path d="M12 5a3.5 3.5 0 0 0-7 1 4 4 0 0 0-2 6 4 4 0 0 0 2 6 3.5 3.5 0 0 0 7 1 3.5 3.5 0 0 0 7-1 4 4 0 0 0 2-6 4 4 0 0 0-2-6 3.5 3.5 0 0 0-7-1Z" fill="currentColor" fillOpacity=".15" />
      <path d="M12 5v14M5 6q3 0 3 3m-3 9q0-3 3-3m11-9q0 3-3 3m3 9q0-3-3-3" />
    </>,
  },
  'claude-code-anatomy': {
    color: '#ffc098',
    art: <>
      <rect x="2" y="4" width="20" height="16" rx="3" fill="currentColor" fillOpacity=".11" />
      <path d="m6 9 3.5 3L6 15" />
      <path d="M13 15h5" stroke={gold} />
    </>,
  },
  'alpha-workbench': {
    color: '#ffda8e',
    art: <>
      <path d="M20 6C17 12 14 20 8 20c-8 0-6-14 1-14s5 14 12 14" strokeWidth="2.3" />
      <path d="m15 1 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z" fill="#fff5d6" stroke="none" />
    </>,
  },
};

export function IslandIcon({ id, size = 20 }: { id: ProjectId; size?: number }) {
  const { color, art } = islands[id];
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    color={color} fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    {art}
  </svg>;
}
