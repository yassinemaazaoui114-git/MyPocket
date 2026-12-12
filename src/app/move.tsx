import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { toMilli } from '@/lib/money';
import { addMove, heldIn, notify, useStore } from '@/lib/store';
import { blockOf } from '@/lib/theme';
import { AmountDisplay, Keypad } from '@/ui/amount';
import { Expand } from '@/ui/expand';
import { Button, buzz, GUTTER, Tap, Txt } from '@/ui/kit';

/** From one place to another. It is not spending, so Month never shows it. */
export default function MoveMoney() {
  const s = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const place = s.places.find((p) => p.id === id);
  const others = s.places.filter((p) => p.id !== id);
  const [chosen, setChosen] = useState(others[0]?.id);
  const [typed, setTyped] = useState('');
  const to = others.find((p) => p.id === chosen);
  if (!place || !to) return <Redirect href="/" />;

  const { fill, ink } = blockOf(place);
  const amount = toMilli(typed);
  const tooMuch = amount > Math.max(0, heldIn(s, place));
  return (
    <Expand from="place-move" radius={25} title={`Move from ${place.name}`} fill={fill} ink={ink}>
      {(close) => (
        <>
          <View style={styles.amount}>
            <AmountDisplay typed={typed} label="Amount" ink={ink} />
            <Txt aria-live="polite" weight={600} color={ink} align="center">{tooMuch ? `There isn’t that much in ${place.name}` : ' '}</Txt>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripRow}>
            {others.map((p) => {
              const on = p.id === to.id;
              return (
                <Tap key={p.id} role="radio" selected={on} label={`To ${p.name}`} onPress={() => { buzz('pick'); setChosen(p.id); }} style={[styles.chip, { backgroundColor: on ? ink : `${ink}1C` }]}>
                  <Txt weight={600} color={on ? fill : ink}>To {p.name}</Txt>
                </Tap>
              );
            })}
          </ScrollView>
          <Keypad value={typed} onChange={setTyped} ink={ink} />
          <View style={styles.button}>
            <Button
              label="Move"
              fill={ink}
              ink={fill}
              disabled={!amount || tooMuch}
              onPress={() => {
                const undo = addMove(place.id, to.id, amount);
                buzz('done');
                close(() => notify(`Moved to ${to.name}`, undo));
              }}
            />
          </View>
        </>
      )}
    </Expand>
  );
}

const styles = StyleSheet.create({
  amount: { flex: 1, justifyContent: 'center', gap: 8 },
  strip: { flexGrow: 0, marginHorizontal: -GUTTER, marginBottom: 8 },
  stripRow: { gap: 8, paddingHorizontal: GUTTER, flexGrow: 1, justifyContent: 'center' },
  chip: { height: 46, borderRadius: 23, justifyContent: 'center', paddingHorizontal: 17 },
  button: { marginTop: 10 },
});
