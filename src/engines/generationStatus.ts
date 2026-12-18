// Live generation status (user, 18 Dec 2026): after clicking
// generate it must never look stuck — clear stage text, elapsed
// time counting, retry attempts named. English UI only.

export const STORYBOARD_ATTEMPTS = 4;

/** Elapsed as m:ss (e.g. 0:07, 1:23). */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Reassurance line that changes as time passes, so a long model
 * wait still visibly moves instead of looking frozen. */
export function generationStageNote(elapsedMs: number): string {
  const s = elapsedMs / 1000;
  if (s < 10) return 'Sending your photo and story to the picture model…';
  if (s < 30) return 'The picture model is drawing — this usually takes under a minute.';
  if (s < 60) return 'Still drawing — detailed pictures take a little longer. Please keep this page open.';
  if (s < 120) return 'Still working — the model is slow right now, not stuck. Please keep this page open.';
  return 'Still working — if the model stays busy it retries automatically. Please keep this page open.';
}

export function storyboardAttemptStatus(attempt: number): string {
  return attempt <= 1
    ? 'Creating your storyboard…'
    : `Model busy, retrying (attempt ${attempt} of ${STORYBOARD_ATTEMPTS})…`;
}

export function storyboardRetryWaitStatus(nextAttempt: number, waitSeconds: number): string {
  return `Model busy — retrying in ${waitSeconds} seconds (attempt ${nextAttempt} of ${STORYBOARD_ATTEMPTS})…`;
}
