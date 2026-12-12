// Amounts are covered. Holding a screen anywhere shows them, letting go covers them again.
import { useSyncExternalStore, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { format, type Milli } from '@/lib/money';
import { isPeeking, setPeek, subscribe } from '@/lib/peek';
import { useStore } from '@/lib/store';
import { buzz, Txt, type TxtProps } from './kit';

export function useHidden() {
  const { hidden } = useStore();
  const shown = useSyncExternalStore(subscribe, isPeeking, isPeeking);
  return hidden && !shown;
}

const COVER = '•••';
type Options = Parameters<typeof format>[2];

/** Formats an amount, or covers it. */
export function useMoney() {
  const hidden = useHidden();
  const { currency } = useStore();
  return (amount: Milli, options?: Options) => (hidden ? COVER : format(amount, currency, options));
}

export function PeekArea({ children }: { children: ReactNode }) {
  const { hidden } = useStore();
  const hold = Gesture.LongPress().enabled(hidden).minDuration(230).maxDistance(14).runOnJS(true).onStart(() => {
    buzz('pick');
    setPeek(true);
  }).onFinalize(() => setPeek(false));
  return (
    <GestureDetector gesture={hold}>
      <View collapsable={false} style={styles.fill}>{children}</View>
    </GestureDetector>
  );
}

/** An amount that uncovers softly. */
export function Money({ amount, options, ...text }: { amount: Milli; options?: Options } & Omit<TxtProps, 'children'>) {
  const hidden = useHidden();
  const money = useMoney();
  return (
    <Animated.View key={hidden ? 'covered' : 'shown'} entering={FadeIn.duration(150)}>
      <Txt tabular numberOfLines={1} aria-label={hidden ? 'Hidden amount' : undefined} {...text} style={hidden && (text.size ?? 15) > 30 ? styles.covered : undefined}>{money(amount, options)}</Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, covered: { letterSpacing: 5 } });
