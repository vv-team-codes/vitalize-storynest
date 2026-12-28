// Finisher for background film jobs: when a job's scenes all have
// their assets (clip URLs + storyteller narration files, produced
// server-side by api/film-job.js), this joins them into the finished
// film in the browser — the same timeline, caption and render rules
// the in-tab pipeline (filmPipeline.ts) uses for its mixed
// dialogue + narration mode. Rendering is a browser engine, so the
// join happens in whichever tab finishes the job (the Video Studio
// page if it is still open, or My Creations via "Finish film").

import { cuesFromWords, estimateWordTimes, LANGS, toSrt, type CaptionCue } from './captions';
import { decodeAudio } from './speechService';
import { bridgeNarrationTimings, planTimeline } from './timeline';
import { buildStoryText } from './storyText';
import { dimensionsFor, renderFilm } from './filmRenderer';
import type { FilmJobData } from '../filmJobApi';

export interface FinishedFilm {
  blob: Blob;
  extension: string;
  srt: string;
}

export async function finishFilmJob(
  job: FilmJobData,
  opts: { onProgress?: (pct: number) => void; isCancelled?: () => boolean } = {},
): Promise<FinishedFilm> {
  const scenes = job.scenes;
  if (!scenes.length || scenes.some((s) => !s.clipUrl)) {
    throw new Error('Some scenes are not filmed yet.');
  }
  const lang = LANGS.en;
  const heroName = job.hero?.name && !/^(the\s+)?(hero|child)$/i.test(job.hero.name.trim()) ? job.hero.name : undefined;

  // Storyteller lines: fetch + measure, exactly like the pipeline.
  const voiceBlobs = new Map<number, Blob>();
  const voiceDur = new Map<number, number>();
  for (let i = 0; i < scenes.length; i++) {
    const url = scenes[i].narrationUrl;
    if (!url) continue;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Could not download a narration line.');
    const blob = await res.blob();
    voiceBlobs.set(i, blob);
    const buf = await decodeAudio(blob);
    if (buf) voiceDur.set(i, buf.duration);
  }

  // Timeline (speech-fitted) with NO dissolve overlap — the title
  // and end cards overlay the first/last clips, so the film is
  // exactly the sum of its clip durations — then narration
  // placement identical to the in-tab finisher: a scene's own delay
  // is honoured (finale), otherwise the storyteller bridges each
  // join (up to 1.5 s early, 1 s clear of any previous dialogue).
  const timings = planTimeline(
    scenes.map((s, i) => ({ sceneIndex: i, clipSec: s.durationSec, voiceSec: voiceDur.get(i) ?? null })),
    { dissolve: 0 },
  );
  bridgeNarrationTimings(timings, scenes.map((s) => ({
    narrationDelaySec: s.narrationDelaySec,
    dialogueText: s.dialogueText || '',
    dialogueDelaySec: s.dialogueDelaySec,
  })));

  // Captions: narration from estimated word times at its timeline
  // position (no speaker label); dialogue estimated at its position
  // inside the clip (it is spoken natively in the clip itself).
  const cues: CaptionCue[] = [];
  for (const tm of timings) {
    const sc = scenes[tm.sceneIndex];
    const narration = (sc.narrationText || '').trim();
    if (narration && tm.voiceStart !== null) {
      const words = estimateWordTimes(narration, voiceDur.get(tm.sceneIndex) || 2);
      cues.push(...cuesFromWords(words, { offset: tm.voiceStart, sceneIndex: tm.sceneIndex, speaker: undefined, lang, source: 'estimated' }));
    }
    const dlg = (sc.dialogueText || '').trim();
    if (dlg) {
      const start = tm.filmStart + (sc.dialogueDelaySec ?? (tm.voiceStart !== null && tm.voiceEnd !== null ? (tm.voiceEnd - tm.filmStart) + 1.0 : 0.3));
      if (start < tm.filmEnd - 0.5) {
        const est = estimateWordTimes(dlg, Math.max(1.2, tm.filmEnd - start - 0.3));
        const sp = sc.dialogueSpeaker || heroName;
        cues.push(...cuesFromWords(est, { offset: start, sceneIndex: tm.sceneIndex, speaker: sp, lang, source: 'estimated' }));
      }
    }
  }

  // Title + end cards only (no location cards — see filmPipeline).
  const tagline = job.tagline || (heroName ? `Starring ${heroName}` : undefined);
  const storyText = buildStoryText({
    title: job.title,
    tagline,
    scenes: timings.map((t) => ({ sceneIndex: t.sceneIndex, filmStart: t.filmStart, filmEnd: t.filmEnd })),
    locationCards: false,
  });
  if (timings.length) {
    const last = timings[timings.length - 1];
    storyText.push({
      id: 'end', kind: 'end',
      text: (job.endTitle || job.title || '').toUpperCase(),
      sub: tagline,
      start: Math.max(last.filmStart + 1, last.filmEnd - 4),
      end: last.filmEnd - 0.2,
    });
  }

  const { width, height } = dimensionsFor('9:16', '720p');
  const anyDialogue = scenes.some((s) => (s.dialogueText || '').trim());
  const out = await renderFilm({
    width,
    height,
    clips: scenes.map((s, i) => ({ sceneIndex: i, url: s.clipUrl as string })),
    timings,
    voices: [...voiceBlobs.entries()].map(([sceneIndex, blob]) => ({ sceneIndex, blob })),
    cues,
    storyText,
    captionStyle: { enabled: false, showSpeaker: true },
    storyTextStyle: { enabled: true, font: '"Cinzel", "Playfair Display", Georgia, serif', color: '#FFFFFF', accent: '#F2C46D' },
    clipAudio: true,
    // Dialogue lives inside the clips: near-full clip level, ducked
    // only under the storyteller's narration windows.
    clipGain: anyDialogue ? { bed: 0.9, duck: 0.1 } : undefined,
    onProgress: opts.onProgress || (() => undefined),
    isCancelled: opts.isCancelled || (() => false),
  });
  if ('error' in out) throw new Error(out.error);
  return { blob: out.blob, extension: out.extension, srt: toSrt(cues) };
}
