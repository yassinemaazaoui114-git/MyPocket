// Saving a copy of all records, and bringing one back. Nothing is replaced before the file is checked and the owner agrees.
import { router } from 'expo-router';
import { Send, Smartphone, type LucideIcon } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { checkCopy, copyName, makeCopy, type Copy } from '@/lib/copy';
import { pickText, saveToFolder, sendCopy } from '@/lib/copy-file';
import { dayLabel, today } from '@/lib/dates';
import { bringBack, getState, notify, setSettings, undoBringBack, useReplaced, type State } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Button, buzz, Tap, Txt } from './kit';
import { Sheet } from './sheet';

const PROBLEMS = {
  other: 'This isn’t a Pocket copy',
  damaged: 'This copy is damaged',
  newer: 'This copy needs a newer Pocket',
  unread: 'This file couldn’t be opened',
};

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
/** Moves count as entries too. Never amounts, they stay covered. */
const about = (s: State) => `${many(s.places.length, 'place', 'places')}, ${many(s.txs.length + s.moves.length, 'entry', 'entries')}`;
const dayIn = (day: string) => dayLabel(day).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase());

/** One window of the phone at a time. */
function useOneAtATime() {
  const busy = useRef(false);
  return async (job: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await job();
    } finally {
      busy.current = false;
    }
  };
}

export function useSaveCopy() {
  const [step, setStep] = useState<'' | 'where' | 'sent'>('');
  const once = useOneAtATime();
  const close = () => setStep('');
  const kept = () => {
    setSettings({ copied: today() });
    buzz('done');
  };
  const save = (send: boolean) => once(async () => {
    close();
    try {
      const text = makeCopy(getState());
      if (send) {
        await sendCopy(copyName(), text);
        setStep('sent');
      } else if (await saveToFolder(copyName(), text)) {
        kept();
        notify('Copy saved');
      }
    } catch {
      buzz('no');
      notify('The copy wasn’t saved. Try another folder or app.');
    }
  });
  const sheet = step === 'where' ? (
    <Sheet title="Where should it go?" onClose={close}>
      <View>
        <Choice icon={Smartphone} label="A folder on this phone" onPress={() => save(false)} />
        <Choice icon={Send} label="Drive, email or another app" onPress={() => save(true)} />
      </View>
    </Sheet>
  ) : step === 'sent' ? (
    <Sheet title="Did you send the copy?" onClose={close}>
      <Pair no="No" yes="Yes" onNo={close} onYes={() => { close(); kept(); }} />
    </Sheet>
  ) : null;
  return { start: () => setStep('where'), sheet };
}

export function useBringBack() {
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [copy, setCopy] = useState<Copy | null>(null);
  const once = useOneAtATime();
  const close = () => {
    setProblem(null);
    setCopy(null);
  };
  const bring = async (chosen: Copy) => {
    close();
    const undoable = getState().onboarded;
    try {
      await bringBack(chosen.state, chosen.day);
    } catch {
      buzz('no');
      return notify('Nothing was changed. Check your phone’s free space.');
    }
    buzz('done');
    if (undoable) router.dismissTo('/');
    notify('Your records are back', undoable ? undoBringBack : undefined);
  };
  const start = () => once(async () => {
    close();
    let text: string | null;
    try {
      text = await pickText();
    } catch {
      return setProblem('unread');
    }
    if (text === null) return;
    const checked = checkCopy(text);
    if ('problem' in checked) {
      buzz('no');
      return setProblem(checked.problem);
    }
    const { onboarded, places, txs } = getState();
    if (onboarded && (places.length || txs.length)) setCopy(checked.copy);
    else await bring(checked.copy);
  });
  const c = useTheme();
  const sheet = problem ? (
    <Sheet title={PROBLEMS[problem]} onClose={close}>
      <Txt color={c.muted}>Nothing was changed.</Txt>
      <Button label="Choose another" onPress={start} />
    </Sheet>
  ) : copy ? (
    <Sheet title="Replace what’s on this phone?" onClose={close}>
      <Txt color={c.muted} style={styles.text}>The copy from {dayIn(copy.day)} has {about(copy.state)}.{'\n'}This phone has {about(getState())}.</Txt>
      <Txt color={c.muted} style={styles.text}>Anything you added after the copy goes away. You can undo this.</Txt>
      <Pair no="Cancel" yes="Replace" onNo={close} onYes={() => bring(copy)} />
    </Sheet>
  ) : null;
  return { start, sheet };
}

export function useUndoBringBack() {
  const c = useTheme();
  const [asking, setAsking] = useState(false);
  const replaced = useReplaced();
  const close = () => setAsking(false);
  const sheet = asking && replaced ? (
    <Sheet title="Go back to how it was?" onClose={close}>
      <Txt color={c.muted} style={styles.text}>Your records return to how they were just before the copy: {about(replaced)}. Anything added since then goes away.</Txt>
      <Pair
        no="Cancel"
        yes="Go back"
        onNo={close}
        onYes={() => {
          close();
          undoBringBack();
          buzz('done');
          notify('Back to how it was');
        }}
      />
    </Sheet>
  ) : null;
  return { possible: !!replaced, start: () => setAsking(true), sheet };
}

function Choice({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Tap label={label} to={0.985} hitSlop={0} onPress={onPress} style={styles.choice}>
      <Icon size={22} color={c.muted} strokeWidth={2} />
      <Txt size={16} weight={600}>{label}</Txt>
    </Tap>
  );
}

export function Pair({ no, yes, onNo, onYes }: { no: string; yes: string; onNo: () => void; onYes: () => void }) {
  const c = useTheme();
  return (
    <View style={styles.pair}>
      <View style={styles.fill}><Button label={no} fill={c.soft} ink={c.ink} onPress={onNo} /></View>
      <View style={styles.fill}><Button label={yes} onPress={onYes} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  text: { lineHeight: 21 },
  pair: { flexDirection: 'row', gap: 8 },
  choice: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
