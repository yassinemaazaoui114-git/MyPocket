import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, interpolate, LinearTransition, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { addMonths, dayLabel, dayNumber, daysIn, monthLabel, monthOf, today } from '@/lib/dates';
import { labelOf } from '@/lib/places';
import { byPlace, newestFirst, notify, removeTx, runningTotal, spentIn, useStore, type Tx } from '@/lib/store';
import { CORNER, useTheme } from '@/lib/theme';
import { MonthColumns, PaceChart } from '@/ui/charts';
import { useOrigin, type ViewRef } from '@/ui/expand';
import { buzz, COLUMN, GUTTER, IconButton, Meter, SNAP, Tap, Txt } from '@/ui/kit';
import { Money, useHidden } from '@/ui/peek';
import { PlaceIcon } from '@/ui/place-icon';
import { DOCK } from '@/ui/screen';
import { Segmented } from '@/ui/segmented';

type View3 = 'where' | 'entries' | 'months';

export default function Month() {
  const c = useTheme();
  const s = useStore();
  const insets = useSafeAreaInsets();
  const thisMonth = monthOf(today());
  const [month, setMonth] = useState(thisMonth);
  const [view, setView] = useState<View3>('where');
  const first = monthOf(s.txs.reduce((min, t) => (t.day < min ? t.day : min), today()));
  const current = month === thisMonth;
  const previous = addMonths(month, -1);
  const spent = spentIn(s, month);
  const before = spentIn(s, previous) > 0 ? runningTotal(s, previous, daysIn(previous)) : [];
  const now = runningTotal(s, month, current ? dayNumber(today()) : daysIn(month));

  const go = (next: string) => {
    buzz('pick');
    setMonth(next);
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + DOCK + 28 }}>
      <View style={[styles.hero, { backgroundColor: c.surface, paddingTop: insets.top + 6 }]}>
        <View style={styles.column}>
          <View style={styles.head}>
            <IconButton icon={ChevronLeft} label="Earlier month" onPress={() => go(addMonths(month, -1))} disabled={month <= first} />
            <Txt role="heading" size={18} weight={700} align="center" style={styles.fill}>{monthLabel(month)}</Txt>
            <IconButton icon={ChevronRight} label="Later month" onPress={() => go(addMonths(month, 1))} disabled={current} />
          </View>
          <View style={styles.total}><Money amount={spent} size={32} weight={700} tabular={false} /></View>
          {spent > 0 && <PaceChart key={month} month={month} now={now} before={before} />}
        </View>
      </View>

      <View style={[styles.column, styles.body]}>
        {s.txs.length === 0 ? <Txt color={c.muted} align="center" style={styles.empty}>Nothing yet. Tap the plus to add something.</Txt> : (
          <>
            <Segmented label="Show" value={view} onChange={setView} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'where', label: 'Where' }, { id: 'entries', label: 'Entries' }, { id: 'months', label: 'Months' }]} />
            <Animated.View key={view + month} entering={FadeIn.duration(200)}>
              {view === 'where' && <Where month={month} />}
              {view === 'entries' && <Entries month={month} />}
              {view === 'months' && <Months month={month} onPick={go} />}
            </Animated.View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Where({ month }: { month: string }) {
  const c = useTheme();
  const s = useStore();
  const hidden = useHidden();
  const sums = byPlace(s, month);
  const rows = s.places.filter((e) => sums[e.id]).sort((a, b) => sums[b.id] - sums[a.id]);
  const most = rows.length ? sums[rows[0].id] : 1;
  if (!rows.length) return <Txt color={c.muted} align="center" style={styles.empty}>No spending this month.</Txt>;
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      {rows.map((r) => {
        return (
          <View key={r.id} style={styles.where}>
            <PlaceIcon place={r} size={20} color={c.muted} strokeWidth={2} />
            <View style={styles.whereBody}>
              <View style={styles.line}>
                <Txt weight={600} numberOfLines={1} style={styles.fill}>{r.name}</Txt>
                {!hidden && <Money amount={sums[r.id]} weight={600} />}
              </View>
              <Meter share={sums[r.id] / most} fill={c.bar} track={c.track} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Months({ month, onPick }: { month: string; onPick: (month: string) => void }) {
  const c = useTheme();
  const s = useStore();
  const thisMonth = monthOf(today());
  const last = addMonths(month, 2) < thisMonth ? addMonths(month, 2) : thisMonth;
  const months = Array.from({ length: 6 }, (_, i) => addMonths(last, i - 5)).map((m) => ({ month: m, value: spentIn(s, m) }));
  return <View style={[styles.card, { backgroundColor: c.surface }]}><MonthColumns months={months} selected={month} onPick={onPick} /></View>;
}

function Entries({ month }: { month: string }) {
  const c = useTheme();
  const s = useStore();
  const entries = newestFirst(s.txs.filter((t) => monthOf(t.day) === month));
  if (!entries.length) return <Txt color={c.muted} align="center" style={styles.empty}>Nothing this month.</Txt>;
  return (
    <View>
      {entries.map((t, i) => (
        <View key={t.id}>
          {entries[i - 1]?.day !== t.day && <Txt size={13} weight={600} color={c.muted} style={styles.day}>{dayLabel(t.day)}</Txt>}
          <Entry tx={t} />
        </View>
      ))}
    </View>
  );
}

const AWAY = 96;

/** Tap to change it. Swipe either way to delete it. */
function Entry({ tx }: { tx: Tx }) {
  const c = useTheme();
  const ref = useRef<ViewRef>(null);
  useOrigin(`tx:${tx.id}`, ref);
  const x = useSharedValue(0);
  const pulled = useSharedValue(false);
  const { places } = useStore();
  const label = labelOf(tx);

  const gone = () => notify(`${label} deleted`, removeTx(tx.id));
  const ready = () => buzz('pick');
  const swipe = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-10, 10])
    .onBegin(() => {
      pulled.value = false;
    })
    .onStart(() => {
      pulled.value = true;
    })
    .onChange((e) => {
      if (Math.abs(x.value) < AWAY && Math.abs(e.translationX) >= AWAY) scheduleOnRN(ready);
      x.value = e.translationX;
    })
    .onEnd((e) => {
      const away = Math.abs(x.value) > AWAY || (Math.abs(e.velocityX) > 900 && Math.abs(x.value) > 30);
      if (away) x.value = withTiming(Math.sign(x.value) * 600, { duration: 200 }, () => scheduleOnRN(gone));
      else x.value = withSpring(0, { ...SNAP, velocity: e.velocityX });
    });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const bin = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(x.value), [10, AWAY], [0, 1], 'clamp'), transform: [{ scale: interpolate(Math.abs(x.value), [10, AWAY], [0.7, 1], 'clamp') }] }));
  return (
    <Animated.View layout={LinearTransition.duration(200)} style={styles.entryPlace}>
      <View style={styles.bins}>
        <Animated.View style={bin}><Trash2 size={20} color={c.over} /></Animated.View>
        <Animated.View style={bin}><Trash2 size={20} color={c.over} /></Animated.View>
      </View>
      <GestureDetector gesture={swipe}>
        <Animated.View style={row}>
          <Tap label={`${label}. Change`} to={0.985} hitSlop={0} onPress={() => !pulled.get() && router.push({ pathname: '/add', params: { id: tx.id } })}>
            <View ref={ref} collapsable={false} style={[styles.entry, { backgroundColor: c.surface }]}>
              <PlaceIcon place={places.find((p) => p.id === tx.place)} size={20} color={tx.kind === 'income' ? c.bar : c.muted} strokeWidth={2} />
              <Txt weight={600} numberOfLines={1} style={styles.fill}>{label}</Txt>
              <Money amount={tx.kind === 'income' ? tx.amount : -tx.amount} options={{ sign: true }} weight={600} color={tx.kind === 'income' ? c.action : c.ink} />
            </View>
          </Tap>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { borderBottomLeftRadius: 34, borderBottomRightRadius: 34, paddingBottom: 18 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginHorizontal: -10 },
  total: { alignItems: 'center', marginBottom: 8 },
  body: { paddingTop: 18, gap: 12 },
  empty: { paddingVertical: 34 },
  card: { borderRadius: CORNER, paddingHorizontal: 18, paddingVertical: 8 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  whereBody: { flex: 1, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center' },
  day: { marginTop: 12, marginBottom: 7, marginLeft: 6 },
  entryPlace: { marginBottom: 6 },
  bins: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, borderRadius: 20, paddingHorizontal: 18 },
});
