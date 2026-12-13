// A copy of all records as one file: making its text, and checking a file before it may replace anything.
import { today } from './dates';
import { blank, type Due, type Move, type Place, type Repeat, type State, type Tx } from './store';

const FORMAT = 1;
export type Copy = { day: string; state: State };
export type Checked = { copy: Copy } | { problem: 'other' | 'damaged' | 'newer' };

/** A short fingerprint of the records, so a changed or half-saved file is noticed. */
function print(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown) => typeof v === 'string';
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
const isWhole = (v: unknown) => Number.isSafeInteger(v);
const isSum = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
const isTime = (v: unknown) => Number.isFinite(v);

/** True when every entry is complete and belongs to a place that exists. */
function sound(s: Loose): s is State {
  const { places, txs, moves, repeats, waiting, goals, budgets } = s;
  if (!Array.isArray(places) || !Array.isArray(txs) || !Array.isArray(moves) || !Array.isArray(repeats) || !Array.isArray(waiting) || !Array.isArray(goals) || !isObject(budgets)) return false;
  if (!isText(s.currency) || !isWhole(s.opening)) return false;
  if (![...places, ...txs, ...moves, ...repeats, ...waiting].every((x) => isObject(x) && isText(x.id))) return false;
  const ids = new Set((places as Place[]).map((p) => p.id));
  const once = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size === list.length;
  return (
    once(places) && once(txs) && once(moves) && once(repeats) && once(waiting) &&
    (places as Place[]).every((p) => isText(p.name) && isText(p.icon) && isSum(p.hue) && isSum(p.goal) && isWhole(p.start) && (p.apart === undefined || typeof p.apart === 'boolean')) &&
    (txs as Tx[]).every((t) => (t.kind === 'expense' || t.kind === 'income') && isSum(t.amount) && isText(t.note) && isText(t.category) && isDay(t.day) && isTime(t.at) && ids.has(t.place)) &&
    (moves as Move[]).every((m) => isSum(m.amount) && isDay(m.day) && isTime(m.at) && ids.has(m.from) && ids.has(m.to)) &&
    [...(repeats as Repeat[]), ...(waiting as Due[])].every((r) => (r.kind === 'expense' || r.kind === 'income') && isSum(r.amount) && isText(r.note) && ids.has(r.place)) &&
    (repeats as Repeat[]).every((r) => isWhole(r.dom) && r.dom >= 1 && r.dom <= 31 && isDay(r.next)) &&
    (waiting as Due[]).every((d) => isDay(d.day))
  );
}

export function checkCopy(text: string): Checked {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    // A copy that was cut short still starts like one.
    return { problem: text.trimStart().startsWith('{"app":"pocket"') ? 'damaged' : 'other' };
  }
  if (!isObject(file) || file.app !== 'pocket') return { problem: 'other' };
  if (typeof file.format === 'number' && file.format > FORMAT) return { problem: 'newer' };
  if (file.format !== FORMAT || !isDay(file.day) || !isObject(file.records) || file.print !== print(JSON.stringify(file.records))) return { problem: 'damaged' };
  const state = { ...blank(), ...file.records };
  return sound(state) ? { copy: { day: file.day, state } } : { problem: 'damaged' };
}

/** The file's text. It is checked like any other copy first, so a copy that couldn't be brought back is never saved. */
export function makeCopy(state: State) {
  const records = JSON.parse(JSON.stringify(state)) as State;
  const text = JSON.stringify({ app: 'pocket', format: FORMAT, day: today(), print: print(JSON.stringify(records)), records });
  if (!('copy' in checkCopy(text))) throw new Error('These records do not pass the check');
  return text;
}

export const copyName = () => `Pocket ${today()}.json`;
