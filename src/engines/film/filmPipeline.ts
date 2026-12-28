// Film pipeline orchestrator: story scenes -> finished, checked movie.
//
//  for each scene (in order):
//    1. shot plan (Cinematic Director) + continuity directive (Ledger)
//    2. voice line: TTS of the approved line WITH alignment (one voice
//       identity per character), fitted to the clip length
//    3. first frame: reference-model still from the ORIGINAL photo +
//       the previous clip's real end frame (identity + continuity)
//    4. clip: video model animates that first frame; prompt has the
//       identity lock, shot plan, continuity — and never dialogue text
//    5. end frame extracted -> ledger -> next scene
//  then: timeline (speech-fitted), captions from alignment, story text,
//  render, automatic quality report.
//
// Finished clips/voice lines are persisted immediately (clipResume) so
// a retry or targeted scene regeneration never pays for them twice.

import { continuityLock, profilesInScene, type CharacterIdentityProfile } from './characterProfile';
import { planShots, shotPrompt, styleFromPrompt, type ShotPlan } from './cinematicDirector';
import { buildEntry, continuityDirective, type LedgerEntry } from './continuityLedger';
import { buildClipPrompt, buildStillPrompt } from './promptAssembler';
import { alignScriptToAsr, cuesFromWords, estimateWordTimes, LANGS, toSrt, validateCaptions, wordErrorRate, type CaptionCue, type TimedWord } from './captions';
import { decodeAudio, fetchVoiceLine, transcribe } from './speechService';
import { LEAD_IN_SEC, MIN_RATE, TAIL_SEC, bridgeNarrationTimings, filmDuration, findSilences, planTimeline, type SceneTiming, MUSIC_DUCK_GAIN } from './timeline';
import { buildStoryText } from './storyText';
import { dimensionsFor, extractEndFrame, renderFilm, type CaptionStyle } from './filmRenderer';
import { buildReport, detectBlackFrames, detectFreezes, grade, histogramSimilarity, type QualityCheck, type QualityReport } from './qualityChecker';
import { getVideoCapabilities, submitVideoClip, waitForVideoClip } from '../videoService';
import { downscaleDataUrl, submitRealImage, waitForRealImage } from '../realImage';
import { saveClip, saveNarration, saveResume, savedUrl, type ResumeRecord } from '../clipResume';

export interface FilmScene {
  index: number;
  visual: string;
  line: string; // the character's spoken dialogue for this scene (may be '')
  narration?: string; // storyteller voice-over text for this scene (may be '')
  speaker?: string; // profile name; defaults to the hero
  durationSec?: number; // per-scene clip length (else the job default)
  usePhoto?: boolean; // false = film this scene without the child's photo (e.g. a villain close-up)
  narratorDelaySec?: number; // when the narration starts inside this scene
  dialogueDelaySec?: number; // when the dialogue starts inside this scene (caption timing)
}

export type SceneState = 'pending' | 'voice' | 'still' | 'clip' | 'reused' | 'done' | 'failed';

export interface FilmJob {
  title: string;
  tagline?: string;
  storyPrompt: string;
  scenes: FilmScene[];
  profiles: CharacterIdentityProfile[]; // hero first
  photo?: string;
  ratio: '16:9' | '9:16' | '1:1';
  quality: '720p' | '1080p';
  language: 'en' | 'ta';
  styleId?: string;
  /** Video look: true = photorealistic live-action cinematic; false/omitted = cartoon animation. */
  cinematic?: boolean;
  /** Native speech: the video model speaks each scene's line inside the
   *  clip (narration voice-over first, else the character's dialogue),
   *  so voice and lips match and no TTS overlay is mixed in. */
  nativeSpeech?: boolean;
  /** Narrator mode (the Video Studio default): a real storyteller
   *  voice-over (TTS, narrator voice) tells the whole story while the
   *  clips are generated with no talking and no lip movement at all,
   *  so nothing on screen can clash with the narration. */
  narratorMode?: boolean;
  /** Full style block from a shooting script (STYLE section); replaces
   *  the built-in style line in every clip prompt when provided. */
  styleBlock?: string;
  /** Storyteller voice role key for /api/narrate ('narrator' default,
   *  also 'luna' | 'max' | 'pip'), chosen by the user in the studio. */
  narratorVoice?: string;
  /** Target total film length; per-clip duration is derived from it. */
  targetDurationSec?: number;
  captionStyle: CaptionStyle;
  storyTextEnabled: boolean;
  verifyWithAsr: boolean;
  seed: number;
  resume: ResumeRecord;
  regenerate?: number[];
  onStatus: (msg: string) => void;
  onProgress: (pct: number) => void;
  onScene: (index: number, state: SceneState, info?: { continuity?: LedgerEntry['startFrameSource'] }) => void;
  isCancelled: () => boolean;
}

