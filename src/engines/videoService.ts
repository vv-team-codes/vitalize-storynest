// Real video clips through the site's own video service (a serverless
// proxy). The browser never sees a provider name, a model name, or any
// key. Clips are made one scene at a time (8 seconds each), then joined
// in this browser into one finished file. If the service is not
// configured, out of credits, or busy, every call returns a clean
// error state and the caller falls back to the built-in renderer.
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const VIDEO_SERVICE_URL = `${API_BASE}/api/generate-video-openrouter`;

export interface VideoCapabilities {
  hasAudio: boolean;
  durations: number[];
  frameTypes: string[];
  /** False when the server says the video key is missing or refused. */
  ready?: boolean;
  /** Any whole second in this range is allowed. */
  durationRange?: [number, number];
}

// Conservative defaults = the current model (first frame only, no audio).
export const DEFAULT_CAPABILITIES: VideoCapabilities = { hasAudio: false, durations: [3, 5], frameTypes: ['first_frame'] };
let capsCache: VideoCapabilities | null = null;

/** What the configured video model can really do (served by our proxy). */
export async function getVideoCapabilities(): Promise<VideoCapabilities> {
  if (capsCache) return capsCache;
  try {
    const res = await fetch(`${VIDEO_SERVICE_URL}?action=capabilities`);
    const d = res.ok ? await res.json() : null;
    if (d && Array.isArray(d.durations)) {
      capsCache = {
        hasAudio: d.has_audio === true,
        durations: d.durations.filter((n: unknown) => typeof n === 'number'),
        frameTypes: Array.isArray(d.frame_types) ? d.frame_types : ['first_frame'],
        ready: d.ready === true,
        durationRange: Array.isArray(d.duration_range) ? d.duration_range : undefined,
      };
      return capsCache;
    }
  } catch { /* fall through */ }
  return DEFAULT_CAPABILITIES;
}

export type VideoServiceError = 'not-configured' | 'limit' | 'unavailable' | 'paid-plan' | 'cancelled';

export interface VideoClipRequest {
  prompt: string;
  duration?: number;
  aspectRatio?: '16:9' | '9:16' | '1:1';
  withAudio?: boolean;
  firstFrameImage?: string | null;
  // Photo films: server appends a face + shirt/costume colour lock
  // to every clip prompt, so identity cannot drift between clips.
  identityLock?: boolean;
  // Seed is honoured only by the OpenRouter fallback route; the Muse
  // routes (fal/Meta) ignore it — face consistency there comes from
  // the identity stills and locks, not from a seed.
  seed?: number;
  /** Structured per-character lock text (Character Identity Profile). */
  characterLock?: string;
  /** Clear picture of the hero (same art style), so the face holds in wide shots. */
  characterImage?: string | null;
  /** Frame the clip should end on (sent to Muse as an end reference). */
  lastFrameImage?: string | null;
  /** The prompt has spoken lines: characters talk in the clip. */
  speech?: boolean;
}

export async function submitVideoClip(
  req: VideoClipRequest,
  spacingRetries = 8
): Promise<{ jobId: string } | { error: VideoServiceError }> {
  try {
    const res = await fetch(VIDEO_SERVICE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: req.prompt,
        duration: req.duration || 8,
        aspect_ratio: req.aspectRatio || '16:9',
        with_audio: req.withAudio !== false,
        ...(req.firstFrameImage ? { image: req.firstFrameImage } : {}),
        ...(req.identityLock ? { identity_lock: true } : {}),
        ...(typeof req.seed === 'number' ? { seed: req.seed } : {}),
        ...(req.characterLock ? { character_lock: req.characterLock } : {}),
        ...(req.speech ? { speech: true } : {}),
        ...(req.characterImage ? { character_image: req.characterImage } : {}),
        ...(req.lastFrameImage ? { last_image: req.lastFrameImage } : {}),
      }),
    });
    const data = await res.json().catch(() => null);
    // The service asks for a short gap between clips: that is a wait, not the daily limit.
    if (res.status === 429 && typeof data?.retry_after_ms === 'number' && spacingRetries > 0) {
      await new Promise((r) => setTimeout(r, Math.min(15000, data.retry_after_ms) + 300 + Math.random() * 700));
      return submitVideoClip(req, spacingRetries - 1);
    }
    if (res.status === 503) return { error: 'not-configured' };
    if (res.status === 402) return { error: 'paid-plan' };
    if (res.status === 429) return { error: 'limit' };
    if (!res.ok || !data || typeof data.job_id !== 'string') return { error: 'unavailable' };
    return { jobId: data.job_id };
  } catch {
    return { error: 'unavailable' };
  }
}

