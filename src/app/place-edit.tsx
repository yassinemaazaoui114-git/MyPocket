import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput } from 'react-native';
import { currencyOf, DECIMAL, fromMilli, toMilli, typeKey } from '@/lib/money';
import { ICONS } from '@/lib/places';
import { savePlace, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Expand, type ViewRef } from '@/ui/expand';
import { IconDrop, IconSelect } from '@/ui/icon-drop';
import { Button, buzz, FONT } from '@/ui/kit';
import { Segmented } from '@/ui/segmented';

/** A new place for money, or a change to one: a name, an icon, a goal if it has one, and whether it counts. */
export default function PlaceEdit() {
  const c = useTheme();
  const s = useStore();
  const { id, from = 'place:new' } = useLocalSearchParams<{ id?: string; from?: string }>();
  const [editing] = useState(() => s.places.find((p) => p.id === id));
  const [name, setName] = useState(editing?.name ?? '');
  const [icon, setIcon] = useState(() => editing?.icon ?? Object.keys(ICONS).find((i) => !s.places.some((p) => p.icon === i)) ?? 'wallet');
  const [way, setWay] = useState<'none' | 'goal'>(editing?.goal ? 'goal' : 'none');
  const [apart, setApart] = useState(editing?.apart ?? false);
  const [typed, setTyped] = useState(() => fromMilli(editing?.goal ?? 0));
  const [drop, setDrop] = useState<'' | 'open' | 'leaving'>('');
  const anchor = useRef<ViewRef>(null);
  const { decimals, symbol } = currencyOf(s.currency);
  const goal = way === 'goal' ? toMilli(typed) : 0;
  const ready = name.trim().length > 0 && (way === 'none' || goal > 0);

  // Phone keyboards differ in which decimal key they show, so both count when the local one is a comma.
  const type = (text: string) =>
    setTyped([...text].reduce((v, ch) => (/\d/.test(ch) ? typeKey(v, ch, decimals) : ch === DECIMAL || (ch === '.' && DECIMAL === ',') ? typeKey(v, '.', decimals) : v), ''));

  const input = [styles.input, { backgroundColor: c.surface, color: c.ink }];
  return (
    <Expand
      from={from}
      title={editing ? `Change ${editing.name}` : 'New'}
      fill={c.bg}
      ink={c.ink}
      cover={!!drop && (() => <IconDrop icon={icon} anchor={anchor} onPick={setIcon} onLeaving={() => setDrop('leaving')} onGone={() => setDrop('')} />)}
    >
      {(close) => (
        <>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.fill} contentContainerStyle={styles.body}>
            <TextInput aria-label="Name" value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={c.muted} selectionColor={c.action} maxLength={24} returnKeyType="done" maxFontSizeMultiplier={1.2} style={input} />
            <IconSelect icon={icon} open={drop === 'open'} anchor={anchor} onPress={() => { Keyboard.dismiss(); setDrop('open'); }} />
            <Segmented label="Goal or no goal" value={way} onChange={setWay} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'none', label: 'No goal' }, { id: 'goal', label: 'Goal' }]} />
            {way === 'goal' && (
              <TextInput aria-label="Goal amount" autoFocus={!editing} value={typed.replace('.', DECIMAL)} onChangeText={type} placeholder={`How much? ${symbol}`} placeholderTextColor={c.muted} selectionColor={c.action} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} returnKeyType="done" maxFontSizeMultiplier={1.2} style={input} />
            )}
            <Segmented label="Counted or not counted" value={apart ? 'apart' : 'counted'} onChange={(v) => setApart(v === 'apart')} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'counted', label: 'Counted' }, { id: 'apart', label: 'Not counted' }]} />
          </ScrollView>
          <Button
            label={editing ? 'Save' : 'Create'}
            disabled={!ready}
            onPress={() => {
              savePlace(editing?.id, { name: name.trim(), icon, goal, apart });
              buzz('done');
              close();
            }}
          />
        </>
      )}
    </Expand>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { gap: 14, paddingTop: 4, paddingBottom: 12 },
  input: { height: 54, borderRadius: 27, paddingHorizontal: 22, fontSize: 17, fontFamily: FONT[600] },
});
