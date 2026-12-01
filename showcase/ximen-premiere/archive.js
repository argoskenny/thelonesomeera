// Only the small progress record is synchronous. Film stills live under unique
// keys so an interrupted retake cannot replace the previous usable picture.
const KEY = 'ximen-picture-house/v1';
const frameNames = ['entryPhoto', 'photo'];
const image = (value) => typeof value === 'string' && value.startsWith('data:image/jpeg;base64,');
const sites = new Set(['exit', 'red', 'cinema', 'ink', 'sound', 'park']);
const initial = () => ({
  ticket: false,
  entryPhoto: '',
  photo: '',
  title: '',
  colors: [],
  track: '',
  finished: false,
  discoveries: [],
  site: 'exit',
  time: 'day',
  muted: true,
  low: false,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
});
let database;
function db() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const req = indexedDB.open('ximen-picture-house', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('stills');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    }).catch((error) => {
      database = null;
      throw error;
    });
  return database;
}
async function frameOp(mode, action) {
  const store = await db();
  return new Promise((resolve, reject) => {
    const tx = store.transaction('stills', mode);
    const request = action(tx.objectStore('stills'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = tx.onerror = () => reject(tx.error || new Error('Film storage unavailable'));
  });
}
function check(record) {
  const p = initial();
  if (!record || record.version !== 1) return p;
  for (const key of ['ticket', 'finished', 'muted', 'low', 'reduced'])
    if (typeof record[key] === 'boolean') p[key] = record[key];
  for (const key of frameNames) if (image(record[key])) p[key] = record[key];
  if (typeof record.title === 'string') p.title = record.title.slice(0, 24);
  if (
    Array.isArray(record.colors) &&
    record.colors.length === 2 &&
    record.colors.every((c) => /^#[\da-f]{6}$/i.test(c))
  )
    p.colors = record.colors;
  if (['steps', 'shutter'].includes(record.track)) p.track = record.track;
  if (Array.isArray(record.discoveries))
    p.discoveries = [
      ...new Set(record.discoveries.filter((d) => ['dusk', 'misprint', 'chimney'].includes(d))),
    ];
  if (sites.has(record.site)) p.site = record.site;
  if (['day', 'dusk', 'night'].includes(record.time)) p.time = record.time;
  return p;
}
export async function openArchive() {
  let raw = null,
    issue = '';
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) raw = JSON.parse(stored);
  } catch {
    issue = '暫時無法讀取本機存檔。';
  }
  const state = check(raw),
    refs = {};
  if (raw?.version === 1)
    for (const name of frameNames) {
      const ref = raw.frames?.[name];
      if (typeof ref !== 'string') continue;
      try {
        const still = await frameOp('readonly', (store) => store.get(ref));
        if (!image(still)) throw new Error('Missing still');
        state[name] = still;
        refs[name] = ref;
      } catch {
        issue = '有一格底片無法讀取，可以回到原地重新拍攝。';
      }
    }
  function write(patch, frames = refs) {
    const next = { ...state, ...patch };
    const metadata = { ...next, version: 1, frames: { ...frames } };
    for (const name of frameNames) if (frames[name]) delete metadata[name];
    try {
      localStorage.setItem(KEY, JSON.stringify(metadata));
    } catch {
      return false;
    }
    Object.assign(state, patch);
    return true;
  }
  async function writePhoto(patch) {
    const name = frameNames.find((k) => image(patch[k]));
    if (!name) return write(patch);
    const ref =
      name +
      '/' +
      (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
    const previous = refs[name];
    const clear = (key) => frameOp('readwrite', (s) => s.delete(key)).catch(() => {});
    try {
      await frameOp('readwrite', (s) => s.put(patch[name], ref));
    } catch {
      const fallback = { ...refs };
      delete fallback[name];
      if (!write(patch, fallback)) return false;
      delete refs[name];
      if (previous) void clear(previous);
      return true;
    }
    if (!write(patch, { ...refs, [name]: ref })) {
      void clear(ref);
      return false;
    }
    refs[name] = ref;
    if (previous) void clear(previous);
    return true;
  }
  return { state, write, writePhoto, issue };
}
