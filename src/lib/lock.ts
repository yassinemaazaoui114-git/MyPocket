// When Pocket is locked. It locks when it starts, and after a minute away. The phone decides who may open it.
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { askPhone, phoneHasLock } from './finger';
import { getState, setSettings } from './store';

const AWAY_MS = 60_000;

/** `covered`: in the background, so nothing shows when the app comes back, until it is known how long that was. */
type Look = 'open' | 'covered' | 'locked';
let look: Look = 'open';
/** The phone's window is up. Typing the PIN there sends Pocket to the background for a moment, which is not leaving. */
let asking = false;
let leftAt = 0;

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
function show(next: Look) {
  look = next;
  listeners.forEach((l) => l());
}
const getLook = () => look;
export const useLook = () => useSyncExternalStore(subscribe, getLook, getLook);

async function ask(title: string) {
  if (asking) return false;
  asking = true;
  try {
    const yes = await askPhone(title);
    if (yes) {
      leftAt = 0;
      if (look !== 'open') show('open');
    }
    return yes;
  } catch {
    return false;
  } finally {
    asking = false;
  }
}

/** Asks to open. Without a lock on the phone there is nothing to ask, so it opens: the owner is never locked out. */
export async function knock() {
  let possible = true;
  try {
    possible = await phoneHasLock();
    if (!possible) setSettings({ lock: false });
  } catch {
    // The phone can't be asked at all. Opens this time, and the setting stays.
    possible = false;
  }
  if (look !== 'locked') return;
  if (!possible) return show('open');
  await ask('Open Pocket');
}

/** Right after the records are read, before anything is drawn. */
export function lockAtStart() {
  if (getState().lock) show('locked');
}

export function watchLeaving() {
  const sub = AppState.addEventListener('change', (now) => {
    if (now === 'background') {
      if (!getState().lock) return;
      leftAt = Date.now();
      if (!asking && look === 'open') show('covered');
    } else if (now === 'active' && leftAt) {
      const away = Date.now() - leftAt;
      leftAt = 0;
      // A clock that was set back can't be used to look inside.
      if (look !== 'locked' && away >= 0 && away < AWAY_MS) {
        if (look === 'covered') show('open');
        return;
      }
      // Back from a cancelled PIN: the Unlock button is there, so it doesn't ask again by itself.
      const again = look !== 'locked' || away >= AWAY_MS;
      show('locked');
      if (again) void knock();
    }
  });
  return () => sub.remove();
}

/** Switches the lock on or off after a yes from the phone, so it surely works before it is needed. `none`: the phone has no lock. */
export async function flipLock(): Promise<'done' | 'kept' | 'none'> {
  const on = getState().lock;
  const possible = await phoneHasLock().catch(() => false);
  if (!possible) {
    if (!on) return 'none';
    setSettings({ lock: false });
    return 'done';
  }
  if (!(await ask(on ? 'Turn the lock off' : 'Turn the lock on'))) return 'kept';
  setSettings({ lock: !on });
  return 'done';
}
