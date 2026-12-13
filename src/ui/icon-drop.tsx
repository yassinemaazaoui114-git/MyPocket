// The icon of a place behind one button. The icons roll down under it and roll up again.
import { ChevronDown } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ICONS } from '@/lib/places';
import { useTheme } from '@/lib/theme';
import type { ViewRef } from './expand';
import { buzz, GLIDE, Tap, Txt } from './kit';

/** Height of one line of icons, and the tallest the list gets. */
const ROW = 52;
const TALL = 400;
const GAP = 8;

/** Shows the chosen icon. `anchor` is where the icons roll down from. */
export function IconSelect({ icon, open, anchor, onPress }: { icon: string; open: boolean; anchor: RefObject<ViewRef | null>; onPress: () => void }) {
  const c = useTheme();
  const { icon: Icon, label } = ICONS[icon] ?? ICONS.wallet;
  const turn = useSharedValue(0);
  const pop = useSharedValue(1);
  const shown = useRef(icon);
  useEffect(() => {
    turn.set(withTiming(open ? 180 : 0, { duration: 300, easing: GLIDE }));
  }, [open, turn]);
  useEffect(() => {
    if (shown.current === icon) return;
    shown.current = icon;
    pop.set(withSequence(withTiming(0.6, { duration: 1 }), withDelay(120, withSpring(1, { damping: 11, stiffness: 260 }))));
  }, [icon, pop]);
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const round = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <View ref={anchor} collapsable={false}>
      <Tap label={`Icon: ${label}. Change`} to={0.985} onPress={onPress} style={[styles.select, { backgroundColor: c.surface }]}>
        <Animated.View style={[styles.chosen, { backgroundColor: c.note }, round]}><Icon size={22} color={c.navy} strokeWidth={2} /></Animated.View>
        <Txt size={16} weight={600} style={styles.fill}>Icon</Txt>
        <Animated.View style={arrow}><ChevronDown size={20} color={c.muted} strokeWidth={2} /></Animated.View>
      </Tap>
    </View>
  );
}

/** Lies over the whole screen while the icons are open. Picking, tapping outside and going back all roll it up. */
export function IconDrop({ icon, anchor, onPick, onLeaving, onGone }: { icon: string; anchor: RefObject<ViewRef | null>; onPick: (icon: string) => void; /** It starts to roll up. */ onLeaving: () => void; onGone: () => void }) {
  const c = useTheme();
  const root = useRef<ViewRef>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const open = useSharedValue(0);
  // Opens with the current icon in view.
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const [start] = useState(() => Math.max(0, Math.floor(Object.keys(ICONS).indexOf(icon) / 6) - 3) * ROW);

  const locate = () => root.current?.measureInWindow((x, y, _w, h) => anchor.current?.measureInWindow((ax, ay, aw, ah) => {
    const top = ay - y + ah + GAP;
    setSpot({ x: ax - x, y: top, w: aw, h: Math.max(ROW * 3, Math.min(TALL, h - top - 20)) });
  }));
  // Starts only once the icons are drawn, so the movement is never cut short.
  const placed = !!spot;
  useEffect(() => {
    if (placed) open.set(withTiming(1, { duration: 360, easing: GLIDE }));
  }, [open, placed]);

  const leave = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    onLeaving();
    open.set(withTiming(0, { duration: 280, easing: GLIDE }, () => scheduleOnRN(onGone)));
  }, [leaving, onGone, onLeaving, open]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => sub.remove();
  }, [leave]);

  const height = spot?.h ?? 0;
  const shade = useAnimatedStyle(() => ({ opacity: open.value }));
  const box = useAnimatedStyle(() => ({ height: open.value * height }));
  const inside = useAnimatedStyle(() => ({ transform: [{ translateY: (open.value - 1) * 36 }] }));
  return (
    <View ref={root} collapsable={false} onLayout={locate} pointerEvents={leaving ? 'none' : 'auto'} style={styles.fill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.dark ? '#00000080' : '#17243747' }, shade]}>
        <Pressable aria-label="Close icons" onPress={leave} style={styles.fill} />
      </Animated.View>
      {spot && (
        <Animated.View style={[styles.box, { left: spot.x, top: spot.y, width: spot.w, backgroundColor: c.surface }, box]}>
          <Animated.View style={[{ height: spot.h }, inside]}>
            <ScrollView ref={list} role="radiogroup" aria-label="Icons" onContentSizeChange={() => list.current?.scrollTo({ y: start, animated: false })} showsVerticalScrollIndicator={false} contentContainerStyle={styles.icons}>
              {Object.entries(ICONS).map(([key, { icon: Icon, label }]) => {
                const on = key === icon;
                return (
                  <View key={key} style={styles.cell}>
                    <Tap role="radio" selected={on} label={label} to={0.9} hitSlop={0} onPress={() => { buzz('pick'); onPick(key); leave(); }} style={[styles.icon, on && { backgroundColor: c.note }]}>
                      <Icon size={23} color={on ? c.navy : c.muted} strokeWidth={2} />
                    </Tap>
                  </View>
                );
              })}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  select: { height: 56, borderRadius: 28, paddingLeft: 7, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  chosen: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  box: { position: 'absolute', borderRadius: 28, overflow: 'hidden' },
  icons: { flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
  cell: { width: '16.666%', height: ROW, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
