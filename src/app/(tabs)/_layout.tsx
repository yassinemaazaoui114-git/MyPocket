import { Tabs } from 'expo-router';
import { ChartNoAxesColumn, House, Plus, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme';
import { buzz, COLUMN, SNAP, Tap } from '@/ui/kit';
import { PeekArea } from '@/ui/peek';
import { DOCK } from '@/ui/screen';

const TABS: { name: string; label: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Home', icon: House },
  { name: 'spend', label: 'Add', icon: Plus },
  { name: 'month', label: 'Month', icon: ChartNoAxesColumn },
];

function Dock({ current, go }: { current: string; go: (name: string) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.dock, { backgroundColor: c.navy, paddingBottom: insets.bottom, borderColor: c.line, borderTopWidth: c.dark ? 1 : 0 }]}>
      <View role="tablist" style={styles.row}>
        {TABS.map((t) => (
          <DockButton
            key={t.name}
            {...t}
            on={t.name === current}
            onPress={() => {
              if (t.name !== current) buzz('pick');
              go(t.name);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function DockButton({ name, label, icon: Icon, on, onPress }: (typeof TABS)[number] & { on: boolean; onPress: () => void }) {
  const c = useTheme();
  const plus = name === 'spend';
  const at = useDerivedValue(() => withSpring(on ? 1 : 0, SNAP));
  // The plus fills and turns a quarter; the others get a dot.
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: plus ? `${at.value * 90}deg` : '0deg' }] }));
  const filled = useAnimatedStyle(() => ({ opacity: withTiming(on ? 1 : 0, { duration: 160 }) }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: plus ? 0 : at.value }] }));
  return (
    <Tap role="tab" selected={on} label={label} to={0.88} onPress={onPress} style={styles.button}>
      {plus && (
        <>
          <View style={[styles.ring, { borderColor: c.note }]} />
          <Animated.View style={[styles.ring, { borderColor: c.note, backgroundColor: c.note }, filled]} />
        </>
      )}
      <Animated.View style={turn}><Icon size={24} color={plus ? (on ? c.navy : c.note) : on ? c.onNavy : c.navyMuted} strokeWidth={2.1} /></Animated.View>
      <Animated.View style={[styles.dot, { backgroundColor: c.note }, dot]} />
    </Tap>
  );
}

export default function TabsLayout() {
  const c = useTheme();
  return (
    <PeekArea>
      <Tabs
        screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: c.bg } }}
        tabBar={({ state, navigateToTab }) => (
          <Dock
            current={state.routes[state.index].name}
            go={(name) => {
              const route = state.routes.find((r) => r.name === name);
              if (route) navigateToTab(route.key);
            }}
          />
        )}
      >
        {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />)}
      </Tabs>
    </PeekArea>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  row: { flexDirection: 'row', height: DOCK, width: '100%', maxWidth: COLUMN, alignSelf: 'center', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 20 },
  button: { width: 68, height: 56, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 50, height: 50, borderRadius: 25, borderWidth: 2 },
  dot: { position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 2.5 },
});
