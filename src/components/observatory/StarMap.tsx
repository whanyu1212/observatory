import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { projects, type ProjectId } from './curiosity';
import { islandPositions } from './islandPositions';

const number = (index: number) => String(index + 1).padStart(2, '0');

// Project the same island positions onto the home camera's compass axes.
// This postcard also works on devices without WebGL.
function project(id: ProjectId) {
  const [x, , z] = islandPositions[id];
  return { id, x: Math.round(500 + (.814 * x - .581 * z) * 22), y: Math.round(392 + (.581 * x + .814 * z - 2) * 17) };
}

export function ConstellationIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4 15 11 5l9 6-6 9" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="4" cy="15" r="2.7" /><circle cx="14" cy="20" r="2.3" />
    <path d="M11 0 12.6 3.4 16 5l-3.4 1.6L11 10 9.4 6.6 6 5l3.4-1.6Z M20 7l1.3 2.7L24 11l-2.7 1.3L20 15l-1.3-2.7L16 11l2.7-1.3Z" />
  </svg>;
}

interface StarMapProps {
  route: ProjectId[];
  total: number;
  close: () => void;
  onNewRoute: () => void;
}

export function StarMap({ route, total, close, onNewRoute }: StarMapProps) {
  const [confirming, setConfirming] = useState(false);
  const messageId = useId();
  const secondary = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  const points = route.map(project);
  const path = points.map(p => p.x + ',' + p.y).join(' ');
  function download() {
    const svg = new XMLSerializer().serializeToString(card.current!);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-constellation.svg';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const hint = !route.length ? 'Visit your first island to light a star. The next one will connect to it.'
    : route.length === 1 ? 'One star lit. Visit a different island to draw your first thread.'
    : route.length === total ? 'All ten stars are yours. Your constellation is complete.'
    : 'Each new island adds a star in the order you discovered it.';

  return <dialog className="star-map" aria-label="My constellation" ref={dialog}
    onCancel={event => {
      event.preventDefault();
      if (!confirming) return close();
      setConfirming(false);
      secondary.current?.focus();
    }} onClick={event => { if (event.target === dialog.current) close(); }}>
    <div className="star-map-sheet">
      <button className="star-map-close" aria-label="Close star map" onClick={close}><X size={19} /></button>
      <svg ref={card} role="img" viewBox="0 0 1000 940" width="1000" height="940"
        xmlns="http://www.w3.org/2000/svg" fontFamily="Georgia, serif" fill="#fff3d8">
        <title>My constellation</title>
        <desc>{route.map(id => projects[id].name).join(' → ') || hint}</desc>
        <defs>
          <radialGradient id="map-sky" cx=".46" cy=".42" r=".64">
            <stop stopColor="#243555" /><stop offset=".52" stopColor="#112036" /><stop offset="1" stopColor="#070d19" />
          </radialGradient>
          <radialGradient id="map-glow">
            <stop stopColor="#fffbd4"/><stop offset=".13" stopColor="#ffca67" stopOpacity=".8"/>
            <stop offset=".42" stopColor="#ffc268" stopOpacity=".19"/><stop offset="1" stopColor="#ffbc58" stopOpacity="0"/>
          </radialGradient>
          <path id="map-star" d="M0 -30 Q2 -5 6 -6 L13 -13 L7 -4 Q6 -2 25 0 Q6 2 7 4 L13 13 L6 6 Q2 5 0 30 Q-2 5 -6 6 L-13 13 L-7 4 Q-6 2 -25 0 Q-6 -2 -7 -4 L-13 -13 L-6 -6 Q-2 -5 0 -30Z" />
        </defs>
        <rect width="1000" height="940" fill="url(#map-sky)" />
        <g stroke="#d5e8ff" strokeLinecap="round">
          {[1, 2.3, 3.5].map((size, j) => <path key={size} opacity={.4 + j * .15} strokeWidth={size}
            d={Array.from({ length: 320 >> (j * 2) }, (_, i) => {
              const seed = i + j * 383;
              const x = 48 + Math.floor(Math.abs(Math.sin(seed * 23) * 4737) % 904);
              const y = 158 + Math.floor(Math.abs(Math.sin(seed * 73) * 9327) % 484);
              return 'M' + x + ' ' + y + 'h.1';
            }).join('')} />)}
        </g>
        <g stroke="#e8ce96" fill="none">
          <rect x="22" y="22" width="956" height="896" opacity=".65"/>
          <rect x="30" y="30" width="940" height="880" opacity=".24"/>
          <path d="M60 663 H940 M60 148 H940" opacity=".45"/>
          <g transform="translate(500 402) scale(1 .57)">
            {[112, 203, 299, 396, 408].map(r => <circle key={r} r={r} opacity={r === 396 ? .44 : .23} strokeDasharray={r === 299 ? '5 9' : undefined}/>)}
            {Array.from({ length: 120 }, (_, i) => <path key={i} d={i % 10 ? 'M396 0h7' : 'M378 0h30'} opacity=".58" transform={'rotate(' + i * 3 + ')'} />)}
          </g>
          <path d="M64 402 H936 M500 161 V640" strokeDasharray="3 9" opacity=".4" />
        </g>
        <text x="500" y="68" fontFamily="monospace" fontSize="17" letterSpacing="5" textAnchor="middle" fill="#e9c787">HANYU’S OBSERVATORY</text>
        <text x="500" y="125" fontSize="52" textAnchor="middle">My constellation</text>
        <g transform="translate(92 91)" fill="#ffe1a4">
          <path d="M9 -23 A25 25 0 1 0 22 13 A22 22 0 0 1 9 -23" />
          <use href="#map-star" transform="translate(14 -9) scale(.32)" />
        </g>
        {points.length > 1 && <g stroke="#ffd586" fill="none" strokeLinejoin="round">
          <polyline points={path} opacity=".12" strokeWidth="10" />
          <polyline points={path} strokeWidth="2.6" />
        </g>}
        {points.map(({id, x, y}, i) => <g key={id} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="62" fill="url(#map-glow)" />
          <use href="#map-star" fill="#fff5d6" />
          <circle r="20" fill="none" stroke="#ffdc92" strokeWidth="1.4" opacity=".7" />
          <text x="26" y="-20" fontFamily="monospace" fontSize="20" fill="#ffe7b8" stroke="#101a2e" strokeWidth="6" paintOrder="stroke">{number(i)}</text>
        </g>)}
        {!route.length && <g textAnchor="middle"><use href="#map-star" x="500" y="377" /><text x="500" y="446" fontSize="30">Your first island starts the map</text></g>}
        <g fontFamily="monospace" fontSize="19" fill="#e9c787" letterSpacing="3">
          <text x="72" y="704">DISCOVERY ORDER</text>
          <text x="928" y="704" textAnchor="end">{route.length} / {total} STARS</text>
        </g>
        {route.map((id, i) => <g key={id} transform={'translate(' + (i < 5 ? 72 : 533) + ' ' + (748 + i % 5 * 34) + ')'}>
          <text fontFamily="monospace" fontSize="21" fill="#e9c787">{number(i)}</text>
          <text x="49" fontFamily="sans-serif" fontSize="26">{projects[id].name}</text>
        </g>)}
        {!route.length && <text x="72" y="760" fontSize="28">Follow your curiosity.</text>}
      </svg>
      <div className="star-map-footer">
        <p id={messageId} role="status">{confirming
          ? 'Clear this constellation and return home? You keep your unlocks and secret islands.'
          : hint}</p>
        {route.length ? <div className="star-map-actions">
          <button ref={secondary} className="star-map-secondary" aria-describedby={messageId}
            onClick={() => setConfirming(value => !value)}>
            {confirming ? 'Cancel' : <><Plus size={16} aria-hidden="true" /> New route</>}
          </button>
          {confirming
            ? <button key="start" onClick={onNewRoute} aria-describedby={messageId}>Start new route</button>
            : <button key="save" onClick={download}><Download size={15} aria-hidden="true" /> Save star map</button>}
        </div> : <button onClick={close}>Explore islands</button>}
      </div>
    </div>
  </dialog>;
}
