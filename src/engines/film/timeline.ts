// Edit timeline + audio mix plan (pure, testable).
//
// ROOT CAUSES this fixes (audio + editing):
//  - Narration was cut off mid-word: the join loop ended a clip at
//    clipSeconds + 0.4 s even when the voice line was longer.
//  - Every scene was voiced by one fixed voice ('max') regardless of
//    character; dialogue was truncated to its first sentence.
//  - Music (clip audio) and voice were mixed at fixed gains with no
//    ducking and no loudness normalisation, so speech got buried.
//  - Hard cuts between independently generated clips.
// Now each scene is as long as its speech needs: the clip is slowed
// (cinematic slow motion, never a frozen frame) down to MIN_RATE; if
// still too short, the line is flagged before rendering. Music ducks
// under speech; voice lines are normalised to one loudness target.

export const LEAD_IN_SEC = 0.3; // breath before a line starts
export const TAIL_SEC = 0.35; // after a line ends
export const MIN_RATE = 0.75; // slowest playback used to fit speech
export const DISSOLVE_SEC = 0.35;
export const MUSIC_BED_GAIN = 0.32;
export const MUSIC_DUCK_GAIN = 0.08;
export const DUCK_RAMP_SEC = 0.18;
export const TARGET_RMS_DBFS = -20; // ≈ -16 LUFS for speech, RMS approximation

export interface SceneTimingInput {
  sceneIndex: number;
  clipSec: number; // source clip duration
  voiceSec: number | null; // measured speech duration, null = no line
}

export interface SceneTiming {
  sceneIndex: number;
  filmStart: number;
  filmEnd: number;
  playbackRate: number;
  voiceStart: number | null; // on film timeline
  voiceEnd: number | null;
  fits: boolean; // speech fits inside the scene without cutting
}

export function planTimeline(scenes: SceneTimingInput[], opts: { dissolve?: number } = {}): SceneTiming[] {
  const dissolve = opts.dissolve ?? DISSOLVE_SEC;
  const out: SceneTiming[] = [];
  let t = 0;
  scenes.forEach((s, i) => {
    const need = s.voiceSec ? s.voiceSec + LEAD_IN_SEC + TAIL_SEC : 0;
    let rate = 1;
    if (need > s.clipSec) rate = Math.max(MIN_RATE, s.clipSec / need);
    const sceneSec = s.clipSec / rate;
    const start = i === 0 ? 0 : Math.max(0, t - dissolve); // overlap = dissolve, no black gap
    const end = start + sceneSec;
    const vStart = s.voiceSec ? start + (i === 0 ? LEAD_IN_SEC : Math.max(LEAD_IN_SEC, dissolve)) : null;
    const vEnd = vStart !== null && s.voiceSec ? vStart + s.voiceSec : null;
    out.push({
      sceneIndex: s.sceneIndex,
      filmStart: round(start),
      filmEnd: round(end),
      playbackRate: round(rate, 3),
      voiceStart: vStart === null ? null : round(vStart),
      voiceEnd: vEnd === null ? null : round(vEnd),
      fits: vEnd === null || vEnd <= end + 1e-6,
    });
    t = end;
  });
  // A line must never run into the next scene's line.
  for (let i = 1; i < out.length; i++) {
    const p = out[i - 1];
    const c = out[i];
    if (p.voiceEnd !== null && c.voiceStart !== null && c.voiceStart < p.voiceEnd + 0.15) {
      const shift = p.voiceEnd + 0.15 - c.voiceStart;
      c.voiceStart = round(c.voiceStart + shift);
      c.voiceEnd = round((c.voiceEnd as number) + shift);
      c.fits = (c.voiceEnd as number) <= c.filmEnd + 1e-6;
    }
  }
  return out;
}

export function filmDuration(t: SceneTiming[]): number {
  return t.length ? t[t.length - 1].filmEnd : 0;
}

export interface NarrationSceneInfo {
  /** Scene's own narration delay (e.g. the finale, where the hero's
   *  line opens the clip and the storyteller follows at 6 s). A scene
   *  with a delay keeps it exactly — it is never bridged earlier. */
  narrationDelaySec?: number;
  /** The scene's in-clip dialogue line ('' / omitted = none). */
  dialogueText?: string;
  /** When the dialogue starts inside its scene. */
  dialogueDelaySec?: number;
}

const WORDS_PER_SEC_NARRATION = 2.5;
const lineSeconds = (text: string) => text.trim().split(/\s+/).filter(Boolean).length / WORDS_PER_SEC_NARRATION;

/**
 * Narration placement at the join (owner request, 28 Dec 2026): the
 * storyteller BRIDGES the cuts — each scene's narration (except the
 * first scene's, and except a scene with its own narration delay)
 * starts up to `bridgeSec` BEFORE its scene's visual start, over the
 * tail of the previous clip, so the story flows across the join
 * instead of restarting at every cut. Two hard limits:
 *  - it never crowds the previous scene's dialogue: at least
 *    `clearanceSec` (default 1 s) must remain after the previous
 *    dialogue window (its delay + estimated line length) ends; if
 *    bridging would collide, the narration stays at its planned
 *    in-scene start instead;
 *  - it never overlaps the previous scene's narration or its OWN
 *    scene's dialogue window (shifted later if it ever would).
 * Mutates and returns the timings (both finishers share this).
 */
