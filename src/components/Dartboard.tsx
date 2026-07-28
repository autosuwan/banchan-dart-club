import type { DartSection } from '../types/game';

// ... (keep the math logic unchanged)
const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const SECTOR_ANGLE = 360 / 20;

const R_INNER_BULL = 12;
const R_OUTER_BULL = 32;
const R_TRIPLE_INNER = 100;
const R_TRIPLE_OUTER = 117;
const R_DOUBLE_INNER = 162;
const R_DOUBLE_OUTER = 180;
const R_WIRE_OUTER = 190;
const CX = 200;
const CY = 200;

const COLORS = {
  singleBlack: 'var(--color-dart-black)',
  singleCream: 'var(--color-dart-cream)',
  doubleRed: 'var(--color-danger-strong)',
  doubleGreen: 'var(--color-dart-green)',
  tripleRed: 'var(--color-danger-strong)',
  tripleGreen: 'var(--color-dart-green)',
  innerBull: 'var(--color-danger-strong)',
  outerBull: 'var(--color-dart-green)',
  wire: 'var(--color-dart-wire)',
  bg: 'var(--color-background)',
  highlight: 'color-mix(in srgb, var(--color-primary) 50%, transparent)',
};

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r1: number, r2: number, startAngle: number, endAngle: number) {
  const s1 = polar(cx, cy, r1, startAngle);
  const e1 = polar(cx, cy, r1, endAngle);
  const s2 = polar(cx, cy, r2, startAngle);
  const e2 = polar(cx, cy, r2, endAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${s1.x} ${s1.y} A ${r1} ${r1} 0 ${large} 1 ${e1.x} ${e1.y} L ${e2.x} ${e2.y} A ${r2} ${r2} 0 ${large} 0 ${s2.x} ${s2.y} Z`;
}

interface DartboardProps {
  onThrow: (section: DartSection) => void;
  dartsThisTurn?: number;
  disabled?: boolean;
}

export default function Dartboard({ onThrow, dartsThisTurn = 0, disabled = false }: DartboardProps) {
  const segments: React.ReactElement[] = [];

  SECTORS.forEach((value, idx) => {
    const startAngle = idx * SECTOR_ANGLE - SECTOR_ANGLE / 2;
    const endAngle = startAngle + SECTOR_ANGLE;
    const isEven = idx % 2 === 0;

    const buildSegment = (r1: number, r2: number, type: any, color: string) => (
      <path
        key={`${type}-${value}`}
        d={arcPath(CX, CY, r1, r2, startAngle, endAngle)}
        fill={color}
        className={disabled ? '' : 'cursor-pointer'}
        onClick={() => !disabled && onThrow({ type, value })}
        onMouseEnter={(e) => !disabled && ((e.target as SVGPathElement).style.fill = COLORS.highlight)}
        onMouseLeave={(e) => !disabled && ((e.target as SVGPathElement).style.fill = color)}
        style={{ transition: 'fill 0.1s' }}
      />
    );

    segments.push(buildSegment(R_OUTER_BULL, R_TRIPLE_INNER, 'Single', isEven ? COLORS.singleBlack : COLORS.singleCream));
    segments.push(buildSegment(R_TRIPLE_INNER, R_TRIPLE_OUTER, 'Triple', isEven ? COLORS.tripleRed : COLORS.tripleGreen));
    segments.push(buildSegment(R_TRIPLE_OUTER, R_DOUBLE_INNER, 'Single', isEven ? COLORS.singleBlack : COLORS.singleCream));
    segments.push(buildSegment(R_DOUBLE_INNER, R_DOUBLE_OUTER, 'Double', isEven ? COLORS.doubleRed : COLORS.doubleGreen));

    const midAngle = startAngle + SECTOR_ANGLE / 2;
    const labelPos = polar(CX, CY, R_DOUBLE_OUTER + 10, midAngle);
    segments.push(
      <text
        key={`label-${value}`} x={labelPos.x} y={labelPos.y}
        textAnchor="middle" dominantBaseline="central"
        fontSize="12" fontFamily="var(--font-ui)" fill="var(--color-text)"
        style={{ pointerEvents: 'none' }}
      >
        {value}
      </text>
    );
  });

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[360px] mx-auto">
      <div className="flex gap-3 h-6 items-center">
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-3 h-3 rounded-full transition-smooth"
            style={{ background: i < dartsThisTurn ? 'var(--color-primary)' : 'var(--color-border)' }} />
        ))}
      </div>

      <div className={`w-full ${disabled ? 'opacity-50 grayscale' : ''}`}>
        <svg viewBox="0 0 400 400" className="w-full h-auto block">
          <circle cx={CX} cy={CY} r={R_WIRE_OUTER} fill={COLORS.bg} />
          {segments}
          <circle cx={CX} cy={CY} r={R_OUTER_BULL} fill={COLORS.outerBull} onClick={() => !disabled && onThrow({ type: 'OuterBull' })} className={disabled ? '' : 'cursor-pointer'} onMouseEnter={(e) => !disabled && ((e.target as SVGCircleElement).style.fill = COLORS.highlight)} onMouseLeave={(e) => !disabled && ((e.target as SVGCircleElement).style.fill = COLORS.outerBull)} style={{ transition: 'fill 0.1s' }} />
          <circle cx={CX} cy={CY} r={R_INNER_BULL} fill={COLORS.innerBull} onClick={() => !disabled && onThrow({ type: 'InnerBull' })} className={disabled ? '' : 'cursor-pointer'} onMouseEnter={(e) => !disabled && ((e.target as SVGCircleElement).style.fill = COLORS.highlight)} onMouseLeave={(e) => !disabled && ((e.target as SVGCircleElement).style.fill = COLORS.innerBull)} style={{ transition: 'fill 0.1s' }} />
          
          <circle cx={CX} cy={CY} r={R_WIRE_OUTER} fill="none" stroke={COLORS.wire} strokeWidth="3" />
          <circle cx={CX} cy={CY} r={R_DOUBLE_OUTER} fill="none" stroke={COLORS.wire} strokeWidth="1.5" />
          <circle cx={CX} cy={CY} r={R_DOUBLE_INNER} fill="none" stroke={COLORS.wire} strokeWidth="1" />
          <circle cx={CX} cy={CY} r={R_TRIPLE_OUTER} fill="none" stroke={COLORS.wire} strokeWidth="1" />
          <circle cx={CX} cy={CY} r={R_TRIPLE_INNER} fill="none" stroke={COLORS.wire} strokeWidth="1" />
          <circle cx={CX} cy={CY} r={R_OUTER_BULL} fill="none" stroke={COLORS.wire} strokeWidth="1" />
        </svg>
      </div>

      <button
        onClick={() => !disabled && onThrow({ type: 'Miss' })}
        disabled={disabled}
        className="w-full rounded-lg font-semibold text-sm transition-smooth active:scale-95 disabled:opacity-30 border border-border text-muted hover:text-white hover:border-muted"
        style={{ height: '44px' }}
      >
        MISS (0)
      </button>
    </div>
  );
}
