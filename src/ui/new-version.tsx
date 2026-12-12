// New versions download by themselves after the app has opened, so opening never waits for the internet.
// The one that is running stays until the app is opened again, or until the owner taps "Open it".
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { notify, useNotice, written } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Pair } from './copies';
import { Button, Txt } from './kit';
import { Sheet } from './sheet';

/** The colour of the opening animation, which plays right after. */
const NAVY = '#172437';

/** Restarts into the downloaded version, once every record is on the phone. */
async function openNew() {
  try {
    await written();
    await Updates.reloadAsync({ reloadScreenOptions: { backgroundColor: NAVY, spinner: { enabled: false } } });
  } catch {
    notify('You’ll have it the next time you open Pocket');
  }
}

/** Says it once, on Home only, so it never interrupts an amount being typed or hides an Undo. */
export function useTellNewVersion(awake: boolean) {
  const { isUpdatePending } = Updates.useUpdates();
  const home = usePathname() === '/';
  const busy = !!useNotice();
  const told = useRef(false);
  useEffect(() => {
    if (!awake || !isUpdatePending || !home || busy || told.current) return;
    told.current = true;
    notify('New version ready', openNew, 'Open it');
  }, [awake, isUpdatePending, home, busy]);
}

/** The Version row in Settings. */
export function useVersion() {
  const c = useTheme();
  const { isUpdatePending } = Updates.useUpdates();
  const [step, setStep] = useState<'' | 'looking' | 'ready' | 'newest' | 'failed'>('');
  const close = () => setStep('');
  const look = async () => {
    if (step === 'looking') return;
    if (isUpdatePending) return setStep('ready');
    setStep('looking');
    try {
      const found = await Updates.checkForUpdateAsync();
      if (!found.isAvailable && !found.isRollBackToEmbedded) return setStep('newest');
      await Updates.fetchUpdateAsync();
      setStep('ready');
    } catch {
      setStep('failed');
    }
  };
  const sheet = step === 'ready' ? (
    <Sheet title="New version ready" onClose={close}>
      <Txt color={c.muted}>Your records stay as they are.</Txt>
      <Pair no="Later" yes="Open it" onNo={close} onYes={() => { close(); void openNew(); }} />
    </Sheet>
  ) : step === 'newest' ? (
    <Sheet title="You have the newest version" onClose={close}><Button label="OK" onPress={close} /></Sheet>
  ) : step === 'failed' ? (
    <Sheet title="Couldn’t look right now" onClose={close}>
      <Txt color={c.muted}>Pocket works as usual. Try again when you’re online.</Txt>
      <Button label="OK" onPress={close} />
    </Sheet>
  ) : null;
  const value = step === 'looking' ? 'Looking…' : isUpdatePending ? 'New one ready' : Constants.expoConfig?.version ?? '';
  return { value, look, sheet };
}
