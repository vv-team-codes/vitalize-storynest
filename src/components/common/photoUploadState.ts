// Photo upload feedback state (user, 16 Dec 2026): when a user drops
// or selects a photo in the Storybook drop zone, they must SEE that
// work is happening — "Uploading photo…" then "Processing photo…"
// with a spinner — instead of the photo just appearing directly.
// New users otherwise don't know anything is happening.

export type PhotoUploadPhase = 'idle' | 'uploading' | 'processing';

/** Keep the uploading/processing state visible at least this long so
 *  users actually see it, even when reading the file is near-instant.
 *  No fake long delays beyond this minimum. */
export const PHOTO_UPLOAD_MIN_VISIBLE_MS = 800;

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

export function photoUploadPhaseLabel(phase: PhotoUploadPhase): string {
  if (phase === 'uploading') return 'Uploading photo…';
  if (phase === 'processing') return 'Processing photo…';
  return '';
}

/** How much longer to hold the busy state so it stays visible for the
 *  minimum time. 0 once the real work already took longer. */
export function photoUploadRemainingMs(startedAt: number, now: number): number {
  return Math.max(0, PHOTO_UPLOAD_MIN_VISIBLE_MS - (now - startedAt));
}

export interface PhotoFileProblem {
  title: string;
  description: string;
}

/** Validate a chosen file before any upload state starts. */
export function validatePhotoFile(file: { type: string; size: number }): PhotoFileProblem | null {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    return { title: 'That is not a picture', description: 'Please drop a JPG, PNG or WebP image.' };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { title: 'Picture too big', description: 'Please use a picture under 15 MB.' };
  }
  return null;
}