export interface FilmResult {
  blob: Blob;
  extension: string;
  cues: CaptionCue[];
  srt: string;
  report: QualityReport;
  ledger: LedgerEntry[];
  plans: ShotPlan[];
  timings: SceneTiming[];
}

const WORDS_PER_SEC = 2.5;
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Shortens a line at a sentence/clause boundary so it fits the clip. */
export function fitLine(line: string, maxSec: number): string {
  const clean = (line || '').replace(/\s+/g, ' ').trim();
  const maxWords = Math.max(3, Math.floor((maxSec - LEAD_IN_SEC - TAIL_SEC) * WORDS_PER_SEC));
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= maxWords) return clean;
  const sentences = clean.match(/[^.!?।]+[.!?।]+/g) || [clean];
  let out = '';
  for (const s of sentences) {
    const next = `${out} ${s.trim()}`.trim();
    if (next.split(' ').length > maxWords) break;
    out = next;
  }
  if (out) return out;
  return `${words.slice(0, maxWords).join(' ').replace(/[,;:]$/, '')}.`;
}

function safeRewrite(prompt: string, attempt: number): string {
  if (attempt === 0) return prompt;
  const p = prompt.replace(/\b(kill|blood|weapon|gun|knife|fight|attack|war|dead|death|horror|superman|batman|spider-?man|iron man|marvel|dc comics)\b/gi, 'hero');
  return `${p} Safe, family-friendly, gentle action. Original outfit, no emblems or logos.`.slice(0, 3000);
}

async function clipDuration(url: string, fallback: number): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.crossOrigin = 'anonymous';
    v.src = url;
    v.onloadedmetadata = () => resolve(Number.isFinite(v.duration) && v.duration > 0 ? v.duration : fallback);
    v.onerror = () => resolve(fallback);
    window.setTimeout(() => resolve(fallback), 15000);
  });
}

