import { Redirect } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { today } from '@/lib/dates';
import { toMilli } from '@/lib/money';
import { addTx, balanceOf, countedIn, notify, removeTx, useStore, type Place } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { AmountDisplay, Keypad } from '@/ui/amount';
import { Expand } from '@/ui/expand';
import { Button, buzz, COLUMN, GLIDE, GUTTER, IconButton, Tap, Txt } from '@/ui/kit';
import { Wallet } from '@/ui/wallet';
import { CREST, Wave } from '@/ui/wave';

type Answer = 'yes' | 'no';

/** Type a price, get a yes or a no from all counted money together. The balance is never shown. */
export default function Buy() {
  const c = useTheme();
  const s = useStore();
  const [typed, setTyped] = useState('');
  const [shake, setShake] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const places = countedIn(s);
  const amount = toMilli(typed);
  if (!places.length) return <Redirect href="/" />;

  const ask = () => {
    if (!amount) {
      buzz('no');
      return setShake((n) => n + 1);
    }
    const result = amount <= balanceOf(s) ? 'yes' : 'no';
    setAnswer(result);
    setTimeout(() => buzz(result === 'yes' ? 'done' : 'no'), 320);
  };

  return (
    <Expand
      from="buy"
      title="Can I buy it?"
      fill={c.navy}
      ink={c.onNavy}
      cover={answer !== null && ((close) => (
        <Reply
          answer={answer}
          places={places}
          onClose={() => close()}
          onAgain={() => {
            setAnswer(null);
            setTyped('');
          }}
          onBought={(place) => {
            const tx = addTx({ kind: 'expense', amount, place: place.id, category: '', note: '', day: today() });
            close(() => notify(`Taken from ${place.name}`, () => void removeTx(tx.id)));
          }}
        />
      ))}
    >
      {() => (
        <>
          <View style={styles.amount}><AmountDisplay typed={typed} shake={shake} label="Price" ink={c.onNavy} /></View>
          <Keypad value={typed} ink={c.onNavy} onChange={setTyped} />
          <View style={styles.button}><Button label="Ask" fill={c.note} ink={c.navy} onPress={ask} /></View>
        </>
      )}
    </Expand>
  );
}

type ReplyProps = { answer: Answer; places: Place[]; onClose: () => void; onAgain: () => void; onBought: (place: Place) => void };

/** The answer floods up from below in its own colour, and the wallet acts it out. Where the money came from is asked only after buying. */
function Reply({ answer, places, onClose, onAgain, onBought }: ReplyProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const tall = height + CREST * 2;
  const [picking, setPicking] = useState(false);
  const flood = useSharedValue(0);
  const words = useSharedValue(0);
  const front = useSharedValue(1);
  const back = useSharedValue(1);
  const clasp = useSharedValue(1);
  const side = useSharedValue(0);

  useEffect(() => {
    flood.set(withTiming(1, { duration: 560, easing: GLIDE }));
    words.set(withDelay(260, withTiming(1, { duration: 380, easing: GLIDE })));
    if (answer === 'no') {
      // Shut tight, and a shake of the head.
      back.set(withDelay(250, withTiming(0.05, { duration: 220 })));
      front.set(withDelay(200, withTiming(0.05, { duration: 220 })));
      side.set(withDelay(480, withSequence(withRepeat(withSequence(withTiming(-11, { duration: 80 }), withTiming(11, { duration: 80 })), 3), withSpring(0))));
    } else {
      // Offers a note.
      front.set(withDelay(420, withSpring(2.1, { damping: 9, stiffness: 130 })));
      clasp.set(withDelay(380, withSequence(withTiming(1.25, { duration: 120 }), withSpring(1, { damping: 9, stiffness: 300 }))));
    }
  }, [answer, back, clasp, flood, front, side, words]);

  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - flood.value) * tall - CREST * flood.value }] }));
  const appear = useAnimatedStyle(() => ({ opacity: words.value, transform: [{ translateY: (1 - words.value) * 26 }] }));
  const sway = useAnimatedStyle(() => ({ transform: [{ translateX: side.value }] }));

  const fill = answer === 'yes' ? c.note : c.overFill;
  const ink = c.navy;
  const [word, line] = answer === 'yes' ? ['Yes', 'Go for it.'] : ['Not now', 'There isn’t enough.'];
  return (
    <View style={styles.reply}>
      <Animated.View pointerEvents="none" style={[styles.flood, rise]}><Wave width={width} height={tall} fill={fill} lean="right" /></Animated.View>
      <Animated.View style={[styles.replyBody, { paddingTop: insets.top + 6, paddingBottom: Math.max(insets.bottom, 10) + 6 }, appear]}>
        <View style={styles.close}><IconButton icon={X} label="Close" color={ink} onPress={onClose} /></View>
        {picking ? (
          <ScrollView showsVerticalScrollIndicator={false} style={styles.fill} contentContainerStyle={styles.pick}>
            <Txt role="heading" size={24} weight={700} color={ink} align="center">Where did you take it from?</Txt>
            <View style={styles.chips}>
              {places.map((p) => (
                <Tap key={p.id} label={`From ${p.name}`} onPress={() => onBought(p)} style={[styles.chip, { backgroundColor: ink }]}>
                  <Txt weight={700} color={fill} numberOfLines={1}>{p.name}</Txt>
                </Tap>
              ))}
            </View>
          </ScrollView>
        ) : (
        <View aria-live="polite" style={styles.words}>
          <Animated.View style={sway}><Wallet size={190} back={back} front={front} clasp={clasp} line={ink} light={c.pine} deep={c.surface === '#172437' ? '#EAF7F0' : c.surface} /></Animated.View>
          <Txt role="heading" size={46} weight={700} color={ink} align="center">{word}</Txt>
          <Txt size={17} color={ink} align="center">{line}</Txt>
        </View>
        )}
        {!picking && <View style={styles.buttons}>
          {answer !== 'no' && <Button label="I bought it" fill={ink} ink={fill} onPress={() => (places.length > 1 ? setPicking(true) : onBought(places[0]))} />}
          <Button label="Ask about something else" fill={answer === 'no' ? ink : `${ink}1F`} ink={answer === 'no' ? fill : ink} onPress={onAgain} />
        </View>}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  amount: { flex: 1, justifyContent: 'center' },
  fill: { flex: 1 },
  pick: { flexGrow: 1, justifyContent: 'center', gap: 20, paddingBottom: 50 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: { minHeight: 46, borderRadius: 23, justifyContent: 'center', paddingHorizontal: 18 },
  button: { marginTop: 10 },
  reply: { flex: 1, overflow: 'hidden' },
  flood: { position: 'absolute', left: 0, top: 0 },
  replyBody: { flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER },
  close: { alignSelf: 'flex-end', marginRight: -11 },
  words: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 30 },
  buttons: { gap: 10 },
});
