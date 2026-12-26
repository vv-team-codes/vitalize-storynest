import type { EkiddyProject } from '../types/ekiddy';

// My Creations storage (user bug, 15 Dec 2026): projects used to live
// only inside one global localStorage state blob. That meant (a) they
// were not keyed to the logged-in private username, (b) another
// browser/device/user saw nothing, and (c) image data URLs could blow
// the ~5 MB localStorage quota, after which saves silently failed and
// creations vanished on reload.
//
// Projects now live in IndexedDB, stamped with the logged-in
// username, so they persist across reload and re-login on the same
// browser/account and only that username's creations are listed.
// Cross-device: engines/cloudSync.ts mirrors each signed-in user's
// projects to Firebase Storage under their account and pulls them
// back on login, so the same library appears on any device. The
// mirror is best-effort; IndexedDB remains the local source of truth.

export function normalizeOwner(username: string | undefined | null): string {
  return (username || '').trim().toLowerCase() || 'guest';
}

export function stampProjectOwner(project: EkiddyProject, username: string): EkiddyProject {
  return { ...project, ownerUsername: normalizeOwner(username) };
}

export function projectsForOwner(projects: EkiddyProject[], username: string): EkiddyProject[] {
  const owner = normalizeOwner(username);
  return projects
    .filter((p) => normalizeOwner(p.ownerUsername) === owner)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function mergeProjects(existing: EkiddyProject[], incoming: EkiddyProject[]): EkiddyProject[] {
  const byId = new Map<string, EkiddyProject>();
  for (const p of existing) byId.set(p.id, p);
  for (const p of incoming) byId.set(p.id, p);
  return [...byId.values()].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export interface ProjectStoreAdapter {
  put(project: EkiddyProject): Promise<void>;
  list(owner: string): Promise<EkiddyProject[]>;
  remove(id: string): Promise<void>;
  clearOwner(owner: string): Promise<void>;
}

/** Save/list/delete through an adapter; used by the app and by tests. */
export function createProjectStore(adapter: ProjectStoreAdapter) {
  return {
    async save(username: string, project: EkiddyProject): Promise<EkiddyProject> {
      const stamped = stampProjectOwner(project, username);
      await adapter.put(stamped);
      return stamped;
    },
    async list(username: string): Promise<EkiddyProject[]> {
      return projectsForOwner(await adapter.list(normalizeOwner(username)), username);
    },
    async remove(id: string): Promise<void> {
      await adapter.remove(id);
    },
    async clear(username: string): Promise<void> {
      await adapter.clearOwner(normalizeOwner(username));
    },
  };
}

// --- IndexedDB adapter (localStorage fallback per username) ---

const DB_NAME = 'ekiddy-creations';
const STORE = 'projects';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('ownerUsername', 'ownerUsername', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function idbRequest<T>(make: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const req = make(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
      }),
  );
}

const fallbackKey = (owner: string) => `ekiddy_projects_v2:${owner}`;

function fallbackList(owner: string): EkiddyProject[] {
  try {
    const raw = localStorage.getItem(fallbackKey(owner));
    const parsed = raw ? (JSON.parse(raw) as EkiddyProject[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function fallbackWrite(owner: string, projects: EkiddyProject[]): void {
  try {
    localStorage.setItem(fallbackKey(owner), JSON.stringify(projects));
  } catch {
    // Quota: IndexedDB is the primary store; this is only a fallback.
  }
}

const indexedDbAdapter: ProjectStoreAdapter = {
  async put(project) {
    try {
      await idbRequest((store) => store.put(project));
    } catch {
      const owner = normalizeOwner(project.ownerUsername);
      fallbackWrite(owner, mergeProjects(fallbackList(owner), [project]));
    }
  },
  async list(owner) {
    try {
      const rows = await idbRequest<EkiddyProject[]>((store) =>
        store.index('ownerUsername').getAll(owner),
      );
      return mergeProjects(rows || [], fallbackList(owner));
    } catch {
      return fallbackList(owner);
    }
  },
  async remove(id) {
    try {
      await idbRequest((store) => store.delete(id));
    } catch {
      // Fall through to fallback cleanup below.
    }
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('ekiddy_projects_v2:')) {
          const owner = key.slice('ekiddy_projects_v2:'.length);
          fallbackWrite(owner, fallbackList(owner).filter((p) => p.id !== id));
        }
      }
    } catch {
      // ignore
    }
  },
  async clearOwner(owner) {
    try {
      const rows = await indexedDbAdapter.list(owner);
      await Promise.all(rows.map((p) => idbRequest((store) => store.delete(p.id))));
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(fallbackKey(owner));
    } catch {
      // ignore
    }
  },
};

export const projectStore = createProjectStore(indexedDbAdapter);
