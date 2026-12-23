import { enhancePhotoCanvas } from './photoEnhance';
// Real pictures through the site's own image service (a serverless
// proxy). The browser never sees a provider name, a model name, or any
// key. Pictures are made one page at a time, then stored with the book.
// If the service is not configured, needs a higher plan, is out of
// credits, or busy, every call returns a clean error state and the
// caller keeps the built-in illustration for that page.

// VITE_API_BASE lets a local run point at a local `vercel dev` server
// (which has the keys); by default the live service is used.
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const IMAGE_SERVICE_URL = `${API_BASE}/api/generate-image-openrouter`;

// Pictures the service already returned with the submit call, so the
// status poll doesn't depend on hitting the same server instance.
const finishedImages = new Map<string, string>();
const finishedModels = new Map<string, string>();

/** The finished picture for a job, if the service already returned it. */
export function peekFinishedImage(jobId: string): string | undefined {
  return finishedImages.get(jobId);
}

export type RealImageError = 'not-configured' | 'limit' | 'unavailable' | 'paid-plan' | 'cancelled' | 'model-unavailable' | 'refusal' | 'credits' | 'network' | 'auth' | 'bad-request';

/** Error result carrying the upstream HTTP status when known, so
 * the UI can say e.g. "model busy (429)" instead of a generic line. */
export interface RealImageFailure { error: RealImageError; upstreamStatus?: number; reason?: string }

const KNOWN_ERRORS = ['model-unavailable','refusal','credits','auth','limit','bad-request','not-configured'];
function failureFrom(data: any, resStatus: number): RealImageFailure | null {
  const tried = data && Array.isArray(data.tried) ? data.tried.filter((t: unknown) => typeof t === 'number') : [];
  const upstreamStatus = data && typeof data.upstream_status === 'number' ? data.upstream_status
    : tried.length ? tried[tried.length - 1] : undefined;
  const reason = data && typeof data.reason === 'string' ? data.reason.slice(0, 200) : undefined;
  if (data && KNOWN_ERRORS.includes(data.error)) return { error: data.error, upstreamStatus, reason };
  if (data && data.error === 'reference-required') return { error: 'bad-request', upstreamStatus: 400 };
  if (resStatus === 503) return { error: 'not-configured', upstreamStatus };
  if (resStatus === 402) return { error: 'credits', upstreamStatus };
  if (resStatus === 429) return { error: 'limit', upstreamStatus: upstreamStatus ?? 429 };
  if (resStatus === 400) return { error: 'bad-request', upstreamStatus: 400 };
  return null;
}

export interface RealImageRequest {
  prompt: string;
  aspectRatio?: '16:9' | '4:3' | '3:2' | '1:1' | '9:16' | '3:4' | '2:3' | '1:2';
  /** Dream Job books: fail honestly instead of a text-only picture that loses the child's face. */
  requireReference?: boolean;
  seed?: number;
  /**
   * The customer's own photo (small JPEG data URL). Sent to the image
   * service as an identity reference so every page keeps the child's
   * likeness. Services that don't support it simply ignore it.
   */
  referenceImage?: string;
  /** Up to 3 more references (face crop, approved cover, same-outfit page) to keep face and outfit consistent. */
  extraReferences?: string[];
  /** Storybook strict mode: one named model only, no silent downgrade. */
  storybook?: boolean;
  /** Storyboard grid: panel text IS rendered, so no no-text suffix. */
  storyboard?: boolean;
  /** Chapter comic page: exact speech-bubble/narration text IS
   * rendered in the image, so no no-text suffix (23 Dec 2026). */
  comicText?: boolean;
  resolution?: '1K' | '2K';
  /** Idempotency key: a repeat returns the same picture, never a second paid generation. */
  requestId?: string;
}

export async function submitRealImage(
  req: RealImageRequest
): Promise<{ jobId: string } | RealImageFailure> {
  try {
    const res = await fetch(IMAGE_SERVICE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: req.prompt,
        aspect_ratio: req.aspectRatio || '16:9',
        ...(req.seed !== undefined ? { seed: req.seed } : {}),
        ...(req.requireReference ? { require_reference: true } : {}),
        ...(req.storybook ? { storybook: true } : {}),
        ...(req.storyboard ? { storyboard: true } : {}),
        ...(req.comicText ? { comic_text: true } : {}),
        ...(req.resolution ? { resolution: req.resolution } : {}),
        ...(req.requestId ? { request_id: req.requestId } : {}),
        ...(req.referenceImage && req.referenceImage.startsWith('data:image/') && req.referenceImage.length < 1400000
          ? { reference_image: req.referenceImage }
          : {}),
        ...(req.referenceImage && req.extraReferences && req.extraReferences.length
          ? {
              extra_references: req.extraReferences
                .filter((r) => r.startsWith('data:image/') && r.length < 1400000)
                .slice(0, 3),
            }
          : {}),
      }),
    });
    const data = await res.json().catch(() => null);
    const failure = failureFrom(data, res.status);
    if (failure) return failure;
    if (!res.ok || !data || typeof data.job_id !== 'string')
      return { error: res.status >= 500 ? 'model-unavailable' : 'unavailable', upstreamStatus: res.status };
    if (typeof data.image === 'string' && data.image.startsWith('data:image/')) {
      finishedImages.set(data.job_id, data.image);
    }
    if (typeof data.model_used === 'string') finishedModels.set(data.job_id, data.model_used);
    return { jobId: data.job_id };
  } catch {
    return { error: 'network' };
  }
}

