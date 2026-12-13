import { Redirect } from 'expo-router';
import { Check, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { dayLabel } from '@/lib/dates';
import { labelOf } from '@/lib/places';
import { answer, notify, useStore, waitingIn, type Due } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Expand } from '@/ui/expand';
import { Button, buzz, Tap, Txt } from '@/ui/kit';
import { Money, PeekArea } from '@/ui/peek';

/** Everything that repeats and has come up. Nothing is added before a yes. */
export default function Waiting() {
  const c = useTheme();
  const s = useStore();
  const list = waitingIn(s);
  const [nothing] = useState(list.length === 0);
  // One Undo for everything answered here, offered after leaving, whichever way that happens.
  const undos = useRef<(() => void)[]>([]);
  useEffect(() => () => {
    const all = undos.current;
    undos.current = [];
    if (all.length) notify('Answers saved', () => all.reverse().forEach((undo) => undo()));
  }, []);
  if (nothing) return <Redirect href="/" />;

  const reply = (due: Due[], yes: boolean, close: () => void) => {
    if (!due.length) return;
    buzz(yes ? 'done' : 'pick');
    undos.current = [...undos.current, answer(due.map((d) => d.id), yes)];
    if (due.length === list.length) close();
  };
  return (
    <Expand from="waiting" radius={26} title="Did these happen?" fill={c.bg} ink={c.ink}>
      {(close) => (
        <PeekArea>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.fill} contentContainerStyle={styles.list}>
            {list.map((d) => {
              const name = `${labelOf(d)}, ${dayLabel(d.day)}`;
              return (
                <Animated.View key={d.id} layout={LinearTransition.duration(200)} exiting={FadeOut.duration(120)} style={styles.row}>
                  <View style={styles.fill}>
                    <Txt weight={700} numberOfLines={1}>{labelOf(d)}</Txt>
                    <Txt size={13} color={c.muted} numberOfLines={1}>{dayLabel(d.day)}, {s.places.find((p) => p.id === d.place)?.name}</Txt>
                  </View>
                  <Money amount={d.kind === 'income' ? d.amount : -d.amount} options={{ sign: true }} weight={600} />
                  <Round icon={X} label={`No: ${name}`} fill={c.surface} ink={c.ink} onPress={() => reply([d], false, close)} />
                  <Round icon={Check} label={`Yes: ${name}`} fill={c.note} ink={c.navy} onPress={() => reply([d], true, close)} />
                </Animated.View>
              );
            })}
          </ScrollView>
          <View style={styles.button}><Button label="Yes to all" onPress={() => reply(list, true, close)} /></View>
        </PeekArea>
      )}
    </Expand>
  );
}

function Round({ icon: Icon, label, fill, ink, onPress }: { icon: LucideIcon; label: string; fill: string; ink: string; onPress: () => void }) {
  return (
    <Tap label={label} to={0.88} onPress={onPress} style={[styles.round, { backgroundColor: fill }]}>
      <Icon size={21} color={ink} strokeWidth={2.2} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 62 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  button: { marginTop: 10 },
});
