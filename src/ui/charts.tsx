import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { addMonths, daysIn, monthName, monthShort } from '@/lib/dates';
import { compact, type Milli } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { buzz, Tap, Txt, useTween } from './kit';
import { useHidden, useMoney } from './peek';

const H = 128;
const PAD = 8;

/** This month's running total against the month before. The shape says enough; drag it to read a day. */
export function PaceChart({ month, now, before }: { month: string; now: Milli[]; before: Milli[] }) {
  const c = useTheme();
  const money = useMoney();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const days = Math.max(daysIn(month), before.length);
  const top = Math.max(now.at(-1) ?? 0, before.at(-1) ?? 0, 1);
  const day = Math.min(picked ?? now.length, now.length);
  const x = (d: number) => PAD + ((d - 1) / (days - 1)) * (width - PAD * 2);
  const y = (v: number) => PAD + (1 - v / top) * (H - PAD * 2);
  const path = (v: Milli[]) => v.map((n, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)} ${y(n).toFixed(1)}`).join(' ');
  const nowAt = now[day - 1] ?? 0;
  const beforeAt = before[Math.min(day, before.length) - 1] ?? 0;
  const last = monthName(addMonths(month, -1));
  const verdict = !before.length ? '' : nowAt > beforeAt * 1.03 ? `More than ${last}` : nowAt < beforeAt * 0.97 ? `Less than ${last}` : `About the same as ${last}`;

  const pick = (px: number) => {
    const next = Math.max(1, Math.min(now.length, Math.round(((px - PAD) / (width - PAD * 2)) * (days - 1)) + 1));
    if (next !== day) buzz('pick');
    setPicked(next);
  };
  // Sideways reads the chart, up and down still scrolls the page.
  const drag = Gesture.Pan().runOnJS(true).activeOffsetX([-8, 8]).failOffsetY([-12, 12]).onStart((e) => pick(e.x)).onUpdate((e) => pick(e.x)).onEnd(() => setPicked(null));

  return (
    <View style={styles.pace}>
      <Txt color={c.muted} align="center">{picked ? `${monthName(month)} ${day}: ${money(nowAt, { trim: true })}` : verdict}</Txt>
      <GestureDetector gesture={drag}>
        <View accessible role="img" aria-label={`Running total for ${monthName(month)}. ${verdict}`} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: H }}>
          {width > 0 && (
            <Svg width={width} height={H}>
              <Path d={`${path(now)} L${x(now.length)} ${H} L${x(1)} ${H} Z`} fill={c.bar} fillOpacity={0.14} />
              {before.length > 0 && <Path d={path(before)} stroke={c.muted} strokeOpacity={0.75} strokeWidth={2} strokeDasharray={[0.5, 6]} strokeLinecap="round" fill="none" />}
              {picked !== null && <Line x1={x(day)} x2={x(day)} y1={0} y2={H} stroke={c.muted} strokeWidth={1} />}
              <Path d={path(now)} stroke={c.bar} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill="none" />
              <Circle cx={x(day)} cy={y(nowAt)} r={6} fill={c.bar} stroke={c.surface} strokeWidth={2.5} />
            </Svg>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

type Columns = { months: { month: string; value: Milli }[]; selected: string; onPick: (month: string) => void };

/** Six months side by side. Tap one to open it. */
export function MonthColumns({ months, selected, onPick }: Columns) {
  const max = Math.max(...months.map((m) => m.value), 1);
  return (
    <View role="radiogroup" aria-label="Month" style={styles.columns}>
      {months.map((m) => <Column key={m.month} {...m} share={m.value / max} on={m.month === selected} onPick={onPick} />)}
    </View>
  );
}

function Column({ month, value, share, on, onPick }: { month: string; value: Milli; share: number; on: boolean; onPick: (month: string) => void }) {
  const c = useTheme();
  const hidden = useHidden();
  const height = useTween(share, 0, 700) * 104;
  return (
    <Tap role="radio" selected={on} label={monthName(month)} onPress={() => !on && onPick(month)} style={styles.column}>
      <Txt size={12} weight={600} color={c.muted} numberOfLines={1}>{hidden || !value ? '' : compact(value)}</Txt>
      <View style={{ width: 22, height: value ? Math.max(6, height) : 0, borderRadius: 11, backgroundColor: on ? c.bar : c.track }} />
      <Txt size={13} weight={on ? 700 : 500} color={on ? c.ink : c.muted}>{monthShort(month)}</Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  pace: { gap: 8 },
  columns: { flexDirection: 'row', height: 164, paddingVertical: 8 },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 7 },
});
