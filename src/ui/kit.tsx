import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { heldToPeek } from '@/lib/peek';
import { getState } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export const FONT = { 500: 'Urbanist_500Medium', 600: 'Urbanist_600SemiBold', 700: 'Urbanist_700Bold' } as const;
export type Weight = keyof typeof FONT;

/** Widest the content gets on tablets and in a browser. */
export const COLUMN = 520;
export const GUTTER = 20;

/** The app's one way of moving: quick off the mark, long soft landing. */
export const GLIDE = Easing.bezier(0.2, 0.9, 0.25, 1);
export const SNAP = { damping: 20, stiffness: 300, mass: 0.7 };

/** Plays only if the person left vibration on. */
export function buzz(kind: 'key' | 'pick' | 'done' | 'no') {
  if (Platform.OS === 'web' || !getState().haptics) return;
  const play =
    kind === 'done' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : kind === 'no' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    : kind === 'pick' ? Haptics.selectionAsync()
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  play.catch(() => {});
}

export type TxtProps = TextProps & { size?: number; weight?: Weight; color?: string; align?: TextStyle['textAlign']; tabular?: boolean };

export function Txt({ size = 15, weight = 500, color, align, tabular, style, ...rest }: TxtProps) {
  const c = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={size > 22 ? 1 : 1.2}
      {...rest}
      style={[
        { fontFamily: FONT[weight], fontSize: size, color: color ?? c.ink, textAlign: align, letterSpacing: size >= 22 ? -size * 0.02 : 0 },
        tabular && styles.tabular,
        style,
      ]}
    />
  );
}

type TapProps = {
  children: ReactNode;
  label: string;
  onPress?: () => void;
  to?: number;
  role?: 'button' | 'tab' | 'radio' | 'switch';
  selected?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
};

/** Gives under the finger the moment it lands. `style` goes on the moving part. */
export function Tap({ children, label, onPress, to = 0.97, role = 'button', selected, disabled, style, hitSlop = 4 }: TapProps) {
  const scale = useSharedValue(1);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      role={role}
      aria-label={label}
      aria-checked={role === 'radio' || role === 'switch' ? !!selected : undefined}
      aria-selected={role === 'tab' ? !!selected : undefined}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={() => {
        if (!heldToPeek()) onPress?.();
      }}
      onPressIn={() => {
        scale.set(withSpring(to, SNAP));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, SNAP));
      }}
      style={StyleSheet.flatten(style)?.flex ? styles.fill : undefined}
    >
      <Animated.View style={[style, pressed]}>{children}</Animated.View>
    </Pressable>
  );
}

/** `fill` and `ink` are for buttons that sit on a coloured ground. */
export function Button({ label, onPress, disabled, quiet, fill, ink }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; fill?: string; ink?: string }) {
  const c = useTheme();
  return (
    <Tap label={label} onPress={onPress} disabled={disabled} to={0.98} style={[styles.button, { backgroundColor: fill ?? (quiet ? c.surface : c.action), opacity: disabled ? 0.45 : 1 }]}>
      <Txt size={16} weight={700} color={ink ?? (quiet ? c.ink : c.onAction)} align="center">{label}</Txt>
    </Tap>
  );
}

export function IconButton({ icon: Icon, label, onPress, color, disabled }: { icon: LucideIcon; label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  const c = useTheme();
  return (
    <Tap label={label} onPress={onPress} disabled={disabled} to={0.85} style={[styles.icon, { opacity: disabled ? 0.3 : 1 }]}>
      <Icon size={22} color={color ?? c.ink} strokeWidth={2} />
    </Tap>
  );
}

/** A thin bar that fills. */
export function Meter({ share, fill, track, height = 8 }: { share: number; fill: string; track: string; height?: number }) {
  const shown = useTween(Math.max(0, Math.min(1, share)), 0, 800);
  return (
    <View style={[styles.meter, { height, borderRadius: height / 2, backgroundColor: track }]}>
      <View style={{ width: `${shown * 100}%`, height, borderRadius: height / 2, backgroundColor: fill }} />
    </View>
  );
}

/** A number that eases to its new value. Starts settled, and jumps when motion is reduced. */
export function useTween(target: number, from = target, ms = 600) {
  const still = useReducedMotion();
  const [value, setValue] = useState(from);
  const latest = useRef(from);
  useEffect(() => {
    const start = latest.current;
    if (start === target) return;
    const began = Date.now();
    let frame = 0;
    const tick = () => {
      const t = still ? 1 : Math.min(1, (Date.now() - began) / ms);
      latest.current = t === 1 ? target : start + (target - start) * (1 - Math.pow(1 - t, 3));
      setValue(latest.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, still]);
  return value;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  button: { minHeight: 56, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 10, justifyContent: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  meter: { alignSelf: 'stretch', overflow: 'hidden' },
});
