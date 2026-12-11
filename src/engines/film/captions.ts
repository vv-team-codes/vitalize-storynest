// Dialogue caption engine.
//
// Source of truth order (never an LLM guess):
//  1. The APPROVED script text — the only text a caption may show, so
//     spelling is exactly the script's.
//  2. Timing from the GENERATED speech audio itself:
//     a. character-level alignment returned by the TTS service together
//        with the audio (forced alignment of the exact script), or
//     b. word timestamps from speech recognition of the generated audio,
//        mapped onto the script words with an edit-distance alignment.
//  3. Only if neither exists: proportional estimate across the measured
//     audio duration, marked `estimated` and flagged for review.
//
// Captions show only while someone is speaking: a silence gap longer
// than SILENCE_BREAK_SEC ends the cue, and nothing is shown in gaps.

export interface TimedWord {
  text: string;
  start: number; // seconds, relative to the line's audio
  end: number;
}

export interface CharAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

export type TimingSource = 'tts-alignment' | 'asr-aligned' | 'estimated';

export interface CaptionCue {
  id: string;
  start: number; // seconds on the FILM timeline
  end: number;
  lines: string[];
  speaker?: string;
  sceneIndex: number;
  source: TimingSource;
}

export interface CaptionLang {
  code: 'en' | 'ta' | string;
  maxLineChars: number; // graphemes
  maxCps: number; // reading speed, graphemes per second
}

export const LANGS: Record<string, CaptionLang> = {
  en: { code: 'en', maxLineChars: 42, maxCps: 17 },
  ta: { code: 'ta', maxLineChars: 34, maxCps: 14 },
};

export const SILENCE_BREAK_SEC = 0.35;
export const MAX_CUE_SEC = 6;
export const MIN_CUE_SEC = 0.8;
export const TAIL_HOLD_SEC = 0.12;

/** Grapheme count — Tamil vowel signs/virama must not count as letters. */
export function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment);
  // Fallback: attach combining marks (incl. Tamil U+0BBE–U+0BCD, U+0BD7) to the previous char.
  const out: string[] = [];
  for (const ch of Array.from(s)) {
    if (out.length && /[̀-ͯா-்ௗ‌‍]/.test(ch)) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}
export const glen = (s: string) => graphemes(s).length;

