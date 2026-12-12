import Svg, { Path } from 'react-native-svg';

/** How far a wave's crest rises above its flat side. */
export const CREST = 90;

type Props = { width: number; height: number; fill: string; /** Which side is high. */ lean?: 'left' | 'right'; /** Fine contour lines that follow the edge. */ lines?: string };

/** A full-width hill: one long curve along the top, solid below. */
export function Wave({ width: w, height: h, fill, lean = 'left', lines }: Props) {
  const [a, b] = lean === 'left' ? [0.1, 1] : [1, 0.15];
  const edge = (dy: number) => {
    const l = CREST * a + dy;
    const r = CREST * b + dy;
    return `M0 ${l} C${w * 0.35} ${l - CREST * 0.55 * (lean === 'left' ? -0.2 : 1)}, ${w * 0.65} ${r - CREST * 0.55 * (lean === 'left' ? 1 : -0.2)}, ${w} ${r}`;
  };
  return (
    <Svg width={w} height={h}>
      <Path d={`${edge(0)} V${h} H0 Z`} fill={fill} />
      {lines && Array.from({ length: 13 }, (_, i) => <Path key={i} d={edge(14 + i * 13 + i * i * 0.5)} stroke={lines} strokeOpacity={0.32 - i * 0.022} strokeWidth={1.1} fill="none" />)}
    </Svg>
  );
}
