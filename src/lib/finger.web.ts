// A browser has no such window. Tests put a pretend phone in its place.
type Pretend = { lock: boolean; ask: (title: string) => Promise<boolean> };
const phone = () => (globalThis as { pocketPhone?: Pretend }).pocketPhone;

export const phoneHasLock = async () => phone()?.lock ?? false;
export const askPhone = async (title: string) => (await phone()?.ask(title)) ?? false;
