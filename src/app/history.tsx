import { router } from 'expo-router';
import { ArrowRightLeft } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { dayLabel, monthLabel, monthOf } from '@/lib/dates';
import { labelOf } from '@/lib/places';
import { useStore, type Move, type Place, type State, type Tx } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Expand, useOrigin, type ViewRef } from '@/ui/expand';
import { GUTTER, Tap, Txt } from '@/ui/kit';
import { Money, PeekArea } from '@/ui/peek';
import { PlaceIcon } from '@/ui/place-icon';
import { Segmented } from '@/ui/segmented';

type Show = 'all' | 'in' | 'out';
type Row =
  | { key: string; type: 'month'; month: string; came: number; went: number }
  | { key: string; type: 'day'; day: string }
  | { key: string; type: 'tx'; tx: Tx }
  | { key: string; type: 'move'; move: Move };

/** Everything that happened, newest first, under its month and day. Moves are neither in nor out, so only All has them. */
function rowsOf(s: State, show: Show): Row[] {
  const sums: Record<string, { came: number; went: number }> = {};
  for (const t of s.txs) {
    const sum = (sums[monthOf(t.day)] ??= { came: 0, went: 0 });
    if (t.kind === 'income') sum.came += t.amount;
    else sum.went += t.amount;
  }
  const lines = [
    ...s.txs.filter((t) => show === 'all' || (show === 'in') === (t.kind === 'income')).map((tx) => ({ day: tx.day, at: tx.at, row: { key: `tx:${tx.id}`, type: 'tx', tx } as Row })),
    ...(show === 'all' ? s.moves : []).map((move) => ({ day: move.day, at: move.at, row: { key: `move:${move.id}`, type: 'move', move } as Row })),
  ].sort((a, b) => (a.day === b.day ? b.at - a.at : a.day < b.day ? 1 : -1));
  const rows: Row[] = [];
  let last = '';
  for (const { day, row } of lines) {
    const month = monthOf(day);
    if (month !== monthOf(last)) rows.push({ key: month, type: 'month', month, ...(sums[month] ?? { came: 0, went: 0 }) });
    if (day !== last) rows.push({ key: day, type: 'day', day });
    last = day;
    rows.push(row);
  }
  return rows;
}

export default function HistoryScreen() {
  const c = useTheme();
  const s = useStore();
  const [show, setShow] = useState<Show>('all');
  const rows = useMemo(() => rowsOf(s, show), [s, show]);
  const places = useMemo(() => new Map(s.places.map((p) => [p.id, p])), [s.places]);

  return (
    <Expand from="history" radius={22} title="History" fill={c.bg} ink={c.ink}>
      {() => (
        <PeekArea>
          <Segmented label="Show" value={show} onChange={setShow} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'all', label: 'All' }, { id: 'in', label: 'In' }, { id: 'out', label: 'Out' }]} />
          <FlatList
            key={show}
            data={rows}
            keyExtractor={(r) => r.key}
            initialNumToRender={16}
            showsVerticalScrollIndicator={false}
            style={styles.list}
            contentContainerStyle={styles.body}
            ListEmptyComponent={<Txt color={c.muted} align="center" style={styles.empty}>Nothing yet.</Txt>}
            renderItem={({ item }) => {
              if (item.type === 'month') return <MonthHead month={item.month} came={show === 'out' ? 0 : item.came} went={show === 'in' ? 0 : item.went} />;
              if (item.type === 'day') return <Txt size={13} weight={600} color={c.muted} style={styles.day}>{dayLabel(item.day)}</Txt>;
              if (item.type === 'move') return <MoveRow move={item.move} from={places.get(item.move.from)} to={places.get(item.move.to)} />;
              return <TxRow tx={item.tx} place={places.get(item.tx.place)} />;
            }}
          />
        </PeekArea>
      )}
    </Expand>
  );
}

/** What came in and what went out that month. */
function MonthHead({ month, came, went }: { month: string; came: number; went: number }) {
  const c = useTheme();
  return (
    <View style={styles.month}>
      <Txt role="heading" size={17} weight={700} style={styles.fill}>{monthLabel(month)}</Txt>
      {came > 0 && <Money amount={came} options={{ sign: true }} size={14} weight={600} color={c.muted} />}
      {went > 0 && <Money amount={-went} options={{ sign: true }} size={14} weight={600} color={c.muted} />}
    </View>
  );
}

/** Opens to be changed or deleted. */
function TxRow({ tx, place }: { tx: Tx; place?: Place }) {
  const c = useTheme();
  const ref = useRef<ViewRef>(null);
  const from = `history:${tx.id}`;
  useOrigin(from, ref);
  const income = tx.kind === 'income';
  return (
    <Tap label={`${labelOf(tx)}. Change`} to={0.985} hitSlop={0} onPress={() => router.push({ pathname: '/add', params: { id: tx.id, from } })}>
      <View ref={ref} collapsable={false} style={[styles.row, { backgroundColor: c.surface }]}>
        <PlaceIcon place={place} size={20} color={income ? c.bar : c.muted} />
        <View style={styles.fill}>
          <Txt weight={600} numberOfLines={1}>{labelOf(tx)}</Txt>
          <Txt size={13} color={c.muted} numberOfLines={1}>{place?.name}</Txt>
        </View>
        <Money amount={income ? tx.amount : -tx.amount} options={{ sign: true }} weight={600} color={income ? c.action : c.ink} />
      </View>
    </Tap>
  );
}

function MoveRow({ move, from, to }: { move: Move; from?: Place; to?: Place }) {
  const c = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: c.surface }]}>
      <ArrowRightLeft size={20} color={c.muted} strokeWidth={2} />
      <View style={styles.fill}>
        <Txt weight={600}>Moved</Txt>
        <Txt size={13} color={c.muted} numberOfLines={1}>{from?.name} to {to?.name}</Txt>
      </View>
      <Money amount={move.amount} weight={600} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { flex: 1, marginTop: 8, marginHorizontal: -GUTTER },
  body: { paddingHorizontal: GUTTER, paddingBottom: 16 },
  empty: { paddingVertical: 60 },
  month: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, marginHorizontal: 6 },
  day: { marginTop: 10, marginBottom: 7, marginLeft: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderRadius: 20, paddingHorizontal: 18, marginBottom: 6 },
});
