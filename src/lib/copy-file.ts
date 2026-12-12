// Where copies go and come from on the phone. The browser has its own version in copy-file.web.ts.
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

const MIME = 'application/json';
/** Far more than a lifetime of records. Anything bigger is some other file. */
const MOST = 30_000_000;
const outbox = () => new Directory(Paths.cache, 'copies');

/** Saves into a folder the owner picks, then reads it back. False when they changed their mind. */
export async function saveToFolder(name: string, text: string) {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (e) {
    if (/cancel/i.test(`${(e as { code?: string }).code} ${(e as Error).message}`)) return false;
    throw e;
  }
  const file = folder.createFile(name, MIME);
  await file.write(text);
  if ((await file.text()) !== text) throw new Error('The saved file differs');
  return true;
}

/** Opens the phone's share window. Android doesn't tell whether anything was sent. */
export async function sendCopy(name: string, text: string) {
  clearOutbox();
  const folder = outbox();
  folder.create({ intermediates: true });
  const file = new File(folder, name);
  await file.write(text);
  await shareAsync(file.uri, { mimeType: MIME });
}

/** Removes the file made for sharing. */
export function clearOutbox() {
  const folder = outbox();
  if (folder.exists) folder.delete();
}

/** The text of a file the owner picks, or null when they changed their mind. */
export async function pickText() {
  // Every kind of file is offered, because mail and Drive often forget what kind it was.
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  if (picked.canceled) return null;
  return picked.result.size > MOST ? '' : picked.result.text();
}