export interface RealImagePollResult {
  status: 'completed' | 'failed' | 'pending';
  progress?: number;
  image?: string;
  /** Model that actually made the picture (surfaced, never silent). */
  modelUsed?: string;
}

async function pollOnce(jobId: string): Promise<RealImagePollResult | RealImageFailure> {
  const ready = finishedImages.get(jobId);
  if (ready) {
    finishedImages.delete(jobId);
    const modelUsed = finishedModels.get(jobId);
    finishedModels.delete(jobId);
    return { status: 'completed', progress: 100, image: ready, modelUsed };
  }
  try {
    const res = await fetch(
      `${IMAGE_SERVICE_URL}?action=status&id=${encodeURIComponent(jobId)}`
    );
    const data = await res.json().catch(() => null);
    const failure = failureFrom(data, res.status);
    if (failure) return failure;
    if (!res.ok || !data) return { error: 'unavailable', upstreamStatus: res.status };
    if (data.status === 'completed' && typeof data.image === 'string') {
      return { status: 'completed', progress: 100, image: data.image };
    }
    if (data.status === 'failed') {
      return { status: 'failed' };
    }
    return {
      status: 'pending',
      progress: typeof data.progress === 'number' ? data.progress : undefined,
    };
  } catch {
    return { error: 'network' };
  }
}

export async function waitForRealImage(
  jobId: string,
  onProgress: (pct: number) => void,
  isCancelled: () => boolean,
  timeoutMs = 180000
): Promise<{ image: string; modelUsed?: string } | { error: RealImageError | 'failed'; upstreamStatus?: number }> {
  const started = Date.now();
  let pollErrors = 0;
  while (Date.now() - started < timeoutMs) {
    if (isCancelled()) return { error: 'cancelled' };
    const r = await pollOnce(jobId);
    if ('error' in r) {
      // A flaky status poll must not lose a paid picture.
      if (['network', 'unavailable', 'limit', 'model-unavailable'].includes(r.error) && ++pollErrors <= 5) {
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        continue;
      }
      return { error: r.error, upstreamStatus: r.upstreamStatus };
    }
    pollErrors = 0;
    if (r.status === 'completed' && r.image) return { image: r.image, modelUsed: r.modelUsed };
    if (r.status === 'failed') return { error: 'failed' };
    onProgress(r.progress ?? 0);
    await new Promise((resolve) => window.setTimeout(resolve, 2000));
  }
  return { error: 'unavailable' };
}

export function realImageErrorText(error: RealImageError | 'failed', upstreamStatus?: number, reason?: string): string {
  const code = upstreamStatus ? ` (${upstreamStatus})` : '';
  switch (error) {
    case 'not-configured':
      return 'Real pictures are not set up on the service yet.';
    case 'paid-plan':
      return "Real pictures need a higher service plan — the book's illustrations still work.";
    case 'limit':
      return `The picture model is busy (rate limit${code}) right now — please try again in a little while.`;
    case 'credits':
      return 'Picture credits/balance ran out — add credits, then try again.';
    case 'refusal':
      return 'The picture model refused that scene — regenerate the storyboard or change the hero/job, then try again.';
    case 'network':
      return 'Network problem while making the picture — check the connection and try again.';
    case 'auth':
      return 'The picture service is not set up correctly — this needs fixing on the service side.';
    case 'model-unavailable':
      return `The storybook picture model is unavailable right now${code}. No weaker model was used instead — please try again in a little while.`;
    case 'bad-request':
      return `The picture request was rejected as invalid${code}${reason ? ` (${reason})` : ''} — check the photo and choices, then try again.`;
    case 'cancelled':
      return 'Real picture generation was cancelled.';
    case 'failed':
      return "A real picture failed to render — the book's illustration still works.";
    default:
      return 'Real pictures are unavailable right now — please try again in a little while.';
  }
}

// Downscale a picture data URL to a compact JPEG data URL so saved
// books stay small. Keeps the aspect ratio; never upscales.
export function downscaleDataUrl(dataUrl: string, maxSide = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('could not read image'));
    img.src = dataUrl;
  });
}

// Prepare a customer's uploaded photo. It is the identity reference
// for every page, so keep it sharp: up to 1536 px at high JPEG
// quality, stepping down only if the file would be too big for the
// services (they accept up to ~1.4 MB of base64). Keeps the aspect
// ratio; never upscales.
const MAX_UPLOAD_CHARS = 1300000;
export async function downscaleImage(file: File): Promise<string> {
  const steps: [number, number][] = [
    [1536, 0.92],
    [1280, 0.9],
    [1024, 0.88],
    [768, 0.85],
  ];
  let last = '';
  for (const [side, quality] of steps) {
    last = await encodeImageFile(file, side, quality);
    if (last.length <= MAX_UPLOAD_CHARS) return last;
  }
  return last;
}

function encodeImageFile(file: File, maxSide: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        enhancePhotoCanvas(ctx, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('could not read image'));
    };
    img.src = url;
  });
}
