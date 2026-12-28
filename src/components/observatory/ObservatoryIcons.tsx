import type { ReactNode } from 'react';

type IconProps = { size?: number };
const gold = '#ffda8e';

// Labels and interaction state belong to the buttons. The main strokes follow
// their colour, including the active spectrum and the orbit toggle state.
function Instrument({ size = 18, children }: IconProps & { children: ReactNode }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>;
}

export function TourIcon({ size }: IconProps) {
  return <Instrument size={size}>
    <path d="M8.1 12.6C10.6 6 15.3 2.9 21.6 2.4c-.5 6.3-3.6 11-10.2 13.5Z" />
    <path d="M10.6 8.1 6.2 8.5 2.6 12l5.5.6m7.8.8-.4 4.4-3.5 3.6-.6-5.5" />
    <g fill={gold} stroke="none">
      <circle cx="15.8" cy="8.2" r="1.9" />
      <circle cx="7.8" cy="16.2" r="1.55" />
      <circle cx="5.4" cy="19.6" r="1.25" />
      <circle cx="1.9" cy="21.5" r="1" />
    </g>
  </Instrument>;
}

export function CelestialCompassIcon({ size }: IconProps) {
  return <Instrument size={size}>
    <circle cx="12" cy="12" r="9" strokeWidth="1.55" />
    <path d="M12 1v4M23 12h-4M12 23v-4M1 12h4" />
    <path d="m9.6 9.6-2.8 7.6 7.6-2.8Z" strokeWidth="1.5" />
    <path d="m9.3 9.3 8.8-3.4-3.4 8.8Z" fill={gold} stroke="none" />
  </Instrument>;
}

export function RingedPlanetIcon({ size }: IconProps) {
  return <Instrument size={size}>
    <g transform="rotate(-26 12 12)">
      <circle cx="12" cy="12" r="7.3" />
      <path d="M5.1 9.6C2.6 10.2 1 11 1 12c0 1.8 4.9 3.3 11 3.3S23 13.8 23 12c0-1-1.6-1.8-4.1-2.4" stroke={gold} />
    </g>
  </Instrument>;
}

export function ResetViewIcon({ size }: IconProps) {
  return <Instrument size={size}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 1v5M23 12h-5M12 23v-5M1 12h5" />
    <path d="m12 7.5 1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2L7.5 12l3.2-1.3Z" fill={gold} stroke="none" />
  </Instrument>;
}

export function ConstellationIcon({ size = 17 }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M4 15 11 5l9 6-6 9" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="4" cy="15" r="2.7" /><circle cx="14" cy="20" r="2.3" />
    <path d="M11 0 12.6 3.4 16 5l-3.4 1.6L11 10 9.4 6.6 6 5l3.4-1.6Z M20 7l1.3 2.7L24 11l-2.7 1.3L20 15l-1.3-2.7L16 11l2.7-1.3Z" />
  </svg>;
}
