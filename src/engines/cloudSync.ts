import { getStorage, ref, uploadBytes, getBlob, listAll, deleteObject } from 'firebase/storage';
import { firebaseApp, firebaseAuth } from '../lib/firebase';
import type { EkiddyProject } from '../types/ekiddy';

// Cloud library (user request, 26 Dec 2026): a signed-in user's
// creations must survive refresh, a new browser and a new device.
// Projects already persist locally in IndexedDB; this module mirrors
// them to Firebase Storage under the user's own account
// (users/<uid>/projects/<id>/), so a login anywhere pulls the same
// library down. Everything here is best-effort: if Storage is not
// enabled on the Firebase project or the user is signed out, every
// call quietly no-ops and the local library keeps working as before.

type CloudFilm = { extension: string; srt?: string; madeAt: string; cloud?: boolean };
type ParsedProject = Omit<EkiddyProject, 'film'> & { film?: CloudFilm & { video?: Blob } };

const base = (uid: string, id: string) => `users/${uid}/projects/${id}`;

function currentUid(): string | null {
  try {
    return firebaseAuth.currentUser?.uid || null;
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

/** Upload one project (and its film file, when present) to the user's cloud library. */
export async function pushProjectToCloud(project: EkiddyProject): Promise<boolean> {
  const uid = currentUid();
  if (!uid) return false;
  if (pushedMap(uid)[project.id] === project.updatedAt) return true; // already mirrored
  try {
    const storage = getStorage(firebaseApp);
    const copy: ParsedProject = { ...project };
    if (project.film?.video instanceof Blob) {
      const ext = project.film.extension || 'webm';
      await uploadBytes(ref(storage, `${base(uid, project.id)}/film.${ext}`), project.film.video);
      copy.film = { extension: ext, srt: project.film.srt, madeAt: project.film.madeAt, cloud: true };
    }
    const json = new Blob([JSON.stringify(copy)], { type: 'application/json' });
    await uploadBytes(ref(storage, `${base(uid, project.id)}/project.json`), json);
    markPushed(uid, project);
    return true;
  } catch {
    return false;
  }
}

/** Download every project in the user's cloud library, film files re-attached as Blobs. */
export async function pullProjectsFromCloud(): Promise<EkiddyProject[]> {
  const uid = currentUid();
  if (!uid) return [];
  try {
    const storage = getStorage(firebaseApp);
    const root = ref(storage, `users/${uid}/projects`);
    const listing = await listAll(root);
    const out: EkiddyProject[] = [];
    for (const folder of listing.prefixes) {
      try {
        const jsonBlob = await getBlob(ref(storage, `${folder.fullPath}/project.json`));
        const project = JSON.parse(await jsonBlob.text()) as ParsedProject;
        if (project.film && (project.film as CloudFilm).cloud) {
          try {
            const video = await getBlob(ref(storage, `${folder.fullPath}/film.${project.film.extension || 'webm'}`));
            project.film = { video, extension: project.film.extension, srt: project.film.srt, madeAt: project.film.madeAt };
          } catch {
            project.film = undefined;
          }
        }
        // Film was re-attached above (or dropped if its file is gone),
        // so the project matches EkiddyProject again here.
        out.push(project as EkiddyProject);
        markPushed(uid, project as EkiddyProject);
      } catch {
        // Skip a broken entry; the rest of the library still loads.
      }
    }
    return out;
  } catch {
    return [];
  }
}

/** Remove one project from the user's cloud library. */
export async function removeProjectFromCloud(id: string): Promise<void> {
  const uid = currentUid();
  if (!uid) return;
  try {
    const storage = getStorage(firebaseApp);
    const folder = await listAll(ref(storage, base(uid, id)));
    await Promise.all(folder.items.map((item) => deleteObject(item).catch(() => undefined)));
    const map = pushedMap(uid);
    delete map[id];
    try {
      localStorage.setItem(pushedKey(uid), JSON.stringify(map));
    } catch {
      // ignore
    }
  } catch {
    // best-effort
  }
}
