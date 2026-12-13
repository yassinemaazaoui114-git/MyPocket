import { router } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { ChevronRight, History, Plus, Repeat, Settings } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { balanceOf, clearRecords, countedIn, heldIn, useStore, waitingIn, type Place } from '@/lib/store';
import { CORNER, useTheme } from '@/lib/theme';
import { useOrigin, type ViewRef } from '@/ui/expand';
import { Button, COLUMN, GUTTER, IconButton, Meter, Tap, Txt, useTween } from '@/ui/kit';
import { Money, useHidden } from '@/ui/peek';
import { PlaceIcon } from '@/ui/place-icon';
import { DOCK } from '@/ui/screen';
import { Wallet } from '@/ui/wallet';

const CURVE = 34;

/** What you have (covered), one question, and what each place holds. Nothing else. */
export default function Home() {
  const c = useTheme();
  const s = useStore();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const fresh = s.places.length === 0;
  const counted = countedIn(s);
  const apart = s.places.filter((p) => p.apart);
  const ask = useRef<ViewRef>(null);
  useOrigin('buy', ask);
  const clock = useRef<ViewRef>(null);
  useOrigin('history', clock);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + DOCK + 28 }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.hero, { backgroundColor: c.surface, paddingTop: insets.top + 6 }]}>
        <View style={styles.top}>
          {s.sample ? (
            <Tap label="Clear the sample and start fresh" onPress={clearRecords} style={styles.sample}><Txt size={13} weight={700} color={c.action}>Sample. Start fresh</Txt></Tap>
          ) : <View />}
          <View style={styles.buttons}>
            {!fresh && <View ref={clock} collapsable={false}><IconButton icon={History} label="History" onPress={() => router.push('/history')} /></View>}
            <IconButton icon={Settings} label="Settings" onPress={() => router.push('/settings')} />
          </View>
        </View>
        <MyWallet />
        {!fresh && <Balance />}
        {width > 0 && (
          <Svg width={width} height={CURVE} style={styles.curve}>
            <Path d={`M0 0 H${width} Q${width / 2} ${CURVE * 2 - 4} 0 0 Z`} fill={c.surface} />
          </Svg>
        )}
      </View>

      <View style={styles.column}>
        {fresh ? <First /> : (
          <>
            <Waiting />
            {counted.length > 0 && <View ref={ask} collapsable={false}><Button label="Can I buy it?" onPress={() => router.push('/buy')} /></View>}
            {counted.map((p) => <PlaceRow key={p.id} place={p} />)}
            {apart.length > 0 && <Txt size={13} weight={600} color={c.muted} style={styles.apart}>Not counted</Txt>}
            {apart.map((p) => <PlaceRow key={p.id} place={p} />)}
            <NewPlace />
          </>
        )}
      </View>
    </ScrollView>
  );
}

/** The app icon, alive: a note hops out when you spend, and drops in when money arrives. */
function MyWallet() {
  const c = useTheme();
  const { txs } = useStore();
  const focused = useIsFocused();
  const back = useSharedValue(1);
  const front = useSharedValue(1);
  const clasp = useSharedValue(1);
  const last = txs.reduce<(typeof txs)[number] | null>((a, t) => (!a || t.at > a.at ? t : a), null);
  const seen = useRef(last?.id);
  useEffect(() => {
    if (!focused || seen.current === last?.id) return;
    seen.current = last?.id;
    if (!last) return;
    const spring = withSpring(1, { damping: 11, stiffness: 170 });
    if (last.kind === 'income') {
      front.set(withDelay(250, withSequence(withTiming(2.6, { duration: 1 }), withTiming(0.4, { duration: 360 }), spring)));
    } else {
      front.set(withDelay(250, withSequence(withTiming(1.9, { duration: 240 }), withTiming(0.2, { duration: 300 }), spring)));
    }
    clasp.set(withDelay(820, withSequence(withTiming(1.25, { duration: 120 }), withSpring(1, { damping: 9, stiffness: 300 }))));
  }, [clasp, focused, front, last]);
  return <View style={styles.wallet}><Wallet size={118} back={back} front={front} clasp={clasp} line={c.ink} light={c.dark ? c.note : c.bar} deep={c.dark ? c.pine : '#8FE3BB'} /></View>;
}

