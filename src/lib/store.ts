import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { addMonths, dayIn, daysIn, monthOf, today } from './dates';
import { guessCurrency, type Milli } from './money';

export type Kind = 'expense' | 'income';
/** `category` is only filled on entries from before places existed. It still names them in the lists. */
export type Tx = { id: string; kind: Kind; amount: Milli; category: string; note: string; day: string; at: number; place: string };
/** Somewhere the owner keeps money. `goal` is 0 when there is none; `start` is what it held before its first entry.
 *  `apart` leaves it out of the full balance and "Can I buy it?". Missing on older records, which means counted. */
export type Place = { id: string; name: string; icon: string; hue: number; goal: Milli; start: Milli; apart?: boolean };
export type Move = { id: string; from: string; to: string; amount: Milli; day: string; at: number };
/** Money that comes or goes every month on day `dom`. `next` is the first day that has not come up yet:
 *  it moves on the moment it does, so no month can come up twice. */
export type Repeat = { id: string; kind: Kind; amount: Milli; note: string; place: string; dom: number; next: string };
/** A month that came up and waits for the owner's yes or no. Its id names the repeat and the day, and becomes the entry's id. */
export type Due = { id: string; kind: Kind; amount: Milli; note: string; place: string; day: string };
type OldGoal = { id: string; name: string; target: Milli; saved: Milli };
export type ThemeMode = 'system' | 'light' | 'dark';

export type State = {
  version: 1;
  onboarded: boolean;
  sample: boolean;
  currency: string;
  theme: ThemeMode;
  haptics: boolean;
  /** Amounts stay covered until the screen is held. */
  hidden: boolean;
  /** Asks for the phone's fingerprint or PIN before showing anything. Belongs to this phone, not to a copy. */
  lock: boolean;
  /** Day of the last copy the owner kept, '' when there is none. */
  copied: string;
  txs: Tx[];
  places: Place[];
  moves: Move[];
  repeats: Repeat[];
  waiting: Due[];
  /** From before places existed. Read once by `toPlaces`, then left as they were. */
  opening: Milli;
  budgets: Record<string, Milli>;
  goals: OldGoal[];
};

const KEY = 'pocket.v1';
/** The records exactly as they were before they were sorted into places. */
const BEFORE = `${KEY}.before-places`;
/** The records exactly as they were before a copy was brought back over them. */
const REPLACED = `${KEY}.before-copy`;

export const blank = (): State => ({
  version: 1, onboarded: false, sample: false, currency: guessCurrency(), theme: 'system', haptics: true, hidden: true, lock: false, copied: '', txs: [], places: [], moves: [], repeats: [], waiting: [], opening: 0, budgets: {}, goals: [],
});

let count = 0;
const newId = () => `${Date.now().toString(36)}-${(count++).toString(36)}`;

let state = blank();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// ─── Undo bar ───────────────────────────────────────────────────────────────

/** `undo` is what the button does. It says Undo unless `label` says otherwise. */
export type Notice = { text: string; undo?: () => void; label?: string; stamp: number };
let notice: Notice | null = null;

export function notify(text: string, undo?: () => void, label?: string) {
  notice = { text, undo, label, stamp: Date.now() };
  emit();
}
export function clearNotice() {
  notice = null;
  emit();
}

// ─── Saving ─────────────────────────────────────────────────────────────────

// Writes run one after another, so an older save can never land on top of a newer one.
let writing: Promise<void> = Promise.resolve();
/** Resolves once everything changed so far is on the phone. */
export const written = () => writing;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  emit();
  const json = JSON.stringify(state);
  writing = writing.then(() => AsyncStorage.setItem(KEY, json)).catch(() => notify("Couldn't save to your phone. Check its free space."));
}

/** Older records: everything goes into one first place, and each goal becomes a place holding what was saved for it. */
function toPlaces(old: State): State {
  if (!old.opening && !old.txs.length && !old.goals.length) return { ...old, places: [], moves: [] };
  const main: Place = { id: newId(), name: 'My money', icon: 'wallet', hue: 0, goal: 0, start: old.opening };
  return {
    ...old,
    txs: old.txs.map((t) => ({ ...t, place: main.id })),
    places: [main, ...old.goals.map((g, i) => ({ id: g.id, name: g.name, icon: 'piggy-bank', hue: i + 1, goal: g.target, start: 0 }))],
    moves: old.goals.filter((g) => g.saved > 0).map((g) => ({ id: newId(), from: main.id, to: g.id, amount: g.saved, day: today(), at: Date.now() })),
  };
}

