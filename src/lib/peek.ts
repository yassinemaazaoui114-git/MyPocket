/** Whether a hold is showing the amounts right now. */
let peeking = false;
let ended = 0;
const listeners = new Set<() => void>();

export function setPeek(on: boolean) {
  if (peeking === on) return;
  peeking = on;
  if (!on) ended = Date.now();
  listeners.forEach((l) => l());
}
export const isPeeking = () => peeking;
export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** True during a hold and just after, so letting go never counts as a tap. */
export const heldToPeek = () => peeking || Date.now() - ended < 120;
