// Story movie (25 Dec 2026): the format of the sample video the person sent
// ("this is the output I am expecting"). Measured from that sample:
//   vertical 720x1280, 89 s: a title picture, seven scenes of about 10 to 15 s,
//   each scene with more than one camera view, characters who speak on screen,
//   a narrator who links the scenes, speaker captions, and a "The End" card.
//
// The narrator is recorded first, so each scene is exactly as long as its
// words need. Muse Video 2 makes the characters speak inside the clip (moving
// lips); the narrator, captions, title and end card are added here.
import { heroFilmSpecFor } from '../data/heroFilmSpecs';
import type { ThemeStoryPage } from '../data/heroThemeStories';
import type { ThemeBook } from './heroThemeBook';
import type { ThemeFilmPlan, ThemeFilmShot } from './heroThemeFilm';
import type { CaptionCue } from './film/captions';
import type { SceneTiming } from './film/timeline';

export const MOVIE_RATIO = '9:16' as const;
const WORDS_PER_SEC = 2.4;
const LEAD = 0.4;
export const TITLE_SEC = 5;
export const END_CARD_SEC = 3.5;
const MIN_SCENE = 8;
const MAX_SCENE = 15;
/** Chapters of a 12-chapter hero story that make the movie: ordinary day, gift,
 *  suit, crisis, climax, resolution, home. */
const HERO_CHAPTERS = [1, 2, 3, 6, 10, 11, 12];