export function bridgeNarrationTimings(
  timings: SceneTiming[],
  scenes: NarrationSceneInfo[],
  opts: { bridgeSec?: number; clearanceSec?: number } = {},
): SceneTiming[] {
  const bridgeSec = opts.bridgeSec ?? 1.5;
  const clearanceSec = opts.clearanceSec ?? 1.0;
  const shift = (tm: SceneTiming, by: number) => {
    tm.voiceStart = round((tm.voiceStart as number) + by);
    tm.voiceEnd = round((tm.voiceEnd as number) + by);
    tm.fits = (tm.voiceEnd as number) <= tm.filmEnd + 1e-6;
  };
  timings.forEach((tm, i) => {
    if (tm.voiceStart === null || tm.voiceEnd === null) return;
    const info = scenes[tm.sceneIndex] || {};
    const delay = info.narrationDelaySec ?? 0;
    if (delay > 0) {
      // The scene's own delay wins outright (finale: hero speaks
      // first, storyteller at +6 s) — apply it, never bridge.
      shift(tm, delay);
    } else if (i > 0) {
      let earliest = tm.filmStart - bridgeSec;
      const prev = timings[i - 1];
      const prevInfo = scenes[prev.sceneIndex] || {};
      if (prevInfo.dialogueText && prevInfo.dialogueText.trim()) {
        const prevDlgEnd = prev.filmStart + (prevInfo.dialogueDelaySec ?? 0.3) + lineSeconds(prevInfo.dialogueText);
        earliest = Math.max(earliest, prevDlgEnd + clearanceSec);
      }
      if (prev.voiceEnd !== null) earliest = Math.max(earliest, prev.voiceEnd + 0.15);
      if (earliest < tm.voiceStart) shift(tm, earliest - tm.voiceStart);
      // else: bridging would collide — narration starts at the
      // scene boundary as planned.
    }
    // Own-scene dialogue guard: the storyteller never talks over
    // this scene's own spoken line.
    if (info.dialogueText && info.dialogueText.trim() && tm.voiceStart !== null && tm.voiceEnd !== null) {
      const dStart = tm.filmStart + (info.dialogueDelaySec ?? 0.3);
      const dEnd = dStart + lineSeconds(info.dialogueText);
      if (tm.voiceStart < dEnd && tm.voiceEnd > dStart) shift(tm, dEnd + 0.3 - tm.voiceStart);
    }
  });
  return timings;
}

/** Music gain automation: ducks under every voice line. */
export function duckingPoints(t: SceneTiming[]): { time: number; gain: number }[] {
  const pts: { time: number; gain: number }[] = [{ time: 0, gain: MUSIC_BED_GAIN }];
  for (const s of t) {
    if (s.voiceStart === null || s.voiceEnd === null) continue;
    pts.push({ time: Math.max(0, s.voiceStart - DUCK_RAMP_SEC), gain: MUSIC_BED_GAIN });
    pts.push({ time: s.voiceStart, gain: MUSIC_DUCK_GAIN });
    pts.push({ time: s.voiceEnd, gain: MUSIC_DUCK_GAIN });
    pts.push({ time: s.voiceEnd + DUCK_RAMP_SEC, gain: MUSIC_BED_GAIN });
  }
  return pts.sort((a, b) => a.time - b.time);
}

/** RMS (dBFS) of PCM samples, ignoring near-silence so pauses don't skew it. */
export function rmsDbfs(samples: Float32Array, gate = 0.01): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (Math.abs(v) < gate) continue;
    sum += v * v;
    n++;
  }
  if (!n) return -Infinity;
  return 10 * Math.log10(sum / n);
}

export function peak(samples: Float32Array): number {
  let p = 0;
  for (let i = 0; i < samples.length; i++) p = Math.max(p, Math.abs(samples[i]));
  return p;
}

/** Linear gain to reach the speech target, limited so peaks stay below -1 dBFS. */
export function normalizationGain(samples: Float32Array, target = TARGET_RMS_DBFS): number {
  const r = rmsDbfs(samples);
  if (!Number.isFinite(r)) return 1;
  let g = Math.pow(10, (target - r) / 20);
  const pk = peak(samples);
  if (pk > 0) g = Math.min(g, 0.89 / pk);
  return Math.max(0.25, Math.min(4, g));
}

/** Silent gaps in a voice track, in seconds (for QC "audio gaps"). */
export function findSilences(samples: Float32Array, sampleRate: number, minGapSec = 1.2, gate = 0.004): { start: number; end: number }[] {
  const win = Math.max(1, Math.round(sampleRate * 0.02));
  const out: { start: number; end: number }[] = [];
  let silentFrom = -1;
  for (let i = 0; i < samples.length; i += win) {
    let s = 0;
    const lim = Math.min(samples.length, i + win);
    for (let k = i; k < lim; k++) s += samples[k] * samples[k];
    const rms = Math.sqrt(s / (lim - i));
    if (rms < gate) {
      if (silentFrom < 0) silentFrom = i;
    } else if (silentFrom >= 0) {
      if ((i - silentFrom) / sampleRate >= minGapSec) out.push({ start: silentFrom / sampleRate, end: i / sampleRate });
      silentFrom = -1;
    }
  }
  if (silentFrom >= 0 && (samples.length - silentFrom) / sampleRate >= minGapSec) out.push({ start: silentFrom / sampleRate, end: samples.length / sampleRate });
  return out;
}

function round(n: number, d = 3): number {
  const f = Math.pow(10, d);
  return Math.round(n * f) / f;
}
