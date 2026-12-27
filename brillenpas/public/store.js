// Brillen blijven lokaal bewaard in de browser (IndexedDB).
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('brillenpas', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('glasses', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run(mode, fn) {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction('glasses', mode), req = fn(tx.objectStore('glasses'));
    tx.oncomplete = () => { ok(req.result); db.close(); };
    tx.onabort = tx.onerror = () => { no(tx.error); db.close(); };
  });
}
export const all = () => run('readonly', (s) => s.getAll());
export const put = (g) => run('readwrite', (s) => s.put(g));
export const remove = (id) => run('readwrite', (s) => s.delete(id));