// ─── Bringing back a copy ───────────────────────────────────────────────────

/** What the last copy replaced, kept on the phone so it can be undone later. */
let replaced: State | null = null;
export const useReplaced = () => useSyncExternalStore(subscribe, () => replaced, () => replaced);

function readReplaced(json: string | null): State | null {
  try {
    return json ? { ...blank(), ...(JSON.parse(json) as Partial<State>) } : null;
  } catch {
    return null;
  }
}

/** The money side of the state. Theme, vibration, covering and the lock belong to the phone, not to the copy. */
const records = ({ sample, currency, txs, places, moves, repeats, waiting, opening, budgets, goals }: State) => ({ sample, currency, txs, places, moves, repeats, waiting, opening, budgets, goals });

/** Puts a checked copy in place. What was here is stored first; if that fails, nothing changes and this throws. */
export async function bringBack(copy: State, day: string) {
  if (!state.onboarded) {
    set({ ...copy, onboarded: true, lock: state.lock, copied: day });
    return catchUp();
  }
  const old = state;
  await AsyncStorage.setItem(REPLACED, JSON.stringify(old));
  replaced = old;
  set(records(copy));
  catchUp();
}

/** Returns to the records from before the last copy was brought back. */
export function undoBringBack() {
  if (!replaced) return;
  const old = replaced;
  replaced = null;
  set(records(old));
  catchUp();
  // The safety copy goes only after the records are written.
  writing = writing.then(() => AsyncStorage.removeItem(REPLACED)).catch(() => {});
}

/** Runs once at start-up. Unreadable data is kept under another key instead of being overwritten. */
export async function load() {
  let json: string | null = null;
  try {
    json = await AsyncStorage.getItem(KEY);
    if (json) {
      const saved = JSON.parse(json) as Partial<State>;
      const full = { ...blank(), ...saved };
      if (saved.places) state = full;
      else {
        const sorted = toPlaces(full);
        await AsyncStorage.setItem(BEFORE, json);
        set(sorted);
      }
    }
    replaced = readReplaced(await AsyncStorage.getItem(REPLACED));
  } catch {
    if (json) await AsyncStorage.setItem(`${KEY}.unreadable`, json).catch(() => {});
    notify("Your saved data couldn't be read.");
  }
  catchUp();
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getState = () => state;
export const useStore = () => useSyncExternalStore(subscribe, getState, getState);
export const useNotice = () => useSyncExternalStore(subscribe, () => notice, () => notice);

// ─── Changes ────────────────────────────────────────────────────────────────

export const setSettings = (patch: Partial<Pick<State, 'copied' | 'currency' | 'theme' | 'haptics' | 'hidden' | 'lock' | 'onboarded'>>) => set(patch);

export function addTx(tx: Omit<Tx, 'id' | 'at'>) {
  const full: Tx = { ...tx, id: newId(), at: Date.now() };
  set({ txs: [full, ...state.txs] });
  return full;
}
export const updateTx = (id: string, patch: Partial<Tx>) => set({ txs: state.txs.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
export function removeTx(id: string) {
  const gone = state.txs.find((t) => t.id === id);
  set({ txs: state.txs.filter((t) => t.id !== id) });
  return () => {
    if (gone && !state.txs.some((t) => t.id === id)) set({ txs: [...state.txs, gone] });
  };
}

// ─── Every month ────────────────────────────────────────────────────────────

/** Puts every day that came up since the last time in the waiting list, also for months when the app stayed closed. */
export function catchUp() {
  const now = today();
  if (!state.repeats.some((r) => r.next <= now)) return;
  const came: Due[] = [];
  const repeats = state.repeats.map((r) => {
    let next = r.next;
    while (next <= now) {
      came.push({ id: `${r.id}:${next}`, kind: r.kind, amount: r.amount, note: r.note, place: r.place, day: next });
      next = dayIn(addMonths(monthOf(next), 1), r.dom);
    }
    return { ...r, next };
  });
  const fresh = came.filter((d) => !state.waiting.some((w) => w.id === d.id) && !state.txs.some((t) => t.id === d.id));
  set({ repeats, waiting: [...state.waiting, ...fresh].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)) });
}

/** What needs an answer. Days still ahead are left out: they can only come from a phone whose date was wrong for a while. */
export const waitingIn = (s: State) => s.waiting.filter((d) => d.day <= today());

/** Yes adds them as entries on their own day, no drops them. Returns the undo. */
export function answer(ids: string[], yes: boolean) {
  const asked = state.waiting.filter((d) => ids.includes(d.id));
  const at = Date.now();
  const added: Tx[] = yes ? asked.filter((d) => !state.txs.some((t) => t.id === d.id)).map((d, i) => ({ ...d, category: '', at: at + i })) : [];
  set({ txs: [...added, ...state.txs], waiting: state.waiting.filter((d) => !ids.includes(d.id)) });
  return () => set({
    txs: state.txs.filter((t) => !added.some((a) => a.id === t.id)),
    waiting: [...asked, ...state.waiting].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)),
  });
}

