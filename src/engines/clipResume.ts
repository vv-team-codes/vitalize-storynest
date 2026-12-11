// Resume / reuse for film generation (user rule, 10 Dec 2026):
// NEVER waste credits regenerating a clip that already succeeded.
// Each finished clip is persisted the moment it is ready (the clip
// file itself in IndexedDB when it can be fetched, otherwise its
// URL), keyed by the storyboard identity. A retry, a resume after
// reload, or a new attempt at the same storyboard reuses those
// clips and generates ONLY the remaining ones, then joins one film.

export interface SavedClip {
  url: string;
  prompt: string;
  at: number;
  blob?: Blob;
}

export interface ResumeRecord {
  key: string;
  flow: 'photo' | 'real';
  projectId: string;
  title: string;
  prompt: string;
  photo?: string;
  childName?: string;
  durationLabel: string;
  ratio: string;
  total: number;
  scenes: unknown[];
  clips: Record<number, SavedClip>;
  narration: Record<number, { url: string; blob?: Blob; text?: string; words?: { text: string; start: number; end: number }[] | null }>;
  /** Continuity ledger end frames per scene (data URLs), for resumed films. */
  endFrames?: Record<number, string>;
  createdAt: number;
  updatedAt: number;
  complete?: boolean;
}

const DB_NAME = 'ekiddy-clip-resume';
const STORE = 'films';
const LS_PREFIX = 'ekiddy-clip-resume:';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Small stable fingerprint (two FNV-1a passes) for storyboard identity.
export function fingerprint(parts: string[]): string {
  const text = parts.join('\u0001');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(36)}-${h2.toString(36)}-${text.length.toString(36)}`;
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function lsSave(record: ResumeRecord): void {
  try {
    // localStorage fallback: metadata + clip URLs only (no blobs/photo
    // if too large). IndexedDB above is the primary store.
    const slim: ResumeRecord = {
      ...record,
      photo: record.photo && record.photo.length < 400000 ? record.photo : undefined,
      clips: Object.fromEntries(Object.entries(record.clips).map(([k, v]) => [k, { url: v.url, prompt: v.prompt, at: v.at }])),
      narration: Object.fromEntries(Object.entries(record.narration).map(([k, v]) => [k, { url: v.url }])),
    };
    localStorage.setItem(LS_PREFIX + record.key, JSON.stringify(slim));
  } catch { /* storage full/blocked: IndexedDB copy still stands */ }
}

// Saves are serialised so a narration save and a clip save racing
// each other can never overwrite the other's entry.
let saveChain: Promise<void> = Promise.resolve();
export function saveResume(record: ResumeRecord): Promise<void> {
  record.updatedAt = Date.now();
  saveChain = saveChain.then(async () => {
    await idb('readwrite', (s) => s.put(record));
    lsSave(record);
  });
  return saveChain;
}

export async function loadResume(key: string): Promise<ResumeRecord | null> {
  const fromDb = await idb<ResumeRecord>('readonly', (s) => s.get(key) as IDBRequest<ResumeRecord>);
  if (fromDb) return fromDb;
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    return raw ? (JSON.parse(raw) as ResumeRecord) : null;
  } catch {
    return null;
  }
}

export async function clearResume(key: string): Promise<void> {
  await idb('readwrite', (s) => s.delete(key));
  try { localStorage.removeItem(LS_PREFIX + key); } catch { /* ignore */ }
}

// Only one unfinished film is kept: starting a different storyboard
// supersedes the old unfinished one so it can never auto-resume over
// newer work.
export async function clearOtherResumes(keepKey: string): Promise<void> {
  const all = (await idb<ResumeRecord[]>('readonly', (s) => s.getAll() as IDBRequest<ResumeRecord[]>)) || [];
  for (const r of all) if (r.key !== keepKey) await clearResume(r.key);
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX) && k !== LS_PREFIX + keepKey) localStorage.removeItem(k);
    }
  } catch { /* ignore */ }
}

export async function latestUnfinished(): Promise<ResumeRecord | null> {
  const now = Date.now();
  const all = (await idb<ResumeRecord[]>('readonly', (s) => s.getAll() as IDBRequest<ResumeRecord[]>)) || [];
  let candidates = all.filter((r) => !r.complete && now - r.updatedAt < MAX_AGE_MS);
  if (candidates.length === 0) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_PREFIX)) {
          const r = JSON.parse(localStorage.getItem(k) || 'null') as ResumeRecord | null;
          if (r && !r.complete && now - r.updatedAt < MAX_AGE_MS) candidates.push(r);
        }
      }
    } catch { /* ignore */ }
  }
  candidates = candidates.sort((a, b) => b.updatedAt - a.updatedAt);
  return candidates[0] || null;
}

async function fetchBlob(url: string): Promise<Blob | undefined> {
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const blob = await res.blob();
    return blob.size > 0 ? blob : undefined;
  } catch {
    return undefined;
  }
}

// Persist one finished clip immediately, before generating the next.
export async function saveClip(record: ResumeRecord, index: number, url: string, prompt: string): Promise<void> {
  const blob = url.startsWith('blob:') ? undefined : await fetchBlob(url);
  record.clips[index] = { url, prompt, at: Date.now(), blob };
  await saveResume(record);
}

export async function saveNarration(
  record: ResumeRecord,
  index: number,
  url: string,
  extra?: { blob?: Blob; text?: string; words?: { text: string; start: number; end: number }[] | null }
): Promise<void> {
  const blob = extra?.blob || (await fetchBlob(url));
  record.narration[index] = { url, blob, text: extra?.text, words: extra?.words };
  await saveResume(record);
}

// Playable URL for a saved clip/narration: stored file first (survives
// remote URL expiry), remote URL as fallback.
export function savedUrl(saved?: { url: string; blob?: Blob }): string | null {
  if (!saved) return null;
  if (saved.blob) return URL.createObjectURL(saved.blob);
  return saved.url && !saved.url.startsWith('blob:') ? saved.url : null;
}
