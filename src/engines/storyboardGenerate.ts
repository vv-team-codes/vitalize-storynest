// Storyboard generation with automatic retry (user, 18 Dec 2026):
// the storyboard gets the same 4-attempt / 5s-15s-30s backoff
// treatment HD pictures already had, with a live status line for
// every attempt so it never looks stuck. Same request_id on every
// attempt — a retry can never double-charge a made storyboard.
// Strict storybook model only; no weaker fallback.
import { STORYBOARD_ATTEMPTS, storyboardAttemptStatus, storyboardRetryWaitStatus } from './generationStatus';
import { hdRetryDelayMs, isTransientHdError } from './hdRetry';
import {
  submitRealImage, waitForRealImage,
  type RealImageError, type RealImageRequest,
} from './realImage';

export type StoryboardResult =
  | { image: string; modelUsed?: string }
  | { error: RealImageError | 'failed'; upstreamStatus?: number; reason?: string };

interface Deps {
  submit: typeof submitRealImage;
  wait: typeof waitForRealImage;
  sleep: (ms: number) => Promise<void>;
}

const defaultDeps: Deps = {
  submit: submitRealImage,
  wait: waitForRealImage,
  sleep: (ms) => new Promise((r) => window.setTimeout(r, ms)),
};

export async function generateStoryboardWithRetry(
  req: RealImageRequest,
  opts: { isCancelled: () => boolean; onStatus: (text: string) => void },
  deps: Deps = defaultDeps,
): Promise<StoryboardResult> {
  let last: { error: RealImageError | 'failed'; upstreamStatus?: number; reason?: string } = { error: 'unavailable' };
  for (let attempt = 1; attempt <= STORYBOARD_ATTEMPTS; attempt++) {
    if (opts.isCancelled()) return { error: 'cancelled' };
    if (attempt > 1) {
      const waitMs = hdRetryDelayMs(attempt - 1);
      opts.onStatus(storyboardRetryWaitStatus(attempt, Math.round(waitMs / 1000)));
      let slept = 0;
      while (slept < waitMs && !opts.isCancelled()) {
        const chunk = Math.min(500, waitMs - slept);
        await deps.sleep(chunk);
        slept += chunk;
      }
      if (opts.isCancelled()) return { error: 'cancelled' };
    }
    opts.onStatus(storyboardAttemptStatus(attempt));
    const submitted = await deps.submit(req); // same requestId every attempt
    if ('error' in submitted) {
      last = submitted;
      if (!isTransientHdError(last.error)) return last;
      continue;
    }
    const result = await deps.wait(submitted.jobId, () => {}, opts.isCancelled);
    if ('error' in result) {
      if (result.error === 'cancelled') return result;
      last = result;
      if (!isTransientHdError(last.error)) return last;
      continue;
    }
    return result;
  }
  return last;
}
