// The app's main transition: the thing you touch opens into the screen that changes it,
// and closes back into the same place, at its new size.
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { clearNotice } from '@/lib/store';
import { CORNER } from '@/lib/theme';
import { COLUMN, GLIDE, GUTTER, IconButton, Txt } from './kit';

type Rect = { x: number; y: number; w: number; h: number };
export type ViewRef = ComponentRef<typeof View>;
const origins = new Map<string, RefObject<ViewRef | null>>();

/** Names a place a screen can open from. */
export function useOrigin(key: string, view: RefObject<ViewRef | null>) {
  useEffect(() => {
    origins.set(key, view);
    return () => {
      if (origins.get(key) === view) origins.delete(key);
    };
  }, [key, view]);
}

const measure = (view: ViewRef | null | undefined) =>
  new Promise<Rect | null>((resolve) => (view ? view.measureInWindow((x, y, w, h) => resolve({ x, y, w, h })) : resolve(null)));

export const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Close = (after?: () => void) => void;
type Render = (close: Close) => ReactNode;

type Props = {
  from?: string;
  /** Corner size of the thing it opens from. */
  radius?: number;
  title: string;
  fill: string;
  ink: string;
  action?: Render | false;
  /** Receives `close`. Change the data first, then call it: the screen closes into the updated place. */
  children: Render;
  /** Drawn over the whole opened screen, edge to edge. */
  cover?: Render | false;
};

export function Expand({ from, radius = CORNER, title, fill, ink, action, children, cover }: Props) {
  const insets = useSafeAreaInsets();
  const root = useRef<ViewRef>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const closing = useRef(false);
  const started = useRef(false);
  const open = useSharedValue(0);
  const rect = useSharedValue<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const past = useSharedValue(fill);
  const next = useSharedValue(fill);
  const mix = useSharedValue(1);

  const locate = useCallback(async (w: number, h: number): Promise<Rect> => {
    const below = { x: 0, y: h, w, h: 0 };
    const origin = from ? origins.get(from) : undefined;
    const [spot, me] = await Promise.all([measure(origin?.current), measure(root.current)]);
    if (!spot || !me || !spot.w) return below;
    return { x: spot.x - me.x, y: spot.y - me.y, w: spot.w, h: spot.h };
  }, [from]);

  const begin = async (w: number, h: number) => {
    setSize({ w, h });
    if (started.current) return;
    started.current = true;
    // An old Undo message would sit on top of the keypad.
    clearNotice();
    rect.set(await locate(w, h));
    open.set(withTiming(1, { duration: 400, easing: GLIDE }));
  };

  const close = useCallback((after?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    const leave = () => {
      back();
      after?.();
    };
    // One frame, so the screen below has laid out the change we are closing into.
    requestAnimationFrame(async () => {
      rect.set(await locate(size.w, size.h));
      open.set(withTiming(0, { duration: 340, easing: GLIDE }, () => scheduleOnRN(leave)));
    });
  }, [locate, open, rect, size]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  // Picking another place repaints the ground.
  useEffect(() => {
    if (next.get() === fill) return;
    past.set(next.get());
    next.set(fill);
    mix.set(0);
    mix.set(withTiming(1, { duration: 260 }));
  }, [fill, mix, next, past]);

  const ground = useAnimatedStyle(() => {
    const t = open.value;
    const r = rect.value;
    return {
      left: r.x * (1 - t),
      top: r.y * (1 - t),
      width: interpolate(t, [0, 1], [r.w, size.w]),
      height: interpolate(t, [0, 1], [r.h, size.h]),
      borderRadius: radius * (1 - t),
      backgroundColor: interpolateColor(mix.value, [0, 1], [past.value, next.value]),
    };
  });
  const inside = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [0.55, 0.95], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(open.value, [0.4, 1], [18, 0], 'clamp') }],
  }));

  return (
    <View ref={root} collapsable={false} style={styles.fill} onLayout={(e) => begin(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>
      {size.w > 0 && (
        <Animated.View style={[styles.ground, ground]}>
          <Animated.View style={[{ width: size.w, height: size.h, paddingTop: insets.top + 6, paddingBottom: Math.max(insets.bottom, 10) + 6 }, inside]}>
            <View style={styles.column}>
              <View style={styles.head}>
                <Txt role="heading" size={18} weight={700} color={ink} style={styles.fill} numberOfLines={1}>{title}</Txt>
                {action && <Slot render={action} close={close} />}
                <View style={styles.close}><IconButton icon={X} label="Close" color={ink} onPress={() => close()} /></View>
              </View>
              <Slot render={children} close={close} />
            </View>
          </Animated.View>
          {cover && <Animated.View style={[styles.cover, { width: size.w, height: size.h }, inside]}><Slot render={cover} close={close} /></Animated.View>}
        </Animated.View>
      )}
    </View>
  );
}

function Slot({ render, close }: { render: Render; close: Close }) {
  return render(close);
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  ground: { position: 'absolute', overflow: 'hidden' },
  cover: { position: 'absolute', left: 0, top: 0 },
  column: { flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  close: { marginRight: -11 },
});