function Balance() {
  const c = useTheme();
  const s = useStore();
  const hidden = useHidden();
  const shown = useTween(balanceOf(s));
  return (
    <View style={styles.balance}>
      <Money amount={Math.round(shown)} size={36} weight={700} align="center" tabular={false} />
      {s.hidden && <Txt size={13} color={c.muted} align="center" style={{ opacity: hidden ? 1 : 0 }}>Hold to see</Txt>}
    </View>
  );
}

/** Only there when something that repeats has come up. */
function Waiting() {
  const c = useTheme();
  const count = waitingIn(useStore()).length;
  const ref = useRef<ViewRef>(null);
  useOrigin('waiting', ref);
  if (!count) return null;
  return (
    <View ref={ref} collapsable={false}>
      <Tap label={`${count} to check`} onPress={() => router.push('/waiting')} to={0.98} style={[styles.waiting, { backgroundColor: c.navy }]}>
        <Repeat size={20} color={c.note} strokeWidth={2} />
        <Txt weight={700} color={c.onNavy} style={styles.fill}>{count} to check</Txt>
        <ChevronRight size={20} color={c.note} strokeWidth={2} />
      </Tap>
    </View>
  );
}

/** Tap it for its history. Hold anywhere to see what it holds. */
function PlaceRow({ place }: { place: Place }) {
  const c = useTheme();
  const s = useStore();
  const ref = useRef<ViewRef>(null);
  useOrigin(`place:${place.id}`, ref);
  const held = heldIn(s, place);
  return (
    <View ref={ref} collapsable={false}>
      <Tap label={`${place.name}. Open`} onPress={() => router.push({ pathname: '/place', params: { id: place.id } })} to={0.98} style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.line}>
          <PlaceIcon place={place} size={22} color={c.muted} strokeWidth={2} />
          <Txt size={16} weight={700} numberOfLines={1} style={styles.fill}>{place.name}</Txt>
          <Money amount={held} weight={600} color={held < 0 ? c.over : c.ink} />
        </View>
        {place.goal > 0 && <Meter share={held / place.goal} fill={c.bar} track={c.track} />}
      </Tap>
    </View>
  );
}

function First() {
  const ref = useRef<ViewRef>(null);
  useOrigin('place:new', ref);
  return (
    <View style={styles.first}>
      <Txt size={18} weight={600} align="center">Where do you keep your money?</Txt>
      <View ref={ref} collapsable={false}><Button label="Add the first one" onPress={() => router.push('/place-edit')} /></View>
    </View>
  );
}

function NewPlace() {
  const c = useTheme();
  const ref = useRef<ViewRef>(null);
  useOrigin('place:new', ref);
  return (
    <Tap label="New" onPress={() => router.push('/place-edit')}>
      <View ref={ref} collapsable={false} style={styles.newPlace}>
        <Plus size={19} color={c.action} strokeWidth={2.4} />
        <Txt weight={700} color={c.action}>New</Txt>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { marginBottom: CURVE, paddingBottom: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingLeft: GUTTER, paddingRight: 10, width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  buttons: { flexDirection: 'row' },
  sample: { minHeight: 44, justifyContent: 'center' },
  wallet: { alignItems: 'center', marginTop: -18, marginBottom: -8 },
  balance: { alignItems: 'center', gap: 2 },
  curve: { position: 'absolute', left: 0, bottom: -CURVE + 0.5 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER, paddingTop: 18, gap: 10 },
  card: { borderRadius: CORNER, paddingHorizontal: 18, paddingVertical: 17, gap: 13 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: 26, paddingLeft: 20, paddingRight: 14 },
  apart: { marginTop: 14, marginLeft: 18 },
  first: { gap: 20, paddingTop: 34 },
  newPlace: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, borderRadius: CORNER },
});