export function normalizeForCompare(s: string): string {
  return (s || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitWords(script: string): string[] {
  return (script || '').normalize('NFC').split(/\s+/).filter(Boolean);
}

/** TTS character alignment -> word timings (exact script words). */
export function wordsFromAlignment(a: CharAlignment): TimedWord[] {
  const words: TimedWord[] = [];
  let cur = '';
  let start = 0;
  let end = 0;
  for (let i = 0; i < a.characters.length; i++) {
    const ch = a.characters[i];
    if (/\s/.test(ch)) {
      if (cur) words.push({ text: cur, start, end });
      cur = '';
      continue;
    }
    if (!cur) start = a.character_start_times_seconds[i] ?? end;
    cur += ch;
    end = a.character_end_times_seconds[i] ?? start;
  }
  if (cur) words.push({ text: cur, start, end });
  return words.map((w) => ({ ...w, text: w.text.normalize('NFC') }));
}

/** Levenshtein distance on word arrays (normalized comparison). */
export function wordEditDistance(a: string[], b: string[]): number {
  const A = a.map(normalizeForCompare);
  const B = b.map(normalizeForCompare);
  const dp = Array.from({ length: A.length + 1 }, (_, i) => [i, ...new Array(B.length).fill(0)]);
  for (let j = 1; j <= B.length; j++) dp[0][j] = j;
  for (let i = 1; i <= A.length; i++)
    for (let j = 1; j <= B.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  return dp[A.length][B.length];
}

export function wordErrorRate(reference: string, hypothesis: string): number {
  const r = splitWords(normalizeForCompare(reference));
  const h = splitWords(normalizeForCompare(hypothesis));
  if (!r.length) return h.length ? 1 : 0;
  return wordEditDistance(r, h) / r.length;
}

/**
 * Map ASR word timings onto the approved script words (DP alignment).
 * Script words without a match get times interpolated from neighbours.
 * Returns the timed SCRIPT words plus a confidence = matched / total.
 */
export function alignScriptToAsr(script: string, asr: TimedWord[]): { words: TimedWord[]; confidence: number } {
  const S = splitWords(script);
  const n = S.length;
  const m = asr.length;
  if (!n) return { words: [], confidence: 1 };
  if (!m) return { words: [], confidence: 0 };
  const sN = S.map(normalizeForCompare);
  const aN = asr.map((w) => normalizeForCompare(w.text));
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (sN[i - 1] === aN[j - 1] ? 0 : 1));
  const match = new Array<number>(n).fill(-1);
  let i = n;
  let j = m;
  let exact = 0;
  while (i > 0 && j > 0) {
    const sub = dp[i - 1][j - 1] + (sN[i - 1] === aN[j - 1] ? 0 : 1);
    if (dp[i][j] === sub) {
      match[i - 1] = j - 1; // substitution keeps timing, text stays the script's
      if (sN[i - 1] === aN[j - 1]) exact++;
      i--; j--;
    } else if (dp[i][j] === dp[i - 1][j] + 1) i--;
    else j--;
  }
  const words: TimedWord[] = S.map((t, k) => (match[k] >= 0 ? { text: t, start: asr[match[k]].start, end: asr[match[k]].end } : { text: t, start: NaN, end: NaN }));
  // Interpolate unmatched words between known neighbours.
  for (let k = 0; k < n; k++) {
    if (!Number.isNaN(words[k].start)) continue;
    let a = k - 1;
    while (a >= 0 && Number.isNaN(words[a].start)) a--;
    let b = k + 1;
    while (b < n && Number.isNaN(words[b].start)) b++;
    const t0 = a >= 0 ? words[a].end : asr[0].start;
    const t1 = b < n ? words[b].start : asr[m - 1].end;
    const span = (b - a - 1) || 1;
    const step = Math.max(0, t1 - t0) / span;
    for (let q = a + 1; q < b; q++) {
      words[q].start = t0 + step * (q - a - 1);
      words[q].end = t0 + step * (q - a);
    }
    k = b - 1;
  }
  return { words, confidence: exact / n };
}

/** Last resort: spread words over the measured audio duration by length. */
export function estimateWordTimes(script: string, audioDurationSec: number, leadSilence = 0.05): TimedWord[] {
  const words = splitWords(script);
  const weights = words.map((w) => glen(w) + 1.5);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const usable = Math.max(0.1, audioDurationSec - leadSilence * 2);
  let t = leadSilence;
  return words.map((w, i) => {
    const d = (weights[i] / total) * usable;
    const tw = { text: w, start: t, end: t + d };
    t += d;
    return tw;
  });
}

/** Balanced line break: max 2 lines, split near the middle at a space. */
export function breakLines(text: string, maxLine: number): string[] {
  if (glen(text) <= maxLine) return [text];
  const words = text.split(' ');
  let best = [text];
  let bestScore = Infinity;
  for (let k = 1; k < words.length; k++) {
    const l1 = words.slice(0, k).join(' ');
    const l2 = words.slice(k).join(' ');
    const over = Math.max(0, glen(l1) - maxLine) + Math.max(0, glen(l2) - maxLine);
    const score = over * 100 + Math.abs(glen(l1) - glen(l2)) + (/[,.;:!?]$/.test(l1) ? -6 : 0);
    if (score < bestScore) { bestScore = score; best = [l1, l2]; }
  }
  return best;
}

/**
 * Timed words of ONE spoken line -> caption cues on the film timeline.
 * `offset` = when that line's audio starts in the film.
 */
export function cuesFromWords(
  words: TimedWord[],
  opts: { offset: number; sceneIndex: number; speaker?: string; lang?: CaptionLang; source: TimingSource; idPrefix?: string }
): CaptionCue[] {
  const lang = opts.lang || LANGS.en;
  const maxCueChars = lang.maxLineChars * 2;
  const cues: CaptionCue[] = [];
  let group: TimedWord[] = [];
  const flush = () => {
    if (!group.length) return;
    const text = group.map((w) => w.text).join(' ');
    cues.push({
      id: `${opts.idPrefix || 's'}${opts.sceneIndex}-${cues.length}`,
      start: opts.offset + group[0].start,
      end: opts.offset + group[group.length - 1].end,
      lines: breakLines(text, lang.maxLineChars),
      speaker: opts.speaker,
      sceneIndex: opts.sceneIndex,
      source: opts.source,
    });
    group = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = group[group.length - 1];
    if (prev) {
      const gap = w.start - prev.end;
      const candidate = `${group.map((g) => g.text).join(' ')} ${w.text}`;
      const tooLong = glen(candidate) > maxCueChars;
      const tooSlow = w.end - group[0].start > MAX_CUE_SEC;
      const sentenceEnd = /[.!?।]$/.test(prev.text) && glen(candidate) > lang.maxLineChars * 0.6;
      if (gap > SILENCE_BREAK_SEC || tooLong || tooSlow || sentenceEnd) flush();
    }
    group.push(w);
  }
  flush();
  // Tail hold for readability, never into the next cue; enforce min duration.
  for (let k = 0; k < cues.length; k++) {
    const next = cues[k + 1];
    const limit = next ? next.start - 0.04 : cues[k].end + TAIL_HOLD_SEC;
    cues[k].end = Math.min(Math.max(cues[k].end + TAIL_HOLD_SEC, cues[k].start + MIN_CUE_SEC), Math.max(cues[k].end, limit));
  }
  return cues;
}

export interface CaptionValidation {
  ok: boolean;
  spellingMatchesScript: boolean;
  overlaps: number;
  tooFast: number;
  outOfBounds: number;
  estimatedTiming: boolean;
  needsReview: boolean;
  issues: string[];
}

/** Validates cues against the approved script lines and audio bounds. */
export function validateCaptions(
  cues: CaptionCue[],
  lines: { sceneIndex: number; text: string; audioStart: number; audioEnd: number }[],
  lang: CaptionLang = LANGS.en
): CaptionValidation {
  const issues: string[] = [];
  let spellingOk = true;
  for (const l of lines) {
    const shown = cues.filter((c) => c.sceneIndex === l.sceneIndex).map((c) => c.lines.join(' ')).join(' ');
    if (normalizeForCompare(shown) !== normalizeForCompare(l.text)) {
      spellingOk = false;
      issues.push(`Scene ${l.sceneIndex + 1}: caption text differs from the approved script.`);
    }
  }
  let overlaps = 0;
  const sorted = [...cues].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) if (sorted[i].start < sorted[i - 1].end - 1e-6) overlaps++;
  if (overlaps) issues.push(`${overlaps} overlapping caption(s).`);
  let tooFast = 0;
  for (const c of cues) {
    const cps = glen(c.lines.join(' ')) / Math.max(0.01, c.end - c.start);
    if (cps > lang.maxCps * 1.25) tooFast++;
  }
  if (tooFast) issues.push(`${tooFast} caption(s) faster than comfortable reading speed.`);
  let oob = 0;
  for (const c of cues) {
    const l = lines.find((x) => x.sceneIndex === c.sceneIndex);
    if (l && (c.start < l.audioStart - 0.05 || c.start > l.audioEnd)) oob++;
  }
  if (oob) issues.push(`${oob} caption(s) start outside their speech audio.`);
  const estimated = cues.some((c) => c.source === 'estimated');
  if (estimated) issues.push('Some caption timing is estimated (no alignment data) — review before publishing.');
  const needsReview = !spellingOk || overlaps > 0 || oob > 0 || estimated;
  return { ok: !needsReview && tooFast === 0, spellingMatchesScript: spellingOk, overlaps, tooFast, outOfBounds: oob, estimatedTiming: estimated, needsReview, issues };
}

/** Active cue at film time t (null during silence). */
export function cueAt(cues: CaptionCue[], t: number): CaptionCue | null {
  for (const c of cues) if (t >= c.start && t < c.end) return c;
  return null;
}

function stamp(t: number, sep: ',' | '.'): string {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(s)}${sep}${p(r, 3)}`;
}

export function toSrt(cues: CaptionCue[]): string {
  return cues
    .map((c, i) => `${i + 1}\n${stamp(c.start, ',')} --> ${stamp(c.end, ',')}\n${c.lines.join('\n')}\n`)
    .join('\n');
}

export function toVtt(cues: CaptionCue[]): string {
  return `WEBVTT\n\n${cues
    .map((c) => `${stamp(c.start, '.')} --> ${stamp(c.end, '.')}\n${c.speaker ? `<v ${c.speaker}>` : ''}${c.lines.join('\n')}\n`)
    .join('\n')}`;
}
