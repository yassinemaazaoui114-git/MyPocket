import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pencil, Repeat as RepeatIcon, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { dayLabel } from '@/lib/dates';
import { labelOf } from '@/lib/places';
import { heldIn, notify, removePlace, useStore, type Place, type Repeat, type State } from '@/lib/store';
import { blockOf } from '@/lib/theme';
import { Expand, useOrigin, type ViewRef } from '@/ui/expand';
import { Button, buzz, GUTTER, IconButton, Meter, Tap, Txt } from '@/ui/kit';
import { Money, PeekArea } from '@/ui/peek';

const WHITE = '#FFFFFF';
const INK = '#172437';

type Line = { id: string; label: string; amount: number; day: string; at: number; tx?: boolean };

/** Entries and moves together, newest first. */
function linesOf(s: State, place: Place): Line[] {
  const name = (id: string) => s.places.find((p) => p.id === id)?.name ?? '';
  const lines: Line[] = [
    ...s.txs.filter((t) => t.place === place.id).map((t) => ({ id: t.id, label: labelOf(t), amount: t.kind === 'income' ? t.amount : -t.amount, day: t.day, at: t.at, tx: true })),
    ...s.moves.filter((m) => m.from === place.id || m.to === place.id).map((m) => {
      const came = m.to === place.id;
      return { id: m.id, label: came ? `From ${name(m.from)}` : `To ${name(m.to)}`, amount: came ? m.amount : -m.amount, day: m.day, at: m.at };
    }),
  ];
  return lines.sort((a, b) => (a.day === b.day ? b.at - a.at : a.day < b.day ? 1 : -1));
}

/** What one place holds, what happened in it, and everything you can do with it. */
export default function PlaceScreen() {
  const s = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const place = s.places.find((p) => p.id === id);
  const [asking, setAsking] = useState(false);
  const [most, setMost] = useState(40);
  const pencil = useRef<ViewRef>(null);
  useOrigin('place-pencil', pencil);
  if (!place) return <Redirect href="/" />;

  const { fill, ink } = blockOf(place);
  const others = s.places.filter((p) => p.id !== place.id);
  const lines = linesOf(s, place);
  const repeats = s.repeats.filter((r) => r.place === place.id).sort((a, b) => (a.next < b.next ? -1 : 1));
  const used = lines.length > 0 || place.start !== 0 || repeats.length > 0 || s.waiting.some((d) => d.place === place.id);

  return (
    <Expand
      from={`place:${place.id}`}
      title={place.name}
      fill={fill}
      ink={ink}
      action={(close) => (
        <>
          <IconButton
            icon={Trash2}
            label={`Delete ${place.name}`}
            color={ink}
            onPress={() => {
              if (used) {
                buzz('no');
                setAsking(!asking);
              } else close(() => notify(`${place.name} deleted`, removePlace(place.id, null)));
            }}
          />
          <View ref={pencil} collapsable={false}><IconButton icon={Pencil} label={`Change ${place.name}`} color={ink} onPress={() => router.push({ pathname: '/place-edit', params: { id: place.id, from: 'place-pencil' } })} /></View>
        </>
      )}
    >
      {(close) => {
        const drop = (heir: string | null) => close(() => notify(`${place.name} deleted`, removePlace(place.id, heir)));
        return (
          <PeekArea>
            <View style={styles.held}>
              <Money amount={heldIn(s, place)} size={36} weight={700} color={ink} align="center" tabular={false} />
              {place.goal > 0 && (
                <>
                  <View style={styles.goal}><Txt color={ink}>of </Txt><Money amount={place.goal} options={{ trim: true }} color={ink} /></View>
                  <Meter share={heldIn(s, place) / place.goal} fill={ink} track={`${ink}2E`} />
                </>
              )}
            </View>
            {asking ? (
              <Animated.View entering={FadeInDown.duration(180)} style={styles.ask}>
                <Txt size={16} weight={700} color={ink} align="center">{others.length ? 'Where should its money and history go?' : 'Its money and history will be deleted too.'}</Txt>
                <View style={styles.chips}>
                  {others.map((p) => (
                    <Tap key={p.id} label={`Move everything to ${p.name}, then delete`} onPress={() => drop(p.id)} style={[styles.chip, { backgroundColor: ink }]}>
                      <Txt weight={700} color={fill} numberOfLines={1}>{p.name}</Txt>
                    </Tap>
                  ))}
                  {!others.length && <Tap label={`Delete ${place.name}`} onPress={() => drop(null)} style={[styles.chip, { backgroundColor: ink }]}><Txt weight={700} color={fill}>Delete</Txt></Tap>}
                  <Tap label="Keep it" onPress={() => setAsking(false)} style={[styles.chip, { backgroundColor: `${ink}24` }]}><Txt weight={700} color={ink}>Keep it</Txt></Tap>
                </View>
              </Animated.View>
            ) : (
              <View style={styles.acts}>
                <Act name="in" label="Money in" place={place.id} />
                <Act name="out" label="Spent" place={place.id} />
                {others.length > 0 && <Act name="move" label="Move" place={place.id} />}
              </View>
            )}
            <ScrollView showsVerticalScrollIndicator={false} style={styles.list} contentContainerStyle={styles.listBody}>
              {repeats.length > 0 && <Txt size={13} weight={600} color={ink} style={styles.part}>Every month</Txt>}
              {repeats.map((r) => <RepeatRow key={r.id} repeat={r} ink={ink} />)}
              {repeats.length > 0 && lines.length > 0 && <Txt size={13} weight={600} color={ink} style={styles.part}>So far</Txt>}
              {lines.slice(0, most).map((l) => <Row key={l.id} line={l} ink={ink} />)}
              {lines.length > most && <Button label="Show more" fill={`${ink}1C`} ink={ink} onPress={() => setMost(most + 100)} />}
              {lines.length <= most && place.start !== 0 && (
                <View style={styles.row}>
                  <Txt weight={600} color={ink} style={styles.fill}>Starting balance</Txt>
                  <Money amount={place.start} weight={600} color={ink} />
                </View>
              )}
            </ScrollView>
          </PeekArea>
        );
      }}
    </Expand>
  );
}

