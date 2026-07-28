// Minimal inline SVG icon set (Lucide-style, 24x24 viewBox)
// All icons accept className and style props.

interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  strokeWidth?: number;
}

const ic = (paths: string, viewBox = '0 0 24 24') =>
  ({ size = 20, className, style, strokeWidth = 1.75 }: IconProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {paths.split('||').map((d, i) => {
        if (d.startsWith('circle:')) {
          const [, rest] = d.split('circle:');
          const parts = rest.split(',').map(Number);
          return <circle key={i} cx={parts[0]} cy={parts[1]} r={parts[2]} />;
        }
        return <path key={i} d={d} />;
      })}
    </svg>
  );

export const IconTarget     = ic('M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0||M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0||M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0');
export const IconBot        = ic('M12 8V4H8||M8 8h8a4 4 0 0 1 4 4v4H4v-4a4 4 0 0 1 4-4Z||circle:9,16,1||circle:15,16,1');
export const IconUsers      = ic('M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3M16 16c1.1 0 2 .9 2 2v1h3v-1c0-2.21-2.24-4-5-4M1 19v-1c0-2.21 1.79-4 4-4h6c2.21 0 4 1.79 4 4v1H1Z||M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z');
export const IconTrophy     = ic('M6 9H3l1 7h2M18 9h3l-1 7h-2M6 9V4h12v5M6 9c0 3.31 2.69 6 6 6s6-2.69 6-6M10 20h4M12 15v5');
export const IconArrowLeft  = ic('M19 12H5M12 19l-7-7 7-7');
export const IconUndo       = ic('M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11');
export const IconRedo       = ic('M15 14l5-5-5-5M19 9H8.5a5.5 5.5 0 0 0 0 11H13');
export const IconX          = ic('M18 6L6 18M6 6l12 12');
export const IconCheck      = ic('M20 6 9 17l-5-5');
export const IconMinus      = ic('M5 12h14');
export const IconPlus       = ic('M12 5v14M5 12h14');
export const IconDelete     = ic('M21 4H8l-7 9 7 9h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM18 9l-6 6M12 9l6 6');
export const IconSwords     = ic('M14.5 17.5 3 6 3 3h3l11.5 11.5M13 19l6-6M2 22l5.5-5.5M19 5l2-2M15 9l4 4-6.5 6.5-4-4');
export const IconDice       = ic('M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z||circle:12,12,1');
export const IconStar       = ic('M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z');
export const IconGrid       = ic('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z');
export const IconCpu        = ic('M9 2H7a2 2 0 0 0-2 2v2M9 22H7a2 2 0 0 0-2-2v-2M15 2h2a2 2 0 0 1 2 2v2M15 22h2a2 2 0 0 1 2-2v-2M2 9v2M2 13v2M22 9v2M22 13v2M6 12h12M12 6v12');
export const IconShield     = ic('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z');
export const IconZap        = ic('M13 2 3 14h9l-1 8 10-12h-9l1-8z');
export const IconChevronDown= ic('M6 9l6 6 6-6');
