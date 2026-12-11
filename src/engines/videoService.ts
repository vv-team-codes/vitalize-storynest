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
  // Fixed seed for every clip of one film (model supports seed):
  // same seed + same identity stills = far less face drift.
  seed?: number;
  /** Structured per-character lock text (Character Identity Profile). */
  characterLock?: string;
}

export async function submitVideoClip(
  req: VideoClipRequest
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
      }),
    });
    const data = await res.json().catch(() => null);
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

export async function waitForVideoClip(
  jobId: string,
  onProgress: (pct: number) => void,
  isCancelled: () => boolean,
  timeoutMs = 360000
): Promise<{ videoUrl: string } | { error: VideoServiceError | 'failed' }> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (isCancelled()) return { error: 'cancelled' };
    const r = await pollOnce(jobId);
    if ('error' in r) return { error: r.error };
    if (r.status === 'completed' && r.videoUrl) return { videoUrl: r.videoUrl };
    if (r.status === 'failed') return { error: 'failed' };
    onProgress(r.progress ?? 0);
    await new Promise((resolve) => window.setTimeout(resolve, 5000));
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