/** Starts repeating. When the first day is today it is added at once, because the owner is entering it right now. */
export function addRepeat(repeat: Omit<Repeat, 'id'>) {
  const id = newId();
  const { next, dom, ...entry } = repeat;
  const first: Tx[] = next === today() ? [{ ...entry, id: `${id}:${next}`, category: '', day: next, at: Date.now() }] : [];
  set({ txs: [...first, ...state.txs], repeats: [...state.repeats, { ...repeat, id, next: first.length ? dayIn(addMonths(monthOf(next), 1), dom) : next }] });
  return () => set({ txs: state.txs.filter((t) => t.id !== first[0]?.id), repeats: state.repeats.filter((r) => r.id !== id) });
}
/** Only what comes next changes. Entries already added, and months still waiting, stay as they are. */
export const updateRepeat = (id: string, patch: Partial<Repeat>) => set({ repeats: state.repeats.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
export function removeRepeat(id: string) {
  const gone = state.repeats.find((r) => r.id === id);
  set({ repeats: state.repeats.filter((r) => r.id !== id) });
  return () => {
    if (gone && !state.repeats.some((r) => r.id === id)) set({ repeats: [...state.repeats, gone] });
  };
}

// ─── Places ─────────────────────────────────────────────────────────────────

export type PlaceEdit = Pick<Place, 'name' | 'icon' | 'goal' | 'apart'>;

export function savePlace(id: string | undefined, edit: PlaceEdit) {
  if (id) return set({ places: state.places.map((p) => (p.id === id ? { ...p, ...edit } : p)) });
  // The first colour nobody has, counting on when all are taken.
  let hue = 0;
  while (state.places.some((p) => p.hue === hue)) hue++;
  set({ places: [...state.places, { id: newId(), hue, start: 0, ...edit }] });
}

/** Deletes a place. Its money and entries go to `heir`; without one they are deleted too. Returns the undo. */
export function removePlace(id: string, heir: string | null) {
  const { places, txs, moves, repeats, waiting } = state;
  const gone = places.find((p) => p.id === id);
  const pass = (place: string) => (place === id && heir ? heir : place);
  const passed = <T extends { place: string }>(list: T[]) => (heir ? list.map((x) => (x.place === id ? { ...x, place: heir } : x)) : list.filter((x) => x.place !== id));
  set({
    places: places.filter((p) => p.id !== id).map((p) => (p.id === heir && gone ? { ...p, start: p.start + gone.start } : p)),
    txs: passed(txs),
    repeats: passed(repeats),
    waiting: passed(waiting),
    // A move between the two places now stays inside one, so it disappears.
    moves: moves.map((m) => ({ ...m, from: pass(m.from), to: pass(m.to) })).filter((m) => m.from !== m.to && m.from !== id && m.to !== id),
  });
  return () => set({ places, txs, moves, repeats, waiting });
}

export function addMove(from: string, to: string, amount: Milli) {
  const move: Move = { id: newId(), from, to, amount, day: today(), at: Date.now() };
  set({ moves: [move, ...state.moves] });
  return () => set({ moves: state.moves.filter((m) => m.id !== move.id) });
}

function dropCopies() {
  replaced = null;
  writing = writing.then(() => AsyncStorage.multiRemove([BEFORE, REPLACED])).catch(() => {});
}

/** Clears the money records. Currency and other preferences stay. */
export function clearRecords() {
  dropCopies();
  set({ sample: false, txs: [], places: [], moves: [], repeats: [], waiting: [], opening: 0, budgets: {}, goals: [] });
}
/** Back to the welcome screen with nothing stored. */
export function eraseAll() {
  dropCopies();
  set(blank());
}

// ─── Reading ────────────────────────────────────────────────────────────────

const total = (txs: Tx[]) => txs.reduce((sum, t) => sum + t.amount, 0);
/** What a place holds: its start, plus money in, minus money out, plus and minus what was moved. */
export function heldIn(s: State, place: Place) {
  const entries = s.txs.reduce((sum, t) => (t.place !== place.id ? sum : t.kind === 'income' ? sum + t.amount : sum - t.amount), place.start);
  return s.moves.reduce((sum, m) => sum + (m.to === place.id ? m.amount : 0) - (m.from === place.id ? m.amount : 0), entries);
}
export const countedIn = (s: State) => s.places.filter((p) => !p.apart);
/** The full balance, without the places the owner left out. */
export const balanceOf = (s: State) => countedIn(s).reduce((sum, p) => sum + heldIn(s, p), 0);
export const inMonth = (s: State, month: string, kind: Kind) => s.txs.filter((t) => t.kind === kind && monthOf(t.day) === month);
export const spentIn = (s: State, month: string) => total(inMonth(s, month, 'expense'));
export const newestFirst = (txs: Tx[]) => [...txs].sort((a, b) => (a.day === b.day ? b.at - a.at : a.day < b.day ? 1 : -1));

/** What was spent from each place. */
export function byPlace(s: State, month: string) {
  const sums: Record<string, Milli> = {};
  for (const t of inMonth(s, month, 'expense')) sums[t.place] = (sums[t.place] ?? 0) + t.amount;
  return sums;
}

/** Running total for each day of the month, from day 1 to `upTo`. */
export function runningTotal(s: State, month: string, upTo: number) {
  const days = new Array<number>(upTo).fill(0);
  for (const t of inMonth(s, month, 'expense')) {
    const i = Number(t.day.slice(8)) - 1;
    if (i < upTo) days[i] += t.amount;
  }
  let sum = 0;
  return days.map((d) => (sum += d));
}

// ─── Sample data ────────────────────────────────────────────────────────────

/** Six invented months, marked as a sample on the home screen until cleared. */
export function loadSample(currency: string) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const now = today();
  const place = (name: string, icon: string, hue: number, goal = 0, start = 0): Place => ({ id: newId(), name, icon, hue, goal, start });
  const everyday = place('Everyday', 'wallet', 0, 0, 640_000);
  const savings = place('Savings', 'piggy-bank', 1);
  const pc = place('PC', 'monitor', 2, 500_000);
  const txs: Tx[] = [];
  const moves: Move[] = [];
  let at = Date.now() - 1e7;
  const add = (kind: Kind, day: string, amount: number, note: string) => {
    if (day <= now) txs.push({ id: newId(), kind, category: '', note, day, place: everyday.id, at: at++, amount: Math.round(amount * 100) * 10 });
  };
  for (let back = 5; back >= 0; back--) {
    const month = addMonths(monthOf(now), -back);
    const on = (d: number) => `${month}-${String(d).padStart(2, '0')}`;
    add('income', on(1), 2150, 'Salary');
    moves.push({ id: newId(), from: everyday.id, to: savings.id, amount: 200_000, day: on(1), at: at++ });
    if (back < 3) moves.push({ id: newId(), from: everyday.id, to: pc.id, amount: 60_000, day: on(1), at: at++ });
    add('expense', on(1), 780, 'Rent');
    add('expense', on(4), 46 + rand() * 18, 'Electricity');
    add('expense', on(9), 24.99, 'Phone');
    if (back === 3) add('expense', on(17), 214.5, 'Train and hotel');
    for (let d = 1; d <= daysIn(month); d++) {
      const r = rand();
      if (d % 4 === 2) add('expense', on(d), 22 + rand() * 38, 'Groceries');
      if (r < 0.34) add('expense', on(d), r < 0.15 ? 2.8 + rand() * 2 : 9 + rand() * 14, r < 0.15 ? 'Coffee' : 'Eating out');
      if (d % 7 === 3) add('expense', on(d), 12 + rand() * 8, 'Weekly pass');
      if (r > 0.88) add('expense', on(d), 9 + rand() * 24, 'Cinema');
      if (r > 0.8 && r < 0.85) add('expense', on(d), 18 + rand() * 52, 'Shopping');
      if (d === 12) add('expense', on(d), 14.2, 'Pharmacy');
    }
  }
  set({
    onboarded: true, sample: true, currency, txs: txs.reverse(), moves: moves.reverse(), places: [everyday, savings, pc], repeats: [], waiting: [], opening: 0, budgets: {}, goals: [],
  });
}
