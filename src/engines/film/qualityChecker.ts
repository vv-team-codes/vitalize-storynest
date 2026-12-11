// Automatic video quality checker.
//
// Rule: a check is only reported as passed if it was actually
// performed on real data. Anything this build cannot measure is
// reported as `skipped` with the reason, and is excluded from scores.

export type CheckStatus = 'passed' | 'warning' | 'failed' | 'skipped';
export type CheckCategory = 'character' | 'continuity' | 'audio' | 'captions' | 'render';

export interface QualityCheck {
  id: string;
  category: CheckCategory;
  label: string;
  status: CheckStatus;
  detail: string;
  score?: number; // 0..100, only when performed
  sceneIndex?: number;
}

export interface QualityReport {
  createdAt: number;
  overall: number | null;
  scores: Record<CheckCategory, number | null>;
  renderingStatus: 'ok' | 'failed' | 'warnings';
  checks: QualityCheck[];
  warnings: string[];
  failed: string[];
  failedScenes: number[];
  passedForPublish: boolean;
}

// ---------- frame metrics (RGBA byte arrays) ----------

export interface FrameLike {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

export function meanLuma(f: FrameLike): number {
  const d = f.data;
  let s = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  return n ? s / n : 0;
}

export function frameDiff(a: FrameLike, b: FrameLike): number {
  const n = Math.min(a.data.length, b.data.length);
  let s = 0;
  let c = 0;
  for (let i = 0; i < n; i += 4) {
    const la = 0.2126 * a.data[i] + 0.7152 * a.data[i + 1] + 0.0722 * a.data[i + 2];
    const lb = 0.2126 * b.data[i] + 0.7152 * b.data[i + 1] + 0.0722 * b.data[i + 2];
    s += Math.abs(la - lb);
    c++;
  }
  return c ? s / c : 0;
}

/** Colour-histogram similarity 0..1 (Bhattacharyya coefficient, 8 bins/channel). */
export function histogramSimilarity(a: FrameLike, b: FrameLike, region?: { x0: number; y0: number; x1: number; y1: number }): number {
  const hist = (f: FrameLike) => {
    const h = new Float64Array(8 * 8 * 8);
    const x0 = Math.floor((region?.x0 ?? 0) * f.width);
    const x1 = Math.ceil((region?.x1 ?? 1) * f.width);
    const y0 = Math.floor((region?.y0 ?? 0) * f.height);
    const y1 = Math.ceil((region?.y1 ?? 1) * f.height);
    let n = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const i = (y * f.width + x) * 4;
        h[((f.data[i] >> 5) << 6) | ((f.data[i + 1] >> 5) << 3) | (f.data[i + 2] >> 5)]++;
        n++;
      }
    if (n) for (let k = 0; k < h.length; k++) h[k] /= n;
    return h;
  };
  const ha = hist(a);
  const hb = hist(b);
  let bc = 0;
  for (let k = 0; k < ha.length; k++) bc += Math.sqrt(ha[k] * hb[k]);
  return Math.max(0, Math.min(1, bc));
}

export interface SampledFrame {
  t: number;
  frame: FrameLike;
}

export function detectBlackFrames(samples: SampledFrame[], threshold = 10): number[] {
  return samples.filter((s) => meanLuma(s.frame) < threshold).map((s) => s.t);
}

/** Runs of near-identical consecutive samples lasting ≥ minSec. */
export function detectFreezes(samples: SampledFrame[], minSec = 1.0, diffThreshold = 0.5): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let runStart = -1;
  for (let i = 1; i < samples.length; i++) {
    const still = frameDiff(samples[i - 1].frame, samples[i].frame) < diffThreshold;
    if (still && runStart < 0) runStart = samples[i - 1].t;
    if ((!still || i === samples.length - 1) && runStart >= 0) {
      const end = still ? samples[i].t : samples[i - 1].t;
      if (end - runStart >= minSec) out.push({ start: runStart, end });
      runStart = -1;
    }
  }
  return out;
}

// ---------- report ----------

const WEIGHTS: Record<CheckCategory, number> = { character: 0.25, continuity: 0.2, audio: 0.2, captions: 0.2, render: 0.15 };

export function buildReport(checks: QualityCheck[]): QualityReport {
  const scores = { character: null, continuity: null, audio: null, captions: null, render: null } as Record<CheckCategory, number | null>;
  (Object.keys(scores) as CheckCategory[]).forEach((cat) => {
    const performed = checks.filter((c) => c.category === cat && c.status !== 'skipped' && typeof c.score === 'number');
    scores[cat] = performed.length ? Math.round(performed.reduce((s, c) => s + (c.score as number), 0) / performed.length) : null;
  });
  let wsum = 0;
  let acc = 0;
  (Object.keys(scores) as CheckCategory[]).forEach((cat) => {
    const v = scores[cat];
    if (v === null) return;
    acc += v * WEIGHTS[cat];
    wsum += WEIGHTS[cat];
  });
  const failed = checks.filter((c) => c.status === 'failed');
  const warnings = checks.filter((c) => c.status === 'warning');
  const renderFailed = checks.some((c) => c.category === 'render' && c.status === 'failed');
  return {
    createdAt: Date.now(),
    overall: wsum ? Math.round(acc / wsum) : null,
    scores,
    renderingStatus: renderFailed ? 'failed' : warnings.some((c) => c.category === 'render') ? 'warnings' : 'ok',
    checks,
    warnings: warnings.map((c) => `${c.label}: ${c.detail}`),
    failed: failed.map((c) => `${c.label}: ${c.detail}`),
    failedScenes: [...new Set(failed.filter((c) => typeof c.sceneIndex === 'number').map((c) => c.sceneIndex as number))].sort((a, b) => a - b),
    passedForPublish: failed.length === 0,
  };
}

export function grade(score: number, pass: number, warn: number): CheckStatus {
  return score >= pass ? 'passed' : score >= warn ? 'warning' : 'failed';
}
