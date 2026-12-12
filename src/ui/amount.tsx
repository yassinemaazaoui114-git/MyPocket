// The key flash began as gluestack.io's free OTP verification screen.
import { Delete } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { currencyOf, DECIMAL, showTyped, typeKey } from '@/lib/money';
import { useStore } from '@/lib/store';
import { buzz, FONT, Txt } from './kit';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];

export function Keypad({ value, onChange, ink }: { value: string; onChange: (next: string) => void; ink: string }) {
  const { decimals } = currencyOf(useStore().currency);
  const press = (key: string) => {
    const next = typeKey(value, key, decimals);
    if (next === value) return;
    buzz('key');
    onChange(next);
  };
  return (
    <View style={styles.pad}>
      {KEYS.map((key) =>
        key === '.' && decimals === 0 ? <View key={key} style={styles.cell} /> : (
          <Key key={key} name={key} ink={ink} onPress={() => press(key)} onLongPress={key === 'del' ? () => onChange('') : undefined} />
        ),
      )}
    </View>
  );
}

function Key({ name, ink, onPress, onLongPress }: { name: string; ink: string; onPress: () => void; onLongPress?: () => void }) {
  const glow = useSharedValue(0);
  const flash = useAnimatedStyle(() => ({ opacity: glow.value * 0.16, transform: [{ scale: 0.9 + glow.value * 0.1 }] }));
  return (
    <Pressable
      role="button"
      aria-label={name === 'del' ? 'Delete' : name === '.' ? 'Decimal point' : name}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        glow.set(1);
      }}
      onPressOut={() => {
        glow.set(withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }));
      }}
      style={styles.cell}
    >
      <Animated.View style={[styles.glow, { backgroundColor: ink }, flash]} />
      {name === 'del' ? <Delete size={22} color={ink} strokeWidth={2.1} /> : <Txt size={23} weight={600} color={ink}>{name === '.' ? DECIMAL : name}</Txt>}
    </Pressable>
  );
}

/** The amount being typed. Bump `shake` to nudge it when it is missing. */
export function AmountDisplay({ typed, shake = 0, label, ink, plus }: { typed: string; shake?: number; label: string; ink: string; plus?: boolean }) {
  const { currency } = useStore();
  const { symbol, digits } = showTyped(typed, currency);
  const x = useSharedValue(0);
  useEffect(() => {
    if (shake) x.set(withSequence(...[-9, 8, -6, 4, 0].map((to) => withTiming(to, { duration: 55 }))));
  }, [shake, x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const length = symbol.length + digits.length + (plus ? 1 : 0);
  const size = length <= 7 ? 52 : length <= 9 ? 42 : length <= 12 ? 34 : 27;
  const text = { fontFamily: FONT[700], fontSize: size, lineHeight: size * 1.2, letterSpacing: -size * 0.03, color: ink } as const;
  return (
    <Animated.View accessible aria-label={`${label}: ${symbol}${digits}`} style={[styles.amount, { opacity: typed ? 1 : 0.6 }, move]}>
      <Animated.Text layout={LinearTransition.duration(120)} maxFontSizeMultiplier={1} style={text}>{plus ? '+' : ''}{symbol}</Animated.Text>
      {[...digits].map((ch, i) => (
        <Animated.Text key={`${i}${ch}`} layout={LinearTransition.duration(120)} entering={typed ? FadeInDown.duration(140) : undefined} maxFontSizeMultiplier={1} style={text}>{ch}</Animated.Text>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pad: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '33.333%', height: 54, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', left: 4, right: 4, top: 3, bottom: 3, borderRadius: 24 },
  amount: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