export interface ClipPollResult {
  status: 'completed' | 'failed' | 'pending';
  progress?: number;
  videoUrl?: string;
}

async function pollOnce(jobId: string): Promise<ClipPollResult | { error: VideoServiceError }> {
  try {
    const res = await fetch(
      `${VIDEO_SERVICE_URL}?action=status&id=${encodeURIComponent(jobId)}`
    );
    const data = await res.json().catch(() => null);
    if (res.status === 503) return { error: 'not-configured' };
    if (res.status === 402) return { error: 'paid-plan' };
    if (res.status === 429) return { error: 'limit' };
    if (!res.ok || !data) return { error: 'unavailable' };
    if (data.status === 'completed' && typeof data.video_url === 'string') {
      return { status: 'completed', progress: 100, videoUrl: data.video_url };
    }
    if (data.status === 'failed' || data.error === 'expired') {
      return { status: 'failed' };
    }
    return {
      status: 'pending',
      progress: typeof data.progress === 'number' ? data.progress : undefined,
    };
  } catch {
    return { error: 'unavailable' };
  }
}

/**
 * Percent to show while a clip renders. Muse reports 0 until it is done, so
 * this is an estimate from the usual render time (1 to 4 minutes): it always
 * moves, slows down near the end and only reaches 100 when the clip is ready.
 */
export function estimateClipPercent(elapsedMs: number, reported?: number): number {
  const est = 96 * (1 - Math.exp(-elapsedMs / 80000));
  return Math.round(Math.min(98, Math.max(est, reported && reported < 100 ? reported : 0)));
}

const POLL_MS = 10000; // Meta asks for 10 to 20 s between checks
const TICK_MS = 1000;

export async function waitForVideoClip(
  jobId: string,
  onProgress: (pct: number) => void,
  isCancelled: () => boolean,
  timeoutMs = 900000
): Promise<{ videoUrl: string } | { error: VideoServiceError | 'failed' }> {
  const started = Date.now();
  let misses = 0;
  let reported = 0;
  let shown = 0;
  while (Date.now() - started < timeoutMs) {
    if (isCancelled()) return { error: 'cancelled' };
    const r = await pollOnce(jobId);
    if ('error' in r) {
      // One bad check must not throw away a clip that is already paid for.
      if (r.error === 'not-configured' || r.error === 'paid-plan' || ++misses > 5) return { error: r.error };
    } else {
      misses = 0;
      if (r.status === 'completed' && r.videoUrl) { onProgress(100); return { videoUrl: r.videoUrl }; }
      if (r.status === 'failed') return { error: 'failed' };
      reported = r.progress ?? reported;
    }
    const next = Date.now() + POLL_MS;
    while (Date.now() < next) {
      if (isCancelled()) return { error: 'cancelled' };
      shown = Math.max(shown, estimateClipPercent(Date.now() - started, reported));
      onProgress(shown);
      await new Promise((resolve) => setTimeout(resolve, TICK_MS));
    }
  }
  return { error: 'unavailable' };
}

export function videoServiceErrorText(error: VideoServiceError | 'failed'): string {
  switch (error) {
    case 'not-configured':
      return 'Real video is not set up on the service yet.';
    case 'paid-plan':
      return 'Real video needs credits on the service account — the in-app renderer still works.';
    case 'limit':
      return 'Real video is out of credits for now — the in-app renderer still works.';
    case 'cancelled':
      return 'Real video generation was cancelled.';
    case 'failed':
      return 'A real video clip failed to render — the in-app renderer still works.';
    default:
      return 'Real video is unavailable right now — the in-app renderer still works.';
  }
}
