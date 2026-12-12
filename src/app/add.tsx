import { Redirect, useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { addDays, dayLabel, dayNumber, today, weekdayShort } from '@/lib/dates';
import { fromMilli, toMilli } from '@/lib/money';
import { labelOf } from '@/lib/places';
import { addTx, notify, removeTx, updateTx, useStore, type Kind } from '@/lib/store';
import { blockOf } from '@/lib/theme';
import { AmountDisplay, Keypad } from '@/ui/amount';
import { Expand } from '@/ui/expand';
import { Button, buzz, FONT, GUTTER, IconButton, Tap, Txt } from '@/ui/kit';

/** Opens from the middle of the dial (or from a place, or an entry): type the amount, add it, and it closes back. */
export default function Add() {
  const s = useStore();
  const params = useLocalSearchParams<{ id?: string; place?: string; kind?: Kind; from?: string }>();
  const [editing] = useState(() => s.txs.find((t) => t.id === params.id));
  const kind: Kind = editing?.kind ?? params.kind ?? 'expense';
  const income = kind === 'income';
  const [chosen, setChosen] = useState(editing?.place ?? params.place);
  const place = s.places.find((p) => p.id === chosen);
  const [typed, setTyped] = useState(() => fromMilli(editing?.amount ?? 0));
  const [note, setNote] = useState(editing?.note ?? '');
  const [day, setDay] = useState(editing?.day ?? today());
  const [picking, setPicking] = useState(false);
  const [shake, setShake] = useState(0);

  const { fill, ink } = blockOf(place);
  const soft = `${ink}1C`;
  if (!place) return <Redirect href="/" />;

  return (
    <Expand
      from={params.from ?? (editing ? `tx:${editing.id}` : 'dial')}
      radius={editing ? 20 : params.from ? 25 : 58}
      title={income ? `Into ${place.name}` : `Spent from ${place.name}`}
      fill={fill}
      ink={ink}
      action={!!editing && ((close) => (
        <IconButton icon={Trash2} label="Delete" color={ink} onPress={() => close(() => notify(`${labelOf(editing)} deleted`, removeTx(editing.id)))} />
      ))}
    >
      {(close) => {
        const save = () => {
          const amount = toMilli(typed);
          if (!amount) {
            buzz('no');
            return setShake((n) => n + 1);
          }
          const entry = { kind, amount, place: place.id, note: note.trim(), day };
          buzz('done');
          if (editing) {
            updateTx(editing.id, entry);
            return close();
          }
          const tx = addTx({ ...entry, category: '' });
          close(() => notify(income ? `Added to ${place.name}` : `Taken from ${place.name}`, () => void removeTx(tx.id)));
        };
        return (
          <>
            <View style={styles.amount}><AmountDisplay typed={typed} shake={shake} label="Amount" ink={ink} plus={income} /></View>
            {!!editing && s.places.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripRow}>
                {s.places.map((x) => {
                  const on = x.id === place.id;
                  return (
                    <Tap key={x.id} role="radio" selected={on} label={x.name} onPress={() => { buzz('pick'); setChosen(x.id); }} style={[styles.chip, { backgroundColor: on ? ink : soft }]}>
                      <Txt weight={600} color={on ? fill : ink}>{x.name}</Txt>
                    </Tap>
                  );
                })}
              </ScrollView>
            )}
            {picking && (
              <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOut.duration(90)}>
                <DayStrip day={day} ink={ink} fill={fill} soft={soft} onPick={(next) => { buzz('pick'); setDay(next); setPicking(false); }} />
              </Animated.View>
            )}
            <View style={styles.details}>
              <Tap label={`Date: ${dayLabel(day)}. Change`} onPress={() => setPicking(!picking)} style={[styles.chip, { backgroundColor: soft }]}>
                <Txt weight={600} color={ink}>{dayLabel(day)}</Txt>
              </Tap>
              <TextInput
                aria-label="Note"
                value={note}
                onChangeText={setNote}
                placeholder={income ? 'From where?' : 'What for?'}
                placeholderTextColor={`${ink}BF`}
                selectionColor={ink}
                maxLength={40}
                returnKeyType="done"
                maxFontSizeMultiplier={1.2}
                style={[styles.chip, styles.note, { backgroundColor: soft, color: ink }]}
              />
            </View>
            <Keypad value={typed} ink={ink} onChange={setTyped} />
            <View style={styles.button}><Button label={editing ? 'Save' : income ? 'Add money' : 'Add'} fill={ink} ink={fill} onPress={save} /></View>
          </>
        );
      }}
    </Expand>
  );
}

/** The last 60 days, newest first, so recent ones need no scrolling. */
function DayStrip({ day, ink, fill, soft, onPick }: { day: string; ink: string; fill: string; soft: string; onPick: (day: string) => void }) {
  const now = today();
  const days = Array.from({ length: 60 }, (_, i) => addDays(now, -i));
  if (!days.includes(day)) days.unshift(day);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripRow}>
      {days.map((d) => {
        const on = d === day;
        return (
          <Tap key={d} role="radio" selected={on} label={dayLabel(d)} onPress={() => onPick(d)} style={[styles.day, { backgroundColor: on ? ink : soft }]}>
            <Txt size={11} weight={600} color={on ? fill : ink}>{weekdayShort(d)}</Txt>
            <Txt size={16} weight={700} color={on ? fill : ink}>{dayNumber(d)}</Txt>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  amount: { flex: 1, minHeight: 70, justifyContent: 'center' },
  strip: { flexGrow: 0, marginHorizontal: -GUTTER, marginBottom: 8 },
  stripRow: { gap: 8, paddingHorizontal: GUTTER },
  chip: { height: 46, borderRadius: 23, justifyContent: 'center', paddingHorizontal: 17 },
  day: { width: 50, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  details: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  note: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: FONT[500] },
  button: { marginTop: 10 },
});
