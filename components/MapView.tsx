'use client';
import { Journey } from '@/lib/journeys';

interface Props { journey: Journey; }

// Route path configs per journey type
const PATH_CONFIGS: Record<string, {
  path: string; midPath?: string; midColor?: string;
  originLabel: string; destLabel: string; midLabel?: string; midLabelPos?: [number, number];
  originPos: [number, number]; destPos: [number, number]; midPos?: [number, number];
}> = {
  multimodal: {
    path: 'M 155 145 Q 166 185 178 225 Q 188 270 192 310 Q 197 350 212 395 Q 222 420 228 450',
    midPath: 'M 178 225 Q 188 270 192 310 Q 197 350 212 395',
    midColor: '#5856D6',
    originLabel: 'Koramangala', destLabel: 'Airport T2',
    midLabel: 'Namma Metro', midLabelPos: [185, 218],
    originPos: [150, 128], destPos: [228, 450], midPos: [178, 228],
  },
  uber: {
    path: 'M 160 145 Q 190 205 205 255 Q 220 305 232 360 Q 240 395 240 440',
    originLabel: 'Koramangala', destLabel: 'Airport T2',
    originPos: [155, 130], destPos: [240, 445],
  },
  bus: {
    path: 'M 148 145 Q 155 190 165 235 Q 180 285 195 330 Q 210 370 220 410 Q 228 430 232 445',
    midPath: 'M 195 330 Q 210 370 220 410 Q 228 430 232 445',
    midColor: '#4FC3F7',
    originLabel: 'Koramangala', destLabel: 'Airport T2',
    midLabel: 'Shivajinagar', midLabelPos: [180, 322],
    originPos: [142, 132], destPos: [232, 445], midPos: [195, 333],
  },
  bike: {
    path: 'M 162 145 Q 195 205 210 255 Q 225 305 235 360 Q 242 400 244 440',
    originLabel: 'Koramangala', destLabel: 'Airport T2',
    originPos: [157, 130], destPos: [244, 445],
  },
};

export default function MapView({ journey }: Props) {
  const cfg = PATH_CONFIGS[journey.id] ?? PATH_CONFIGS.uber;
  const routeColor = journey.id === 'bus' ? '#67E8F9' : journey.id === 'bike' ? '#FF9500' : '#007AFF';

  return (
    <svg viewBox="0 0 390 620" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      {/* Base map */}
      <rect width="390" height="844" fill="#0d1117"/>
      {/* Road grid */}
      {[150,280,380,500,620].map(y => (
        <line key={y} x1="0" y1={y} x2="390" y2={y} stroke="#161b22" strokeWidth={y===150||y===380?6:4}/>
      ))}
      {[80,200,310].map(x => (
        <line key={x} x1={x} y1="0" x2={x} y2="844" stroke="#161b22" strokeWidth={x===200?6:4}/>
      ))}
      {/* Minor streets */}
      {[90,180,250,340,440,560,680,760].map(y => (
        <line key={y} x1="0" y1={y} x2="390" y2={y} stroke="#111820" strokeWidth="1"/>
      ))}
      {[40,130,260,350].map(x => (
        <line key={x} x1={x} y1="0" x2={x} y2="844" stroke="#111820" strokeWidth="1"/>
      ))}

      {/* Keep the route endpoints below the map header and above the details sheet. */}
      <g transform="translate(0 90)">
      {/* Main route — base colour */}
      <path d={cfg.path} stroke={routeColor} strokeWidth="4" fill="none"
        strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>

      {/* Metro overlay (multimodal / bus) */}
      {cfg.midPath && (
        <path d={cfg.midPath} stroke={cfg.midColor} strokeWidth="4" fill="none"
          strokeLinecap="round" strokeLinejoin="round"/>
      )}

      {/* Branded location markers: one clear pin per endpoint, no stacked circles. */}
      <BrandLocationPin x={cfg.originPos[0]} y={cfg.originPos[1]} variant="origin" />
      <BrandLocationPin x={cfg.destPos[0]} y={cfg.destPos[1]} variant="destination" />

      {/* Transfer point */}
      {cfg.midPos && (
        <circle cx={cfg.midPos[0]} cy={cfg.midPos[1]} r="5.5" fill={cfg.midColor ?? '#5856D6'} stroke="#0d1117" strokeWidth="2"/>
      )}

      {/* Labels */}
      <LabelBox x={cfg.originPos[0] - 26} y={cfg.originPos[1] - 52} text={cfg.originLabel}/>
      <LabelBox x={cfg.destPos[0] - 20} y={cfg.destPos[1] + 8} text={cfg.destLabel}/>
      {cfg.midLabel && cfg.midLabelPos && (
        <LabelBox x={cfg.midLabelPos[0] + 8} y={cfg.midLabelPos[1] - 6} text={cfg.midLabel} color={cfg.midColor}/>
      )}
      </g>
    </svg>
  );
}

function LabelBox({ x, y, text, color }: { x: number; y: number; text: string; color?: string }) {
  const w = text.length * 5.5 + 12;
  return (
    <g>
      <rect x={x} y={y} width={w} height={16} rx="4" fill="#1C1C1E" opacity="0.92"/>
      <text x={x + w/2} y={y + 10.5} fontFamily="Figtree, sans-serif" fontSize="8"
        fill={color ?? '#8E8E93'} textAnchor="middle">{text}</text>
    </g>
  );
}


function BrandLocationPin({ x, y, variant }: { x: number; y: number; variant: 'origin' | 'destination' }) {
  const isOrigin = variant === 'origin';
  return (
    <g transform={`translate(${x - 13} ${y - 33})`}>
      <path
        d="M13 32s10.7-10.3 10.7-19.1A10.7 10.7 0 1 0 2.3 12.9C2.3 21.7 13 32 13 32Z"
        fill={isOrigin ? '#007AFF' : '#1C1C1E'}
        stroke={isOrigin ? '#0D1117' : '#67E8F9'}
        strokeWidth="2"
      />
      <path
        d="M6.8 13h2l1.3-3.4 2.1 6.8 1.7-3.3h2.1"
        fill="none"
        stroke={isOrigin ? '#FFFFFF' : '#67E8F9'}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.1" cy="7.2" r="1.6" fill="#67E8F9" />
    </g>
  );
}
