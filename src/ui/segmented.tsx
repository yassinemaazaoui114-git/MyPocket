// The sliding control began as part of gluestack.io's free Settings screen.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz, GLIDE, Tap, Txt } from './kit';

type Props<T extends string> = { label: string; value: T; options: { id: T; label: string }[]; onChange: (id: T) => void; /** The sliding part and its text. */ ink: string; fill: string; track: string };

export function Segmented<T extends string>({ label, value, options, onChange, ink, fill, track }: Props<T>) {
  const [width, setWidth] = useState(0);
  const slot = (width - 8) / options.length;
  const index = options.findIndex((o) => o.id === value);
  const at = useSharedValue(index);
  useEffect(() => {
    at.set(withTiming(index, { duration: 280, easing: GLIDE }));
  }, [index, at]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * slot }] }));
  return (
    <View role="radiogroup" aria-label={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.track, { backgroundColor: track }]}>
      {width > 0 && <Animated.View style={[styles.thumb, { width: slot, backgroundColor: ink }, thumb]} />}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Tap
            key={o.id}
            role="radio"
            selected={on}
            label={o.label}
            hitSlop={0}
            onPress={() => {
              if (on) return;
              buzz('pick');
              onChange(o.id);
            }}
            style={styles.option}
          >
            <Txt weight={on ? 700 : 600} color={on ? fill : ink} numberOfLines={1}>{o.label}</Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: 50, borderRadius: 25, padding: 4 },
  thumb: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 21 },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
