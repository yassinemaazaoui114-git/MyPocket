import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currencyOf } from '@/lib/money';
import { loadSample, setSettings, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { useBringBack } from '@/ui/copies';
import { Button, COLUMN, GUTTER, Tap, Txt } from '@/ui/kit';
import { Wallet } from '@/ui/wallet';
import { CREST, Wave } from '@/ui/wave';

/** One screen, then straight in. The hills are where the opening animation left them. */
export default function Welcome() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { currency } = useStore();
  const bring = useBringBack();
  const rest = useSharedValue(1);
  const chosen = currencyOf(currency);
  const hill = (top: number) => [styles.hill, { top: height * top - CREST }];
  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={hill(0.3)}><Wave width={width} height={height} fill={c.pine} lean="right" lines={c.note} /></View>
        <View style={hill(0.52)}><Wave width={width} height={height} fill={c.navy} lean="left" lines={c.note} /></View>
      </View>
      <View style={[styles.column, { paddingTop: insets.top + height * 0.035, paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        <View style={styles.wallet}><Wallet size={Math.min(210, height * 0.27)} back={rest} front={rest} clasp={rest} line={c.ink} light={c.dark ? c.note : '#16936A'} deep={c.dark ? c.pine : '#8FE3BB'} /></View>
        <View style={styles.fill} />
        <Txt role="heading" size={38} weight={700} color={c.onNavy}>Pocket</Txt>
        <Txt size={17} color={c.navyMuted} style={styles.line}>Know what you can buy.</Txt>
        <View style={styles.actions}>
          <Tap label={`Currency: ${chosen.name}. Change`} onPress={() => router.push('/currency')} to={0.98} style={styles.currency}>
            <Txt size={16} color={c.navyMuted} style={styles.fill}>Currency</Txt>
            <Txt size={16} weight={700} color={c.onNavy}>{chosen.code} {chosen.symbol}</Txt>
          </Tap>
          <Button label="Start" fill={c.note} ink={c.navy} onPress={() => setSettings({ onboarded: true })} />
          <Tap label="Bring back a copy" onPress={bring.start} style={styles.sample}>
            <Txt weight={600} color={c.onNavy} align="center">Bring back a copy</Txt>
          </Tap>
          <Tap label="Try it with sample data" onPress={() => loadSample(currency)} style={styles.sample}>
            <Txt weight={600} color={c.onNavy} align="center">Try it with sample data</Txt>
          </Tap>
        </View>
      </View>
      {bring.sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, overflow: 'hidden' },
  hill: { position: 'absolute', left: 0 },
  column: { flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER + 4 },
  wallet: { alignItems: 'center' },
  line: { marginTop: 4 },
  actions: { gap: 8, marginTop: 24 },
  currency: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderRadius: 28, paddingHorizontal: 22, backgroundColor: '#FFFFFF1C' },
  sample: { minHeight: 46, justifyContent: 'center' },
});
