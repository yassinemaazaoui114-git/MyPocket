import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, interpolateColor, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { currencyOf } from '@/lib/money';
import { clearOutbox } from '@/lib/copy-file';
import { dayLabel } from '@/lib/dates';
import { flipLock } from '@/lib/lock';
import { eraseAll, setSettings, useStore } from '@/lib/store';
import { CORNER, useTheme } from '@/lib/theme';
import { useBringBack, useSaveCopy, useUndoBringBack } from '@/ui/copies';
import { Button, buzz, SNAP, Tap, Txt } from '@/ui/kit';
import { useVersion } from '@/ui/new-version';
import { Page } from '@/ui/screen';
import { Segmented } from '@/ui/segmented';
import { Sheet } from '@/ui/sheet';

export default function Settings() {
  const c = useTheme();
  const s = useStore();
  const [asking, setAsking] = useState(false);
  const [noLock, setNoLock] = useState(false);
  const save = useSaveCopy();
  const bring = useBringBack();
  const undo = useUndoBringBack();
  const version = useVersion();
  const currency = currencyOf(s.currency);
  const erase = () => {
    eraseAll();
    try {
      clearOutbox();
    } catch {}
  };
  return (
    <Page title="Settings">
      <Segmented label="Theme" value={s.theme} onChange={(theme) => setSettings({ theme })} ink={c.ink} fill={c.onInk} track={c.surface} options={[{ id: 'system', label: 'Auto' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} />
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <SwitchRow label="Hide amounts" on={s.hidden} onChange={(hidden) => setSettings({ hidden })} />
        <SwitchRow label="Fingerprint lock" on={s.lock} onChange={() => void flipLock().then((end) => setNoLock(end === 'none'))} />
        <SwitchRow label="Vibrate" on={s.haptics} onChange={(haptics) => setSettings({ haptics })} />
        <LinkRow label="Currency" value={`${currency.code} ${currency.symbol}`} onPress={() => router.push('/currency')} />
      </View>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <LinkRow label="Save a copy" value={s.copied ? `Last: ${dayLabel(s.copied).toLowerCase() === 'today' ? 'today' : dayLabel(s.copied)}` : 'Never'} onPress={save.start} />
        <LinkRow label="Bring back a copy" onPress={bring.start} />
        {undo.possible && <LinkRow label="Undo the last bring back" onPress={undo.start} />}
      </View>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <LinkRow label="Version" value={version.value} onPress={version.look} />
      </View>
      <Txt size={13} color={c.muted} align="center" style={styles.note}>Saved on this phone only. Keep a copy somewhere private, in case the phone is lost.</Txt>
      {asking ? (
        <Animated.View entering={FadeIn.duration(160)} style={styles.ask}>
          <Txt weight={600} align="center">Erase everything? This can’t be undone.</Txt>
          <View style={styles.askRow}>
            <View style={styles.fill}><Button quiet label="Keep it" onPress={() => setAsking(false)} /></View>
            <View style={styles.fill}><Button label="Erase" fill={c.over} ink={c.dark ? c.navy : '#FFFFFF'} onPress={erase} /></View>
          </View>
        </Animated.View>
      ) : (
        <Tap
          label="Erase everything"
          onPress={() => {
            buzz('no');
            setAsking(true);
          }}
          style={styles.erase}
        >
          <Txt weight={700} color={c.over} align="center">Erase everything</Txt>
        </Tap>
      )}
      {noLock && (
        <Sheet title="Your phone has no lock yet" onClose={() => setNoLock(false)}>
          <Txt color={c.muted}>Add a fingerprint or PIN in your phone’s settings first.</Txt>
          <Button label="OK" onPress={() => setNoLock(false)} />
        </Sheet>
      )}
      {save.sheet}
      {bring.sheet}
      {undo.sheet}
      {version.sheet}
    </Page>
  );
}

function LinkRow({ label, value, onPress }: { label: string; value?: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Tap label={value ? `${label}, ${value}. Change` : label} to={0.985} hitSlop={0} onPress={onPress} style={styles.row}>
      <Txt size={16} weight={600} style={styles.fill}>{label}</Txt>
      {value && <Txt color={c.muted} numberOfLines={1}>{value}</Txt>}
      <ChevronRight size={18} color={c.muted} strokeWidth={2.2} />
    </Tap>
  );
}

function SwitchRow({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  const c = useTheme();
  const at = useDerivedValue(() => withSpring(on ? 1 : 0, SNAP));
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(at.value, [0, 1], [c.track, c.action]) }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * 20 }] }));
  return (
    <Tap
      role="switch"
      selected={on}
      label={label}
      to={0.985}
      hitSlop={0}
      onPress={() => {
        onChange(!on);
        buzz('pick');
      }}
      style={styles.row}
    >
      <Txt size={16} weight={600} style={styles.fill}>{label}</Txt>
      <Animated.View style={[styles.switch, track]}><Animated.View style={[styles.thumb, { backgroundColor: on && c.dark ? c.navy : '#FFFFFF' }, thumb]} /></Animated.View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: CORNER, paddingHorizontal: 18, paddingVertical: 6, marginTop: 12 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  switch: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  thumb: { width: 24, height: 24, borderRadius: 12 },
  note: { marginTop: 18, lineHeight: 18 },
  erase: { minHeight: 52, justifyContent: 'center', marginTop: 8 },
  ask: { marginTop: 20, gap: 14 },
  askRow: { flexDirection: 'row', gap: 8 },
});
