// The browser preview: copies are downloaded and picked with a file field.
export async function saveToFolder(name: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  return true;
}

export const sendCopy = async (name: string, text: string) => void (await saveToFolder(name, text));
export function clearOutbox() {}

export function pickText() {
  return new Promise<string | null>((done, fail) => {
    const field = document.createElement('input');
    field.type = 'file';
    field.onchange = () => (field.files?.[0] ? field.files[0].text().then(done, fail) : done(null));
    field.oncancel = () => done(null);
    field.click();
  });
}
