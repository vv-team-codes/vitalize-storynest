import { firebaseAuth } from '../lib/firebase';
import type { EkiddyProject } from '../types/ekiddy';

// Cloud library (user request, 26 Dec 2026): a signed-in user's
// creations must survive refresh, a new browser and a new device.
// Projects persist locally in IndexedDB; this module mirrors them
// to Vercel Blob through the site's own /api/cloud-library endpoint
// (the endpoint verifies the user's Firebase ID token and stores
// files under users/<uid>/projects/<id>/), so a login anywhere
// pulls the same library down. Everything is best-effort: if the
// Blob store is not connected yet or the user is signed out, every
// call quietly no-ops and the local library keeps working as before.

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const CLOUD_URL = `${API_BASE}/api/cloud-library`;
const PART_BYTES = 2_500_000; // ~3.3 MB as base64 — safely under the request limit

type CloudFilm = { extension: string; srt?: string; madeAt: string; cloud?: boolean; parts?: number };
type ParsedProject = Omit<EkiddyProject, 'film'> & { film?: CloudFilm & { video?: Blob } };

async function call(payload: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(CLOUD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, idToken }),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const pushedKey = (uid: string) => `ekiddy_cloud_pushed_v1:${uid}`;

function pushedMap(uid: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(pushedKey(uid)) || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function markPushed(uid: string, project: EkiddyProject): void {
  try {
    const map = pushedMap(uid);
    map[project.id] = project.updatedAt;
    localStorage.setItem(pushedKey(uid), JSON.stringify(map));
  } catch {
    // ignore
  }
}

function base64(bytes: Uint8Array): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

function fromBase64(data: string): Uint8Array {
  const bin = atob(data);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Upload one project (and its film file, in parts) to the user's cloud library. */
export async function pushProjectToCloud(project: EkiddyProject): Promise<boolean> {
  const user = firebaseAuth.currentUser;
  if (!user) return false;
  if (pushedMap(user.uid)[project.id] === project.updatedAt) return true; // already mirrored
  const copy: ParsedProject = { ...project };
  if (project.film?.video instanceof Blob) {
    const buf = new Uint8Array(await project.film.video.arrayBuffer());
    const parts = Math.max(1, Math.ceil(buf.length / PART_BYTES));
    for (let i = 0; i < parts; i++) {
      const slice = buf.subarray(i * PART_BYTES, (i + 1) * PART_BYTES);
      const ok = await call({ action: 'put-film-part', projectId: project.id, index: i, data: base64(slice) });
      if (!ok) return false;
    }
    copy.film = { extension: project.film.extension || 'webm', srt: project.film.srt, madeAt: project.film.madeAt, cloud: true, parts };
  }
  const ok = await call({ action: 'put-project', project: copy });
  if (!ok) return false;
  markPushed(user.uid, project);
  return true;
}

/**
 * Download the user's cloud library. Projects that exist locally at
 * the same or a newer version are skipped (their film is not
 * re-downloaded); the caller merges by updatedAt as a second guard.
 */
export async function pullProjectsFromCloud(local: EkiddyProject[] = []): Promise<EkiddyProject[]> {
  const user = firebaseAuth.currentUser;
  if (!user) return [];
  const listed = await call({ action: 'list' });
  const ids = (listed?.projects as string[] | undefined) || [];
  const localById = new Map(local.map((p) => [p.id, p]));
  const out: EkiddyProject[] = [];
  for (const id of ids) {
    const got = await call({ action: 'get-project', projectId: id });
    const project = got?.project as ParsedProject | undefined;
    if (!project?.id) continue;
    const localCopy = localById.get(project.id);
    if (localCopy && new Date(localCopy.updatedAt).getTime() >= new Date(project.updatedAt).getTime()) continue;
    if (project.film?.cloud) {
      const parts = project.film.parts || 0;
      const chunks: Uint8Array[] = [];
      let failed = false;
      for (let i = 0; i < parts; i++) {
        const part = await call({ action: 'get-film-part', projectId: project.id, index: i });
        if (!part?.data) { failed = true; break; }
        chunks.push(fromBase64(part.data as string));
      }
      if (failed) {
        project.film = undefined;
      } else {
        const total = chunks.reduce((n, c) => n + c.length, 0);
        const all = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { all.set(c, off); off += c.length; }
        project.film = {
          video: new Blob([all], { type: 'video/mp4' }),
          extension: project.film.extension,
          srt: project.film.srt,
          madeAt: project.film.madeAt,
        };
      }
    }
    out.push(project as EkiddyProject);
    markPushed(user.uid, project as EkiddyProject);
  }
  return out;
}

/** Remove one project from the user's cloud library. */
export async function removeProjectFromCloud(id: string): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  await call({ action: 'delete-project', projectId: id });
  try {
    const map = pushedMap(user.uid);
    delete map[id];
    localStorage.setItem(pushedKey(user.uid), JSON.stringify(map));
  } catch {
    // ignore
  }
}
