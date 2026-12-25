// HD panel retry policy (18 Dec 2026): a busy model must not kill
// the whole book. Transient failures retry with backoff; refusal /
// credits / setup failures do not (retrying cannot fix them and
// must never be mislabelled "model unavailable").
import type { RealImageError } from './realImage';

export const HD_PANEL_ATTEMPTS = 4;
/** Gap between panel submits — service allows 1 request / 3s / IP. */
export const HD_PACING_MS = 3500;

const TRANSIENT: ReadonlySet<string> = new Set([
  'model-unavailable', 'unavailable', 'limit', 'network', 'failed',
]);

export function isTransientHdError(error: RealImageError | 'failed'): boolean {
  return TRANSIENT.has(error);
}

/** Backoff before retry attempt 2/3/4: ~5s, ~15s, ~30s + jitter. */
export function hdRetryDelayMs(retryNumber: number, rand: number = Math.random()): number {
  const base = [5000, 15000, 30000][Math.min(Math.max(retryNumber, 1), 3) - 1];
  return base + Math.floor(rand * 2000);
}

export interface HdPanelFailure { index: number; error: RealImageError | 'failed'; upstreamStatus?: number; reason?: string }

/** End-of-run summary: which pictures failed and why, honestly. */
export function hdFailureSummary(failures: HdPanelFailure[], done: number, total: number): string {
  const nums = failures.map((f) => f.index + 1).join(', ');
  const kinds = new Set(failures.map((f) => f.error));
  const why = kinds.has('refusal')
    ? 'The picture model refused that scene — regenerate the storyboard or change the hero/job, then Resume.'
    : kinds.has('credits')
      ? 'Picture credits/balance ran out — add credits, then Resume.'
      : kinds.has('not-configured') || kinds.has('auth')
        ? 'The picture service is not set up correctly — this needs fixing on the service side, then Resume.'
        : 'The picture model stayed busy/unavailable after automatic retries — tap Resume in a little while.';
  const detail = failures.find((f) => f.upstreamStatus || f.reason);
  const detailText = detail ? ` Service said: ${detail.error}${detail.upstreamStatus ? ` (${detail.upstreamStatus})` : ''}${detail.reason ? ` — ${detail.reason}` : ''}.` : '';
  return `${why}${detailText} Picture${failures.length > 1 ? 's' : ''} ${nums} of ${total} not made. Finished pictures (${done}/${total}) are saved — Resume retries only the remaining ones and never re-charges finished pictures. Credits are spent only on pictures actually generated. No weaker model was used.`;
}