function Act({ name, label, place }: { name: 'in' | 'out' | 'move'; label: string; place: string }) {
  const ref = useRef<ViewRef>(null);
  const from = `place-${name}`;
  useOrigin(from, ref);
  const open = () => (name === 'move' ? router.push({ pathname: '/move', params: { id: place } }) : router.push({ pathname: '/add', params: { place, kind: name === 'in' ? 'income' : 'expense', from } }));
  return (
    <View ref={ref} collapsable={false} style={styles.fill}>
      <Tap label={label} onPress={open} style={styles.act}><Txt weight={700} color={INK}>{label}</Txt></Tap>
    </View>
  );
}

/** An entry opens to be changed. A move is only shown. */
function Row({ line, ink }: { line: Line; ink: string }) {
  const ref = useRef<ViewRef>(null);
  const from = `place-tx:${line.id}`;
  useOrigin(from, ref);
  const body = (
    <View ref={ref} collapsable={false} style={styles.row}>
      <View style={styles.fill}>
        <Txt weight={600} color={ink} numberOfLines={1}>{line.label}</Txt>
        <Txt size={13} color={ink}>{dayLabel(line.day)}</Txt>
      </View>
      <Money amount={line.amount} options={{ sign: true }} weight={600} color={ink} />
    </View>
  );
  return line.tx ? <Tap label={`${line.label}. Change`} to={0.985} hitSlop={0} onPress={() => router.push({ pathname: '/add', params: { id: line.id, from } })}>{body}</Tap> : body;
}

/** Shows the next day it comes up. Opens to be changed or stopped. */
function RepeatRow({ repeat, ink }: { repeat: Repeat; ink: string }) {
  const ref = useRef<ViewRef>(null);
  const from = `repeat:${repeat.id}`;
  useOrigin(from, ref);
  return (
    <Tap label={`${labelOf(repeat)}, every month. Change`} to={0.985} hitSlop={0} onPress={() => router.push({ pathname: '/add', params: { repeat: repeat.id, from } })}>
      <View ref={ref} collapsable={false} style={styles.row}>
        <RepeatIcon size={18} color={ink} strokeWidth={2} />
        <View style={styles.fill}>
          <Txt weight={600} color={ink} numberOfLines={1}>{labelOf(repeat)}</Txt>
          <Txt size={13} color={ink}>{dayLabel(repeat.next)}</Txt>
        </View>
        <Money amount={repeat.kind === 'income' ? repeat.amount : -repeat.amount} options={{ sign: true }} weight={600} color={ink} />
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  held: { paddingTop: 18, paddingBottom: 22, gap: 4 },
  goal: { flexDirection: 'row', justifyContent: 'center', marginBottom: 12 },
  acts: { flexDirection: 'row', gap: 8 },
  act: { height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: WHITE },
  ask: { gap: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: { minHeight: 46, borderRadius: 23, justifyContent: 'center', paddingHorizontal: 18 },
  list: { flex: 1, marginTop: 14, marginHorizontal: -GUTTER },
  listBody: { paddingHorizontal: GUTTER, paddingBottom: 12 },
  part: { marginTop: 8, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 },
});