export interface SpokenLine { speaker: string; line: string }
export interface LineWindow extends SpokenLine { start: number; end: number }

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
export const speakSec = (t: string) => (t ? Math.max(1.2, words(t) / WORDS_PER_SEC) : 0);
const sentences = (t: string) => t.split(/(?<=[.!?]["'\u201d]?)(?<!\b(?:Dr|Mr|Mrs|Ms)\.)\s+/).map((s) => s.trim()).filter(Boolean);

/** Whole sentences only: a line is never cut in the middle. */
export function wholeSentences(text: string, maxWords: number): string {
  const all = sentences(text.replace(/\s+/g, ' ').trim());
  let out = '';
  for (const s of all) {
    if (words(`${out} ${s}`) > maxWords) break;
    out = `${out} ${s}`.trim();
  }
  return out || all.reduce((a, b) => (words(b) < words(a) ? b : a), all[0] || '');
}

/** One short narrator line from a chapter (kept whole). */
export function narratorLine(text: string, maxWords = 18): string {
  const all = sentences(text.replace(/\s+/g, ' ').trim());
  // Quoted speech belongs to a character; "It", "Then" and similar need the sentence before.
  const stands = all.filter((s) => !/["\u201c\u201d]/.test(s) && !/^(it|they|she|he|then|but|and|this|that|at first|inside|even|if|maybe)\b/i.test(s) && words(s) >= 5);
  const short = stands.filter((s) => words(s) <= maxWords);
  return short.find((s) => !/\b(it|them)\b/i.test(s)) || short[0] || wholeSentences(all[0] || text, 26);
}

const pagesFor = (book: ThemeBook): number[] => {
  const n = book.story.pages.length;
  return n <= 8 ? book.story.pages.map((_, i) => i + 1) : [...new Set(HERO_CHAPTERS.map((c) => Math.min(c, n)))];
};
const slotOf = (n: number) => `p${String(n).padStart(2, '0')}-wide`;

/** Pictures this movie needs: the cover and one opening picture per scene. */
export const storyMovieSlots = (book: ThemeBook): string[] => ['cover', ...pagesFor(book).map(slotOf)];

function linesOf(book: ThemeBook, pg: ThemeStoryPage): SpokenLine[] {
  const fill = (t: string) => t.replace(/\{name\}/g, book.childName);
  if (pg.lines) return pg.lines.map((l) => ({ speaker: fill(l.speaker), line: fill(l.line) }));
  const d = wholeSentences(pg.dialogue.replace(/["\u201c\u201d]/g, ''), 16);
  return d ? [{ speaker: book.childName, line: d }] : [];
}

const anAge = (n: number) => `${n === 8 || n === 11 ? 'an' : 'a'} ${n}`;

function voiceOf(book: ThemeBook, speaker: string): string {
  if (speaker === book.childName) return `the natural, bright voice of ${anAge(book.age)}-year-old ${book.gender}`;
  if (speaker === 'Kaalvex') return 'a deep, echoing, theatrical voice';
  if (speaker === 'Zara') return 'a clear, clever teenage girl\'s voice';
  if (speaker === 'Kabir') return 'a strong, friendly young man\'s voice';
  if (/^Mr\. /.test(speaker)) return 'a calm, friendly older man\'s voice';
  if (/^King /.test(speaker)) return 'a deep, warm, kind voice';
  if (/^Professor /.test(speaker)) return 'a wise, gentle, older voice';
  return 'a small, cheerful, friendly voice';
}

/** Scene length and when each line is spoken, from the real narrator length. */
export function layoutScene(narrationSec: number, lines: SpokenLine[]): { durationSec: number; windows: LineWindow[]; talkFrom: number } {
  const talkFrom = narrationSec ? LEAD + narrationSec + 0.6 : 1;
  let t = talkFrom;
  const windows = lines.map((l) => {
    const w = { ...l, start: t, end: t + speakSec(l.line) + 0.3 };
    t = w.end + 0.5;
    return w;
  });
  const need = t + 0.8;
  return { durationSec: Math.min(MAX_SCENE, Math.max(MIN_SCENE, Math.ceil(need))), windows, talkFrom };
}

const r1 = (n: number) => Math.round(n * 2) / 2;

/** One scene as a short directed sequence, the way the sample is cut. */
export function scenePrompt(book: ThemeBook, pg: ThemeStoryPage, layout: ReturnType<typeof layoutScene>, withSound: boolean): string {
  const fill = (t: string) => t.replace(/\{name\}/g, book.childName);
  const { durationSec: D, windows, talkFrom } = layout;
  const spec = heroFilmSpecFor(book.story.themeId);
  const [open, second] = pg.action?.map(fill) || [
    `${pg.wide.scene}. Bring this moment to life: ${book.childName} moves naturally through it, ${pg.wide.acting}`,
    `closer view of ${book.childName}'s face and hands as the moment builds, ${pg.close.acting}; then a wider view of the result`,
  ];
  const speech = windows.map((w) => `At about ${r1(w.start)}s ${w.speaker} says, in ${voiceOf(book, w.speaker)}, with matching lip movement: "${w.line}"`).join(' ');
  const cut = r1(Math.min(D - 3, talkFrom));
  return [
    `${D}-second vertical animated storybook scene in two connected shots.`,
    `Shot 1 (0-${cut}s) opens directly on the first frame: ${open}. Nobody speaks in this shot; mouths stay closed.`,
    `Shot 2 (${cut}-${D}s), a smooth cut to a closer camera in the same place: ${second}.`,
    speech,
    windows.length ? 'Only the named speaker talks, one at a time, each line once, word for word.' : 'No speech.',
    `Camera: slow push-in, then a gentle follow. ${book.childName} stays large in the frame.`,
    `Everyone and everything lives: blinking eyes, breathing, hair, leaves, water and light all move softly.`,
    withSound
      ? `Sound: ${spec?.sfx || (book.story.villain ? 'wind, soft energy hums, distant crowd' : 'birds, breeze, soft magical chimes')}; quiet warm orchestral score under the voices.`
      : 'Sound: only the voices and soft natural sounds.',
    `Look: richly detailed storybook animation in exactly the art style of the first frame, warm glowing light, vivid colours, expressive faces, never live action.`,
    `${book.childName} keeps the same face, hair, age and ${pg.wide.outfit === 'suit' ? `${book.colours} hero suit` : 'clothes'} in both shots; all other characters keep their design too.`,
    'Kid-safe and gentle. No text, captions or logos in the picture.',
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/(?<!\.)\.\.(?!\.)/g, '.');
}

/** Second try for a scene the video service refused: same picture and lines, no action. */
export function calmScenePrompt(book: ThemeBook, layout: ReturnType<typeof layoutScene>): string {
  const { durationSec: D, windows } = layout;
  return [
    `${D}-second vertical animated storybook scene, one gentle continuous shot that opens directly on the first frame.`,
    `The picture comes softly to life: ${book.childName} blinks, breathes and smiles, hair and clothes move in a light breeze, the light glows warmly.`,
    ...windows.map((w) => `At about ${r1(w.start)}s ${w.speaker} says, in ${voiceOf(book, w.speaker)}, with matching lip movement: "${w.line}"`),
    windows.length ? 'Only the named speaker talks, one at a time, each line once, word for word.' : 'No speech.',
    'Camera: very slow push-in. Sound: soft magical chimes and a quiet warm score.',
    'Look: exactly the art style of the first frame, never live action. Cheerful, calm and kid-safe. No text or logos in the picture.',
  ].join(' ');
}

/** Plan the whole movie. Scene lengths are final only after `fit` (narrator recorded). */
export function planStoryMovie(book: ThemeBook, opts: { withSound?: boolean } = {}): ThemeFilmPlan {
  const withSound = opts.withSound !== false;
  const spec = heroFilmSpecFor(book.story.themeId);
  const spoken = book.title.replace(/:\s*/, ', ');
  const shots: ThemeFilmShot[] = [{
    id: 'title', frameSlot: 'cover', chapter: null, heading: book.title, role: 'title', durationSec: TITLE_SEC, keyMoment: false,
    narration: `${spoken}.`,
    motionPrompt: [
      `${TITLE_SEC}-second vertical opening shot of an animated storybook film. Opens directly on the first frame: ${book.childName} breathes, blinks and gives a warm smile; everyone nearby moves gently; leaves, water, hair and light move softly.`,
      'Camera: very slow push-in. Keep the top third calm and uncluttered. No speech, mouths stay closed.',
      withSound ? 'Sound: a gentle magical opening theme.' : 'Sound: soft natural sounds.',
      'Look: exactly the art style of the first frame, warm glowing light, never live action. No text or logos in the picture.',
    ].join(' '),
  }];
  for (const n of pagesFor(book)) {
    const page = book.story.pages[n - 1];
    const pg: ThemeStoryPage = { ...page, ...page.movie };
    const narration = pg.lines ? pg.narration : narratorLine(pg.narration);
    const lines = linesOf(book, pg);
    const first = layoutScene(speakSec(narration), lines);
    shots.push({
      id: `ch${String(n).padStart(2, '0')}`, frameSlot: slotOf(n), chapter: n, heading: pg.heading, role: 'everyday', keyMoment: false,
      characterSlot: pg.wide.outfit === 'suit' || (pg.wide.outfit === 'everyday' && book.story.cover.outfit === 'everyday') ? 'cover' : undefined,
      narration, lines: first.windows, durationSec: first.durationSec,
      motionPrompt: scenePrompt(book, pg, first, withSound),
      calmPrompt: calmScenePrompt(book, first),
      fit: (sec) => {
        const l = layoutScene(sec, lines);
        return { durationSec: l.durationSec, lines: l.windows, motionPrompt: scenePrompt(book, pg, l, withSound), calmPrompt: calmScenePrompt(book, l) };
      },
    });
  }
  return {
    title: book.title, subtitle: book.story.subtitle, music: spec?.music || 'warm magical orchestral score', ambience: spec?.sfx || '', withSound,
    ratio: MOVIE_RATIO,
    characterLock: `${book.childName}: ${book.age}-year-old ${book.gender}, face, hair and outfit exactly as in the first frame, face uncovered.`,
    shots, totalSec: shots.reduce((t, x) => t + x.durationSec, 0) + END_CARD_SEC,
  };
}

// ---- edit: timings, captions, title and end card ---------------------

export type TitleLine = { text: string; tone: 'gold' | 'white' | 'mint'; size: number };

/** Title in three tones like the sample: gold name, white link words, mint ending. */
export function titleLines(title: string): TitleLine[] {
  const colon = title.split(/:\s*/);
  if (colon.length > 1) return [{ text: colon[0], tone: 'gold', size: 1 }, { text: colon.slice(1).join(': '), tone: 'mint', size: 0.62 }];
  const m = /^(.*?) (and the .+? of|and the|and) (.+)$/i.exec(title);
  return m ? [{ text: m[1], tone: 'gold', size: 1 }, { text: m[2], tone: 'white', size: 0.46 }, { text: m[3], tone: 'mint', size: 0.66 }] : [{ text: title, tone: 'gold', size: 0.8 }];
}

export const movieTimings = (plan: ThemeFilmPlan, clipSecs: number[], voiceSecs: (number | null)[]): SceneTiming[] => {
  let t = 0;
  return plan.shots.map((_s, i) => {
    const start = t;
    t = start + clipSecs[i];
    const v = voiceSecs[i];
    return { sceneIndex: i, filmStart: start, filmEnd: t, playbackRate: 1, voiceStart: v ? start + LEAD : null, voiceEnd: v ? start + LEAD + v : null, fits: true };
  });
};

function wrap(text: string, max = 30): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && `${line} ${w}`.length > max) { out.push(line); line = w; } else line = `${line} ${w}`.trim();
  }
  return line ? [...out, line] : out;
}

/** Captions: the narrator plain, a character as  Name: "line". */
export function movieCaptions(plan: ThemeFilmPlan, timings: SceneTiming[], heard: Record<string, { start: number; end: number }> = {}): CaptionCue[] {
  const cues: CaptionCue[] = [];
  plan.shots.forEach((s, i) => {
    const t = timings[i];
    const add = (id: string, start: number, end: number, text: string) =>
      cues.push({ id, start: t.filmStart + start, end: Math.min(t.filmEnd, t.filmStart + end), lines: wrap(text), sceneIndex: i, source: heard[id] ? 'asr-aligned' : 'estimated' });
    const narr = s.narration ? (t.voiceEnd !== null ? t.voiceEnd - t.filmStart : LEAD + speakSec(s.narration)) : 0;
    if (s.narration && s.role !== 'title') add(`${s.id}-n`, LEAD * 0.5, narr + 0.3, s.narration);
    (s.lines || []).forEach((l, k) => {
      const id = `${s.id}-${k}`;
      const h = heard[id];
      add(id, h ? h.start : l.start, h ? h.end + 0.35 : l.end + 0.4, `${l.speaker}: "${l.line}"`);
    });
  });
  // One caption at a time.
  cues.sort((a, b) => a.start - b.start);
  for (let i = 1; i < cues.length; i++) if (cues[i - 1].end > cues[i].start) cues[i - 1].end = cues[i].start;
  return cues.filter((c) => c.end - c.start > 0.3);
}

/** Mono 16 kHz WAV of a clip's sound, small enough to send for a listening check. */
export async function clipAudioWav(clip: Blob): Promise<{ wav: Blob; seconds: number } | null> {
  try {
    const ctx = new OfflineAudioContext(1, 1, 16000);
    const buf = await ctx.decodeAudioData(await clip.arrayBuffer());
    const n = buf.length;
    const out = new DataView(new ArrayBuffer(44 + n * 2));
    const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, 16000, true); out.setUint32(28, 32000, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 2, true);
    const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
    for (let i = 0; i < n; i++) {
      const v = chans.reduce((t, c) => t + c[i], 0) / chans.length;
      out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true);
    }
    return { wav: new Blob([out.buffer], { type: 'audio/wav' }), seconds: buf.duration };
  } catch { return null; }
}

/** Joins clips, narrator, captions, title and end card into the finished movie. */
export async function joinStoryMovie(clipUrls: string[], narrationUrls: (string | null)[], plan: ThemeFilmPlan, onProgress: (pct: number) => void, isCancelled: () => boolean): Promise<{ blob: Blob; extension: string } | { error: string }> {
  const { renderFilm } = await import('./film/filmRenderer');
  const { decodeAudio, transcribe } = await import('./film/speechService');
  const { alignScriptToAsr } = await import('./film/captions');
  const blobs = await Promise.all(narrationUrls.map(async (u) => (u ? (await fetch(u)).blob() : null)));
  const voiceSecs = await Promise.all(blobs.map(async (b) => (b ? (await decodeAudio(b))?.duration ?? null : null)));
  const heard: Record<string, { start: number; end: number }> = {};
  const clipSecs = plan.shots.map((s) => s.durationSec);
  for (let i = 0; i < plan.shots.length; i++) {
    if (isCancelled()) return { error: 'cancelled' };
    const lines = plan.shots[i].lines || [];
    if (!lines.length) continue;
    // Listen to the clip so each caption appears when the character really speaks.
    const audio = await clipAudioWav(await (await fetch(clipUrls[i])).blob());
    const asr = audio ? await transcribe(audio.wav, 'en') : null;
    if (asr?.words.length) {
      const al = alignScriptToAsr(lines.map((l) => l.line).join(' '), asr.words);
      if (al.confidence >= 0.6) {
        let k = 0;
        lines.forEach((l, j) => {
          const w = al.words.slice(k, k + words(l.line));
          k += words(l.line);
          if (w.length) heard[`${plan.shots[i].id}-${j}`] = { start: w[0].start, end: w[w.length - 1].end };
        });
      }
    }
    onProgress(Math.round((8 * (i + 1)) / plan.shots.length));
  }
  const timings = movieTimings(plan, clipSecs, voiceSecs);
  const render = (stopIfCovered: boolean) => renderFilm({
    stopIfCovered,
    width: 720, height: 1280, timings, // Muse's own upright size
    clips: clipUrls.map((url, i) => ({ sceneIndex: i, url })),
    voices: blobs.flatMap((blob, i) => (blob ? [{ sceneIndex: i, blob }] : [])),
    cues: movieCaptions(plan, timings, heard),
    captionStyle: { enabled: true, showSpeaker: false },
    storyText: [],
    clipAudio: true,
    clipGain: { bed: 0.95, duck: 0.22 },
    cards: { title: titleLines(plan.title), titleUntil: timings[0].filmEnd - 0.4, endSec: END_CARD_SEC },
    onProgress: (p) => onProgress(8 + Math.round(p * 0.92)),
    isCancelled,
  });
  // The film is recorded in real time, so the window must stay in view. If it
  // was covered, wait until it is back and record again (nothing is paid twice).
  const inView = async () => { while (document.hidden && !isCancelled()) await new Promise((r) => setTimeout(r, 1000)); };
  await inView();
  let out = await render(true);
  for (let slow = 0; 'error' in out && out.error === 'covered' && !isCancelled();) {
    const wasHidden = document.hidden;
    await inView();
    if (!wasHidden) slow++; // in view but slow: a slow computer gets its film in the end
    out = await render(slow < 4);
  }
  return 'error' in out ? { error: out.error } : { blob: out.blob, extension: out.extension };
}
