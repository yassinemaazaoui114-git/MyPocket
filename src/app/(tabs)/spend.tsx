import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { heldIn, useStore, type Kind } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Dial } from '@/ui/dial';
import { useOrigin, type ViewRef } from '@/ui/expand';
import { Button, COLUMN, Txt } from '@/ui/kit';
import { Money } from '@/ui/peek';
import { PlaceIcon } from '@/ui/place-icon';
import { DOCK } from '@/ui/screen';
import { Segmented } from '@/ui/segmented';

/** Room for the big icon, name and balance above the wheel. */
const NAME = 150;

/** Choose the place on the dial, then enter the amount. */
export default function Spend() {
  const { places } = useStore();
  // A changed list starts the wheel again from the top.
  return places.length ? <Chooser key={places.map((p) => p.id).join()} /> : <Empty />;
}

function Empty() {
  const c = useTheme();
  const add = useRef<ViewRef>(null);
  useOrigin('place:first-dial', add);
  return (
    <View style={[styles.screen, styles.empty, { backgroundColor: c.bg }]}>
      <Txt size={18} weight={600} align="center">Add a place for your money first</Txt>
      <View ref={add} collapsable={false}><Button label="Add the first one" onPress={() => router.push({ pathname: '/place-edit', params: { from: 'place:first-dial' } })} /></View>
    </View>
  );
}

function Chooser() {
  const s = useStore();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<Kind>('income');
  const [slot, setSlot] = useState(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const hub = useRef<ViewRef>(null);
  useOrigin('dial', hub);

  const items = s.places;
  const chosen = items[slot % items.length];
  const size = Math.max(240, Math.min(area.w - 16, area.h - NAME, 400));

  return (
    <View style={[styles.screen, { backgroundColor: c.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + DOCK + 10 }]}>
      <View style={styles.switch}>
        <Segmented label="Type" value={kind} onChange={setKind} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'income', label: 'Money in' }, { id: 'expense', label: 'Spent' }]} />
      </View>
      <View style={styles.area} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <View style={styles.name}>
          <Animated.View key={chosen.id} entering={FadeInDown.duration(160)} style={styles.chosen}>
            <PlaceIcon place={chosen} size={46} color={c.ink} strokeWidth={1.6} />
            <Txt role="heading" size={29} weight={700} numberOfLines={1} align="center">{chosen.name}</Txt>
            <Money amount={heldIn(s, chosen)} weight={600} color={c.muted} />
          </Animated.View>
        </View>
        <View style={[styles.pointer, { borderTopColor: c.action }]} />
        {area.w > 0 && (
          <Dial
            size={size}
            items={items}
            current={slot}
            onTurn={setSlot}
            hub={hub}
            income={kind === 'income'}
            onEnter={() => router.push({ pathname: '/add', params: { place: chosen.id, kind } })}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: DOCK },
  switch: { width: 244, alignSelf: 'center' },
  area: { flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', alignItems: 'center', justifyContent: 'flex-end' },
  name: { flex: 1, justifyContent: 'center' },
  chosen: { alignItems: 'center', gap: 4, paddingHorizontal: 20 },
  pointer: { width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginBottom: 9 },
});