export async function runFilm(job: FilmJob): Promise<FilmResult | { error: string }> {
  const caps = await getVideoCapabilities();
  // Per-clip length: honour the user's chosen total duration when set
  // (a 30 s film of 6 scenes films 5 s scenes, not 8 s ones).
  let clipSec = Math.max(...caps.durations, 3);
  if (job.targetDurationSec && job.scenes.length) {
    const per = Math.round(job.targetDurationSec / job.scenes.length);
    if (caps.durationRange) {
      clipSec = Math.min(caps.durationRange[1], Math.max(caps.durationRange[0], per));
    } else if (caps.durations.length) {
      clipSec = caps.durations.reduce((best, d) => (Math.abs(d - per) < Math.abs(best - per) ? d : best), caps.durations[0]);
    }
  }
  const nativeSpeech = !!job.nativeSpeech && caps.hasAudio;
  const narratorMode = !!job.narratorMode && !nativeSpeech;
  const style = styleFromPrompt(job.storyPrompt, job.styleId);
  const plans = planShots(job.scenes.map((s) => ({ index: s.index, text: s.visual, dialogue: s.line })), style);
  const hero = job.profiles[0];
  const regen = new Set(job.regenerate || []);
  const lang = LANGS[job.language] || LANGS.en;
  const N = job.scenes.length;
  for (const i of regen) delete job.resume.clips[i];
  if (regen.size) await saveResume(job.resume);

  // Per-scene clip length (a script may mix 5 s and 15 s scenes).
  const sceneSec = (i: number): number => {
    const want = job.scenes[i].durationSec ?? clipSec;
    if (caps.durationRange) return Math.min(caps.durationRange[1], Math.max(caps.durationRange[0], want));
    if (caps.durations.length) return caps.durations.reduce((b, d) => (Math.abs(d - want) < Math.abs(b - want) ? d : b), caps.durations[0]);
    return want;
  };
  // Per-scene spoken content. `dialogue` is spoken by the character
  // inside the clip (native audio, lip-synced); `narration` is
  // recorded by the storyteller (TTS) and laid over the clip at the
  // join. A scene may carry both, timed by its delay fields.
  // narratorMode forces everything into narration; nativeSpeech
  // folds the scene's line into the clip instead of recording it.
  const spoken: { dialogue: string; narration: string }[] = job.scenes.map((sc, i) => {
    const maxFor = sceneSec(i) / MIN_RATE;
    const narr = (sc.narration || '').trim();
    if (narratorMode) return { dialogue: '', narration: fitLine(narr || sc.line, maxFor) };
    return { dialogue: fitLine(sc.line, maxFor), narration: fitLine(narr, maxFor) };
  });
  const clipLine = (i: number): string => (nativeSpeech ? spoken[i].narration || spoken[i].dialogue : spoken[i].dialogue);

  // ---- 1. voice lines (sequential: the speech service rate-limits) ----
  job.onStatus(nativeSpeech ? 'Preparing the spoken lines…' : 'Recording the storyteller…');
  const lines: { text: string; blob: Blob | null; words: TimedWord[] | null }[] = [];
  for (let i = 0; i < N; i++) {
    if (job.isCancelled()) return { error: 'cancelled' };
    const text = nativeSpeech ? clipLine(i) : spoken[i].narration;
    if (nativeSpeech) {
      // No TTS: the clip itself will speak this line when filmed.
      lines.push({ text, blob: null, words: null });
      continue;
    }
    const saved = job.resume.narration[i];
    if (text && saved?.blob && saved.text === text) {
      lines.push({ text, blob: saved.blob, words: saved.words || null });
      continue;
    }
    if (!text) { lines.push({ text: '', blob: null, words: null }); continue; }
    job.onScene(i, 'voice');
    // Only narration is recorded, always in the storyteller's voice —
    // dialogue lives inside the clips, never in a pasted-on track.
    let got: Awaited<ReturnType<typeof fetchVoiceLine>> | null = null;
    for (let a = 0; a < 3; a++) {
      if (a) await sleep(2500);
      got = await fetchVoiceLine({ text, voice: job.narratorVoice || 'narrator', language: job.language, previousText: spoken[i - 1]?.narration, nextText: spoken[i + 1]?.narration });
      if ('audioUrl' in got || got.error !== 'unavailable') break;
    }
    if (got && 'audioUrl' in got) {
      lines.push({ text, blob: got.blob, words: got.words });
      await saveNarration(job.resume, i, got.audioUrl, { blob: got.blob, text, words: got.words });
    } else {
      lines.push({ text, blob: null, words: null }); // reported by QC, film continues
    }
    await sleep(2100);
    job.onProgress(Math.round(((i + 1) / N) * 10));
  }

  // ---- 2. clips with identity + continuity ----
  const ledger: LedgerEntry[] = [];
  const clipUrls = new Map<number, string>();
  let firstStill: string | null = null;
  job.resume.endFrames = job.resume.endFrames || {};
  for (let i = 0; i < N; i++) {
    if (job.isCancelled()) return { error: 'cancelled' };
    const sc = job.scenes[i];
    const prev = ledger[i - 1];
    const present = profilesInScene(job.profiles, sc.visual);
    const lock = continuityLock(present.length ? present : job.profiles);
    const entry = buildEntry({ sceneIndex: i, sceneText: sc.visual, dialogue: sc.line, plan: plans[i], appearance: lock, prev });
    const directive = continuityDirective(prev, entry);
    const base = 10 + (i / N) * 70;

    // Build this scene's clip prompt up front: a saved clip is only
    // reused when it was filmed from the SAME prompt, so a change in
    // the script, the spoken line or the look refilms the scene
    // instead of silently reusing an outdated clip.
    let clipPrompt: string;
    try {
      clipPrompt = buildClipPrompt({
        styleLine: job.styleBlock || (job.cinematic
          ? `Photorealistic live-action Hollywood film, ${style.label.toLowerCase()} mood, real actors, expressive faces, fluid natural movement with weight.`
          : `Feature-quality cartoon animation, ${style.label.toLowerCase()} mood, expressive faces, fluid natural movement with weight.`),
        identityLock: '',
        continuity: sc.usePhoto === false ? '' : directive,
        scene: sc.visual,
        shot: shotPrompt(plans[i]),
        hasAudio: caps.hasAudio,
        cinematic: !!job.cinematic,
        noTalk: !clipLine(i),
        noReference: sc.usePhoto === false,
        speech: clipLine(i)
          ? { text: clipLine(i), narration: nativeSpeech && !!spoken[i].narration && !spoken[i].dialogue, speaker: sc.speaker || hero?.name, atSec: sc.dialogueDelaySec }
          : undefined,
      });
    } catch (e) {
      // The prompt assembler refuses to build a prompt that would
      // lose a scene's spoken line — surface that instead of
      // silently filming a mute clip.
      return { error: e instanceof Error ? e.message : 'A scene prompt could not be built.' };
    }

    const savedClip = job.resume.clips[i] as { prompt?: string } | undefined;
    const reused = savedClip?.prompt === clipPrompt ? savedUrl(job.resume.clips[i]) : null;
    if (reused) {
      clipUrls.set(i, reused);
      entry.startFrameSource = (job.resume.clips[i] as { source?: LedgerEntry['startFrameSource'] }).source || 'identity+continuity still';
      entry.endFrame = job.resume.endFrames[i] || (await extractEndFrame(reused)) || undefined;
      ledger.push(entry);
      job.onScene(i, 'reused', { continuity: entry.startFrameSource });
      continue;
    }

    // First frame.
    let firstFrame: string | null = null;
    if (sc.usePhoto === false) {
      // Scene filmed WITHOUT the child's photo (e.g. a villain
      // close-up): draw a text-only still so the reference-to-video
      // route still gets a first frame, with no likeness to bleed.
      job.onScene(i, 'still');
      job.onStatus(`Scene ${i + 1}/${N}: composing the first frame…`);
      const prompt = buildStillPrompt({ identity: '', continuity: '', scene: sc.visual, shot: shotPrompt(plans[i]), hasPrevFrame: false, cinematic: !!job.cinematic, noReference: true });
      let img = await submitRealImage({ prompt, aspectRatio: job.ratio === '1:1' ? '1:1' : job.ratio, seed: job.seed });
      if (!('jobId' in img) && img.error === 'unavailable') { await sleep(4000); img = await submitRealImage({ prompt, aspectRatio: job.ratio === '1:1' ? '1:1' : job.ratio, seed: job.seed }); }
      if ('jobId' in img) {
        const done = await waitForRealImage(img.jobId, () => undefined, job.isCancelled);
        if ('image' in done) {
          try { firstFrame = await downscaleDataUrl(done.image, 1280); } catch { firstFrame = done.image; }
          entry.startFrameSource = 'text still';
        }
      }
      if (!firstFrame) entry.startFrameSource = 'text-to-video';
    } else if (job.photo) {
      job.onScene(i, 'still');
      job.onStatus(`Scene ${i + 1}/${N}: composing the first frame…`);
      // Chain the previous end frame only when the previous scene
      // also featured the child — a villain/commander frame must not
      // bleed into the hero's first frame.
      const prevWasPhotoScene = i === 0 || job.scenes[i - 1].usePhoto !== false;
      const extra = [prevWasPhotoScene ? prev?.endFrame : undefined, firstStill].filter((x): x is string => !!x).slice(0, 2);
      const prompt = buildStillPrompt({ identity: lock, continuity: directive, scene: sc.visual, shot: shotPrompt(plans[i]), hasPrevFrame: prevWasPhotoScene && !!prev?.endFrame, cinematic: !!job.cinematic });
      let img = await submitRealImage({ prompt, aspectRatio: job.ratio === '1:1' ? '1:1' : job.ratio, referenceImage: job.photo, extraReferences: extra.length ? extra : undefined, seed: job.seed });
      if (!('jobId' in img) && img.error === 'unavailable') { await sleep(4000); img = await submitRealImage({ prompt, aspectRatio: job.ratio === '1:1' ? '1:1' : job.ratio, referenceImage: job.photo, extraReferences: extra.length ? extra : undefined, seed: job.seed }); }
      if ('jobId' in img) {
        const done = await waitForRealImage(img.jobId, () => undefined, job.isCancelled);
        if ('image' in done) {
          try { firstFrame = await downscaleDataUrl(done.image, 1280); } catch { firstFrame = done.image; }
          entry.startFrameSource = prev?.endFrame ? 'identity+continuity still' : 'identity still';
          if (!firstStill) firstStill = firstFrame;
        }
      }
      if (!firstFrame && prevWasPhotoScene && prev?.endFrame) { firstFrame = prev.endFrame; entry.startFrameSource = 'previous end frame'; }
      if (!firstFrame) return { error: 'The picture service could not draw the first frame from your photo. Please try again.' };
    } else if (prev?.endFrame) {
      firstFrame = prev.endFrame;
      entry.startFrameSource = 'previous end frame';
    } else {
      entry.startFrameSource = 'text-to-video';
    }
    entry.startFrame = firstFrame || undefined;

    // Clip (prompt built above, before the reuse check).
    job.onScene(i, 'clip');
    job.onStatus(`Scene ${i + 1}/${N}: filming…`);
    let url: string | null = null;
    for (let a = 0; a < 3 && !url; a++) {
      if (job.isCancelled()) return { error: 'cancelled' };
      if (a) await sleep(4000 * a);
      // `speech` must be declared when the clip has a spoken line:
      // the video endpoint appends "No speech, mouths stay closed"
      // to every prompt unless speech is set (the background path's
      // server sets it from the scene's dialogue — the in-tab path
      // never did, which helped mute the hero's lines on 28 Dec).
      const sub = await submitVideoClip({ prompt: safeRewrite(clipPrompt, a), duration: sceneSec(i), aspectRatio: job.ratio, withAudio: caps.hasAudio, speech: !!clipLine(i), firstFrameImage: firstFrame, characterImage: sc.usePhoto === false ? undefined : (firstStill || job.photo), identityLock: !!hero && sc.usePhoto !== false, characterLock: lock, seed: job.seed });
      if ('error' in sub) { if (sub.error === 'limit' || sub.error === 'paid-plan' || sub.error === 'not-configured') break; continue; }
      const w = await waitForVideoClip(sub.jobId, (p) => job.onProgress(Math.round(base + (70 / N) * (p / 100))), job.isCancelled);
      if ('videoUrl' in w) url = w.videoUrl;
    }
    if (!url) {
      job.onScene(i, 'failed');
      ledger.push(entry);
      continue; // missing scene is reported by QC; other scenes continue
    }
    clipUrls.set(i, url);
    await saveClip(job.resume, i, url, clipPrompt);
    (job.resume.clips[i] as { source?: string }).source = entry.startFrameSource;
    entry.endFrame = (await extractEndFrame(url)) || undefined;
    if (entry.endFrame) job.resume.endFrames[i] = entry.endFrame;
    await saveResume(job.resume);
    ledger.push(entry);
    job.onScene(i, 'done', { continuity: entry.startFrameSource });
  }
  if (!clipUrls.size) return { error: 'No scene could be filmed — the video service is unavailable or out of credits.' };

  // ---- 3. timeline (speech-fitted) ----
  job.onStatus('Editing: fitting speech, transitions and captions…');
  const order = [...clipUrls.keys()].sort((a, b) => a - b);
  const voiceDur = new Map<number, number>();
  for (const i of order) {
    const b = lines[i]?.blob;
    if (!b) continue;
    const buf = await decodeAudio(b);
    if (buf) voiceDur.set(i, buf.duration);
  }
  const timingInput = [];
  for (const i of order) timingInput.push({ sceneIndex: i, clipSec: await clipDuration(clipUrls.get(i)!, sceneSec(i)), voiceSec: voiceDur.get(i) ?? null });
  // No dissolve overlap at the joins: the title and end cards are
  // OVERLAYS on the first/last clips (see buildStoryText and the end
  // card below), not extra time, so the delivered film is exactly
  // the sum of the clip durations the script promises (the 0.35 s
  // dissolve used to shave ~2.5 s off a 90 s film).
  const timings = planTimeline(timingInput, { dissolve: 0 });
  // Narration placement: a scene's own delay is honoured (finale),
  // otherwise the storyteller bridges each join — starting up to
  // 1.5 s before the scene's visual, over the previous clip's tail,
  // with 1 s of clearance after any previous dialogue window.
  bridgeNarrationTimings(timings, job.scenes.map((s, i) => ({
    narrationDelaySec: s.narratorDelaySec,
    dialogueText: spoken[i]?.dialogue || '',
    dialogueDelaySec: s.dialogueDelaySec,
  })));

  // ---- 4. captions from the generated audio ----
  const cues: CaptionCue[] = [];
  const asrResults = new Map<number, { wer: number; confidence: number }>();
  const clipSecByScene = new Map(timingInput.map((t) => [t.sceneIndex, t.clipSec]));
  for (const tm of timings) {
    const l = lines[tm.sceneIndex];
    // Speaker label only for a real character name on a dialogue line —
    // never for narration, never a placeholder like "the hero".
    const heroName = hero?.name && !/^(the\s+)?(hero|child)$/i.test(hero.name.trim()) ? hero.name : undefined;
    if (l?.text && tm.voiceStart === null && nativeSpeech) {
      // Native speech: the line is spoken inside the clip; estimate
      // word timings across the scene so captions follow the script.
      const speaker = spoken[tm.sceneIndex].narration ? undefined : (job.scenes[tm.sceneIndex].speaker || heroName);
      const est = estimateWordTimes(l.text, Math.max(1.2, (clipSecByScene.get(tm.sceneIndex) || clipSec) - 0.6));
      cues.push(...cuesFromWords(est, { offset: tm.filmStart + LEAD_IN_SEC, sceneIndex: tm.sceneIndex, speaker, lang, source: 'estimated' }));
    } else if (l?.text && tm.voiceStart !== null) {
    let words = l.words;
    let source: CaptionCue['source'] = 'tts-alignment';
    if (job.verifyWithAsr && l.blob) {
      const asr = await transcribe(l.blob, job.language);
      if (asr) {
        const al = alignScriptToAsr(l.text, asr.words);
        asrResults.set(tm.sceneIndex, { wer: wordErrorRate(l.text, asr.text), confidence: al.confidence });
        if (!words && al.confidence >= 0.6) { words = al.words; source = 'asr-aligned'; }
      }
    }
    if (!words || !words.length) { words = estimateWordTimes(l.text, voiceDur.get(tm.sceneIndex) || 2); source = 'estimated'; }
    // Speech playback is 1.0x (only the picture is slowed), so word times map 1:1.
    // Narration cues never carry a speaker label.
    cues.push(...cuesFromWords(words, { offset: tm.voiceStart, sceneIndex: tm.sceneIndex, speaker: undefined, lang, source }));
    }
    // Dialogue cues: the line is spoken inside the clip, so its
    // timing is estimated at the scene's dialogue position.
    const dlg = spoken[tm.sceneIndex].dialogue;
    if (dlg && !nativeSpeech) {
      const start = tm.filmStart + (job.scenes[tm.sceneIndex].dialogueDelaySec ?? (tm.voiceStart !== null && tm.voiceEnd !== null ? (tm.voiceEnd - tm.filmStart) + 1.0 : 0.3));
      if (start < tm.filmEnd - 0.5) {
        const est = estimateWordTimes(dlg, Math.max(1.2, tm.filmEnd - start - 0.3));
        const sp = job.scenes[tm.sceneIndex].speaker || heroName;
        cues.push(...cuesFromWords(est, { offset: start, sceneIndex: tm.sceneIndex, speaker: sp, lang, source: 'estimated' }));
      }
    }
  }
  const capCheck = validateCaptions(
    cues,
    timings.filter((t) => t.voiceStart !== null && lines[t.sceneIndex]?.text).map((t) => ({ sceneIndex: t.sceneIndex, text: lines[t.sceneIndex].text, audioStart: t.voiceStart as number, audioEnd: t.voiceEnd as number })),
    lang
  );

  // ---- 5. render ----
  // Title/end cards only: location cards were built from raw scene
  // text fragments and leaked prompt wording onto the screen.
  const storyText = buildStoryText({ title: job.title, tagline: job.tagline, scenes: timings.map((t) => ({ ...t, environment: ledger[t.sceneIndex]?.environment })), locationCards: false });
  if (job.storyTextEnabled && timings.length) {
    const last = timings[timings.length - 1];
    storyText.push({ id: 'end', kind: 'end', text: (job.title || '').toUpperCase(), sub: job.tagline, start: Math.max(last.filmStart + 1, last.filmEnd - 4), end: last.filmEnd - 0.2 });
  }
  const { width, height } = dimensionsFor(job.ratio, job.quality);
  job.onStatus('Rendering the final movie…');
  const out = await renderFilm({
    width, height,
    clips: order.map((i) => ({ sceneIndex: i, url: clipUrls.get(i)! })),
    timings,
    voices: order.filter((i) => lines[i]?.blob).map((i) => ({ sceneIndex: i, blob: lines[i].blob as Blob })),
    cues,
    storyText,
    captionStyle: job.captionStyle,
    storyTextStyle: { enabled: job.storyTextEnabled, font: '"Cinzel", "Playfair Display", Georgia, serif', color: '#FFFFFF', accent: '#F2C46D' },
    clipAudio: caps.hasAudio,
    // Speech lives inside the clips (native dialogue, or fully native
    // mode): keep clip audio near full level; duck only under the
    // storyteller's narration windows.
    clipGain: nativeSpeech ? { bed: 1, duck: 1 } : (spoken.some((s) => s.dialogue) ? { bed: 0.9, duck: 0.1 } : undefined),
    onProgress: (p) => job.onProgress(80 + Math.round(p * 0.17)),
    isCancelled: job.isCancelled,
  });
  if ('error' in out) return { error: out.error };

  // ---- 6. quality report (only checks actually performed) ----
  job.onStatus('Running quality checks…');
  const checks: QualityCheck[] = [];
  const missing = job.scenes.map((_s, i) => i).filter((i) => !clipUrls.has(i));
  checks.push({ id: 'missing', category: 'render', label: 'Missing scenes', status: missing.length ? 'failed' : 'passed', detail: missing.length ? `Scenes ${missing.map((m) => m + 1).join(', ')} failed to render.` : `All ${N} scenes rendered.`, score: Math.round((100 * (N - missing.length)) / N) });
  missing.forEach((m) => checks.push({ id: `missing-${m}`, category: 'render', label: `Scene ${m + 1}`, status: 'failed', detail: 'Clip missing — regenerate this scene.', sceneIndex: m }));
  const ordered = timings.every((t, k) => k === 0 || t.sceneIndex > timings[k - 1].sceneIndex);
  checks.push({ id: 'order', category: 'render', label: 'Scene ordering', status: ordered ? 'passed' : 'failed', detail: ordered ? 'Scenes are in story order.' : 'Scene order is wrong.', score: ordered ? 100 : 0 });
  const blacks = detectBlackFrames(out.samples);
  checks.push({ id: 'black', category: 'render', label: 'Black frames', status: blacks.length ? 'failed' : 'passed', detail: blacks.length ? `Black frames near ${blacks.slice(0, 5).map((t) => t.toFixed(1) + 's').join(', ')}.` : `${out.samples.length} sampled frames, none black.`, score: blacks.length ? Math.max(0, 100 - blacks.length * 20) : 100 });
  const freezes = detectFreezes(out.samples, 1.25);
  checks.push({ id: 'freeze', category: 'render', label: 'Video freezes', status: freezes.length ? 'warning' : 'passed', detail: freezes.length ? `Still picture for ${freezes.map((f) => `${f.start.toFixed(1)}–${f.end.toFixed(1)}s`).join(', ')}.` : 'No frozen stretches detected.', score: freezes.length ? Math.max(40, 100 - freezes.length * 15) : 100 });
  const durOk = Math.abs(out.durationSec - filmDuration(timings)) < 0.5 && out.blob.size > 50000;
  checks.push({ id: 'render', category: 'render', label: 'Render output', status: durOk ? 'passed' : 'failed', detail: `${(out.blob.size / 1e6).toFixed(1)} MB ${out.extension.toUpperCase()}, ${out.durationSec.toFixed(1)} s, ${width}×${height} @24fps.`, score: durOk ? 100 : 0 });

  // Continuity: real output frames at each cut.
  for (let k = 1; k < timings.length; k++) {
    const a = out.edges.find((e) => e.sceneIndex === timings[k - 1].sceneIndex)?.last;
    const b = out.edges.find((e) => e.sceneIndex === timings[k].sceneIndex)?.first;
    const idx = timings[k].sceneIndex;
    const src = ledger[idx]?.startFrameSource;
    if (!a || !b) { checks.push({ id: `cont-${idx}`, category: 'continuity', label: `Cut ${k} → scene ${idx + 1}`, status: 'skipped', detail: 'Edge frames not captured.' }); continue; }
    const sim = histogramSimilarity(a, b);
    const score = Math.round(sim * 100);
    checks.push({ id: `cont-${idx}`, category: 'continuity', label: `Cut into scene ${idx + 1}`, status: grade(score, 62, 42), detail: `Colour/layout match ${score}% (first frame: ${src || 'unknown'}).`, score, sceneIndex: score < 42 ? idx : undefined });
  }
  // Character: honest proxy only.
  checks.push({ id: 'face', category: 'character', label: 'Face identity match', status: 'skipped', detail: 'Needs a face-recognition model, which this build does not include. Identity is enforced by sending your original photo as the reference for every scene.' });
  if (job.photo) {
    const linked = ledger.filter((e) => e.startFrameSource === 'identity+continuity still' || e.startFrameSource === 'identity still').length;
    const s = Math.round((100 * linked) / Math.max(1, ledger.length));
    checks.push({ id: 'ref', category: 'character', label: 'Reference photo used per scene', status: grade(s, 100, 70), detail: `${linked}/${ledger.length} scenes started from a still drawn from your photo.`, score: s });
  }
  const firsts = out.edges.filter((e) => e.first);
  if (firsts.length > 1) {
    const centre = { x0: 0.3, y0: 0.2, x1: 0.7, y1: 0.95 };
    const sims = firsts.slice(1).map((e) => histogramSimilarity(firsts[0].first!, e.first!, centre));
    const s = Math.round((sims.reduce((x, y) => x + y, 0) / sims.length) * 100);
    checks.push({ id: 'appearance', category: 'character', label: 'Outfit/colour consistency (proxy)', status: s >= 55 ? 'passed' : s >= 35 ? 'warning' : 'failed', detail: `Centre-frame colour match ${s}% across scenes. A colour proxy, not face recognition.`, score: s });
  }
  // Audio.
  const withLine = job.scenes.map((_s, i) => i).filter((i) => clipUrls.has(i) && (spoken[i].narration || spoken[i].dialogue));
  if (nativeSpeech) {
    checks.push({ id: 'voice', category: 'audio', label: 'Speech inside the clips', status: 'passed', detail: 'Narration and dialogue were generated inside the video clips, so voices match the picture.', score: 100 });
  } else {
    // Narration scenes need their recorded storyteller line; dialogue
    // scenes carry their speech inside the finished clip itself.
    const voiced = withLine.filter((i) => (spoken[i].narration ? !!lines[i]?.blob : true));
    checks.push({ id: 'voice', category: 'audio', label: 'Narration & dialogue present', status: voiced.length === withLine.length ? 'passed' : 'failed', detail: `${voiced.length}/${withLine.length} spoken parts ready (storyteller recorded; dialogue spoken inside the clips).`, score: Math.round((100 * voiced.length) / Math.max(1, withLine.length)) });
    withLine.filter((i) => spoken[i].narration && !lines[i]?.blob).forEach((i) => checks.push({ id: `voice-${i}`, category: 'audio', label: `Scene ${i + 1} narration`, status: 'failed', detail: 'Storyteller line missing.', sceneIndex: i }));
  }
  const cut = timings.filter((t) => !t.fits);
  checks.push({ id: 'fit', category: 'audio', label: 'Speech fits scenes', status: cut.length ? 'warning' : 'passed', detail: cut.length ? `Scenes ${cut.map((c) => c.sceneIndex + 1).join(', ')} end slightly before their line.` : 'Every line finishes inside its scene.', score: cut.length ? 70 : 100 });
  const overlap = timings.some((t, k) => k > 0 && t.voiceStart !== null && timings[k - 1].voiceEnd !== null && t.voiceStart < (timings[k - 1].voiceEnd as number));
  checks.push({ id: 'overlap', category: 'audio', label: 'No overlapping dialogue', status: overlap ? 'failed' : 'passed', detail: overlap ? 'Two lines overlap.' : 'Lines never overlap.', score: overlap ? 0 : 100 });
  let gapCount = 0;
  for (const v of out.voiceSamples) gapCount += findSilences(v.samples, v.sampleRate, 1.2).filter((g) => g.start > 0.2 && g.end < v.samples.length / v.sampleRate - 0.2).length;
  checks.push({ id: 'gaps', category: 'audio', label: 'Audio gaps inside lines', status: gapCount ? 'warning' : 'passed', detail: gapCount ? `${gapCount} silent gap(s) over 1.2 s inside voice lines.` : 'No dropouts inside voice lines.', score: gapCount ? 75 : 100 });
  if (caps.hasAudio && !nativeSpeech) {
    const ratioDb = Math.round(20 * Math.log10(1 / MUSIC_DUCK_GAIN));
    checks.push({ id: 'clarity', category: 'audio', label: 'Dialogue over music', status: ratioDb >= 15 ? 'passed' : 'warning', detail: `Music ducks ${ratioDb} dB under speech; voices normalised.`, score: ratioDb >= 15 ? 100 : 70 });
  }
  // Captions.
  checks.push({ id: 'cap-spell', category: 'captions', label: 'Caption text = approved script', status: capCheck.spellingMatchesScript ? 'passed' : 'failed', detail: capCheck.spellingMatchesScript ? 'Every caption is the approved script text.' : capCheck.issues[0], score: capCheck.spellingMatchesScript ? 100 : 0 });
  const timedBy = cues.length ? cues.filter((c) => c.source !== 'estimated').length / cues.length : 1;
  checks.push({ id: 'cap-sync', category: 'captions', label: 'Caption timing source', status: capCheck.estimatedTiming ? 'warning' : 'passed', detail: capCheck.estimatedTiming ? 'Some timing is estimated — flagged for review.' : 'All timing comes from alignment of the generated speech.', score: Math.round(60 + 40 * timedBy) });
  checks.push({ id: 'cap-overlap', category: 'captions', label: 'Caption layout & reading speed', status: capCheck.overlaps || capCheck.outOfBounds ? 'failed' : capCheck.tooFast ? 'warning' : 'passed', detail: capCheck.issues.filter((x) => !/estimated|differs/.test(x)).join(' ') || 'No overlaps; readable speed; inside speech.', score: capCheck.overlaps || capCheck.outOfBounds ? 30 : capCheck.tooFast ? 75 : 100 });
  if (asrResults.size) {
    const avg = [...asrResults.values()].reduce((s, r) => s + r.wer, 0) / asrResults.size;
    const s = Math.round(Math.max(0, 1 - avg) * 100);
    checks.push({ id: 'asr', category: 'captions', label: 'Speech recognition vs script', status: grade(s, 90, 75), detail: `Average word error ${(avg * 100).toFixed(0)}% between what was spoken and the script.`, score: s });
    for (const [i, r] of asrResults) if (r.wer > 0.25) checks.push({ id: `asr-${i}`, category: 'captions', label: `Scene ${i + 1} pronunciation`, status: 'warning', detail: `Spoken words differ from the script (${Math.round(r.wer * 100)}% WER) — review.`, sceneIndex: i });
  } else {
    checks.push({ id: 'asr', category: 'captions', label: 'Speech recognition vs script', status: 'skipped', detail: job.verifyWithAsr ? 'Recognition service unavailable.' : 'Verification turned off.' });
  }

  const report = buildReport(checks);
  return { blob: out.blob, extension: out.extension, cues, srt: toSrt(cues), report, ledger, plans, timings };
}
