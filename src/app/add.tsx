import { Redirect, useLocalSearchParams } from 'expo-router';
import { Repeat, Trash2 } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { addDays, addMonths, dayAndMonth, dayIn, dayLabel, dayNumber, monthOf, nextOn, nth, today, weekdayShort } from '@/lib/dates';
import { fromMilli, toMilli } from '@/lib/money';
import { labelOf } from '@/lib/places';
import { addRepeat, addTx, notify, removeRepeat, removeTx, updateRepeat, updateTx, useStore, type Kind } from '@/lib/store';
import { blockOf } from '@/lib/theme';
import { AmountDisplay, Keypad } from '@/ui/amount';
import { Expand } from '@/ui/expand';
import { Button, buzz, FONT, GUTTER, IconButton, Tap, Txt } from '@/ui/kit';

/** Opens from the middle of the dial (or from a place, or an entry): type the amount, add it, and it closes back. */
export default function Add() {
  const s = useStore();
  const params = useLocalSearchParams<{ id?: string; repeat?: string; place?: string; kind?: Kind; from?: string }>();
  const [editing] = useState(() => s.txs.find((t) => t.id === params.id));
  const [repeat] = useState(() => s.repeats.find((r) => r.id === params.repeat));
  const old = editing ?? repeat;
  const kind: Kind = old?.kind ?? params.kind ?? 'expense';
  const income = kind === 'income';
  const [chosen, setChosen] = useState(old?.place ?? params.place);
  const place = s.places.find((p) => p.id === chosen);
  const [typed, setTyped] = useState(() => fromMilli(old?.amount ?? 0));
  const [note, setNote] = useState(old?.note ?? '');
  const [day, setDay] = useState(editing?.day ?? today());
  const [monthly, setMonthly] = useState(!!repeat);
  const [dom, setDom] = useState(repeat?.dom ?? dayNumber(today()));
  const [picking, setPicking] = useState(false);
  const [shake, setShake] = useState(0);

  const { fill, ink } = blockOf(place);
  const soft = `${ink}1C`;
  if (!place) return <Redirect href="/" />;

  const now = today();
  // With a changed day, a month that already came up never comes up again.
  const start = !repeat ? nextOn(dom, now) : dom === repeat.dom ? repeat.next : monthOf(repeat.next) === monthOf(now) ? nextOn(dom, now) : dayIn(addMonths(monthOf(now), 1), dom);
  const when = monthly ? `On the ${nth(dom)}` : dayLabel(day);
  const label = old ? 'Save' : !monthly ? (income ? 'Add money' : 'Add') : start === now ? 'Add today and every month' : `Start on ${dayAndMonth(start)}`;

  return (
    <Expand
      from={params.from ?? (editing ? `tx:${editing.id}` : 'dial')}
      radius={old ? 20 : params.from ? 25 : 58}
      title={income ? `Into ${place.name}` : `Spent from ${place.name}`}
      fill={fill}
      ink={ink}
      action={!!old && ((close) => repeat ? (
        <Tap label="Stop" onPress={() => close(() => notify(`${labelOf(repeat)} stopped`, removeRepeat(repeat.id)))} style={styles.stop}><Txt size={16} weight={700} color={ink}>Stop</Txt></Tap>
      ) : editing && (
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
          if (monthly) {
            const plan = { kind, amount, place: place.id, note: note.trim(), dom, next: start };
            const name = labelOf(plan);
            if (repeat) {
              updateRepeat(repeat.id, plan);
              return close(() => notify(`${name}: next on ${dayAndMonth(start)}`));
            }
            const undo = addRepeat(plan);
            return close(() => notify(start === now ? `${name} added, every month` : `${name} starts on ${dayAndMonth(start)}`, undo));
          }
          const tx = addTx({ ...entry, category: '' });
          close(() => notify(income ? `Added to ${place.name}` : `Taken from ${place.name}`, () => void removeTx(tx.id)));
        };
        const noteBox = (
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
        );
        return (
          <>
            <View style={styles.amount}><AmountDisplay typed={typed} shake={shake} label="Amount" ink={ink} plus={income} /></View>
            {!!old && s.places.length > 1 && (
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
                {monthly ? <MonthDays dom={dom} ink={ink} fill={fill} soft={soft} onPick={(next) => { buzz('pick'); setDom(next); setPicking(false); }} /> : <DayStrip day={day} ink={ink} fill={fill} soft={soft} onPick={(next) => { buzz('pick'); setDay(next); setPicking(false); }} />}
              </Animated.View>
            )}
            <View style={styles.details}>
              <Tap label={`Date: ${when}. Change`} onPress={() => setPicking(!picking)} style={[styles.chip, { backgroundColor: soft }]}>
                <Txt weight={600} color={ink}>{when}</Txt>
              </Tap>
              {!old && (
                <Tap
                  role="switch"
                  selected={monthly}
                  label="Every month"
                  onPress={() => { buzz('pick'); setMonthly(!monthly); setDom(dayNumber(day)); setPicking(false); }}
                  style={[styles.chip, styles.monthly, { backgroundColor: monthly ? ink : soft }]}
                >
                  <Repeat size={17} color={monthly ? fill : ink} strokeWidth={2.2} />
                  <Txt weight={600} color={monthly ? fill : ink}>Every month</Txt>
                </Tap>
              )}
              {!!old && noteBox}
            </View>
            {!old && <View style={styles.details}>{noteBox}</View>}
            <Keypad value={typed} ink={ink} onChange={setTyped} />
            <View style={styles.button}><Button label={label} fill={ink} ink={fill} onPress={save} /></View>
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

/** The days of any month, opened at the chosen one. */
function MonthDays({ dom, ink, fill, soft, onPick }: { dom: number; ink: string; fill: string; soft: string; onPick: (dom: number) => void }) {
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => strip.current?.scrollTo({ x: Math.max(0, (dom - 1) * 58 - 140), animated: false })} style={styles.strip} contentContainerStyle={styles.stripRow}>
      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
        const on = d === dom;
        return (
          <Tap key={d} role="radio" selected={on} label={`On the ${nth(d)}`} onPress={() => onPick(d)} style={[styles.day, { backgroundColor: on ? ink : soft }]}>
            <Txt size={16} weight={700} color={on ? fill : ink}>{d}</Txt>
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
  monthly: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stop: { height: 44, justifyContent: 'center', paddingHorizontal: 10 },
  note: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: FONT[500] },
  button: { marginTop: 10 },
});
