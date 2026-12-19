// Superhero animated movie (19 Dec 2026, prepared; switched off until the
// video API key is ready: src/data/heroFilmSpecs/config.ts).
//
// The movie is made FROM the finished storybook, so the story, the child's
// face and the suit are already approved:
//   title clip (cover) -> 12 chapter clips (each chapter's wide picture is
//   the clip's first frame) -> ending clip (back cover)
// Each clip gets a short movement prompt (the theme's film spec for the
// three big moments, a gentle camera move elsewhere) and a narrator line
// cut from the chapter text. Clips + narration are joined into one movie.
import { heroFilmSpecFor, HERO_FILM_CONFIG } from '../data/heroFilmSpecs';
import { heroPromptSpecFor } from '../data/heroPromptSpecs';
import { adaptSpecText, keyPagesFor } from './heroPromptSpec';
import type { ThemeBook } from './heroThemeBook';
import { fitLine } from './film/filmPipeline';
import { MIN_RATE } from './film/timeline';
import type { VideoClipRequest, VideoServiceError } from './videoService';

/** The video service accepts at most 1200 characters (it adds its own locks). */
export const FILM_PROMPT_CAP = 950;

export interface ThemeFilmShot {
  id: string;
  /** Book picture used as the clip's first frame. */
  frameSlot: string;
  /** 1-based chapter, or null for the title and ending clips. */
  chapter: number | null;
  heading: string;
  durationSec: number;
  motionPrompt: string;
  narration: string;
  keyMoment: boolean;
}

export interface ThemeFilmPlan {
  title: string;
  subtitle: string;
  music: string;
  ambience: string;
  /** Character lock sent with every clip (same child, same suit). */
  characterLock: string;
  shots: ThemeFilmShot[];
  totalSec: number;
}

const CAMERA_MOVES = [
  'slow cinematic push-in',
  'gentle sideways tracking move',
  'slow orbit around the hero',
  'rising crane move',
  'smooth handheld follow',
  'slow pull-back revealing the scene',
];

const firstSentences = (text: string, max = 160) => {
  const s = text.replace(/\s+/g, ' ').trim();
  const cut = s.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '));
  return (end > 40 ? cut.slice(0, end) : cut).replace(/[.;,]$/, '');
};

function clipPrompt(book: ThemeBook, motion: string, style: string): string {
  const p = [
    `Animate this exact picture as a shot from a live-action family superhero film: ${motion}.`,
    `Keep ${book.childName} exactly as in the picture: the same ${book.age}-year-old ${book.gender}, same face and hair, the ${book.colours} hero suit unchanged, face uncovered.`,
    style ? `Look: ${style}.` : '',
    'Smooth natural motion, realistic physics, steady faces, no morphing. Kid-safe: nobody is hurt. No text or logos.',
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return p.length <= FILM_PROMPT_CAP ? p : p.slice(0, FILM_PROMPT_CAP - 1).replace(/\s+\S*$/, '') + '.';
}

/** Plan the movie for a finished (or planned) Superhero Storybook. */
export function planThemeFilm(book: ThemeBook, opts: { clipSec?: number; cardSec?: number } = {}): ThemeFilmPlan {
  const clipSec = opts.clipSec ?? HERO_FILM_CONFIG.clipSec;
  const cardSec = opts.cardSec ?? HERO_FILM_CONFIG.cardSec;
  const s = book.story;
  const film = heroFilmSpecFor(s.themeId);
  const spec = heroPromptSpecFor(s.themeId);
  const style = spec ? spec.style.split(',').slice(0, 3).join(',') : 'photorealistic cinematic film still, natural film grain';
  const hero = `${book.childName} in the ${book.colours} hero suit`;
  const [k1, k2, k3] = keyPagesFor(s.pages.length, s.keyPages);
  const heroTitle = s.heroTitle.replace(/^the /, 'The ');
  const lineSec = (sec: number) => sec / MIN_RATE;

  const shots: ThemeFilmShot[] = [{
    id: 'title', frameSlot: 'cover', chapter: null, heading: book.title, durationSec: cardSec, keyMoment: false,
    motionPrompt: clipPrompt(book, `slow heroic push-in on ${hero}, cape and hair moving in the wind, light flaring softly behind`, style),
    narration: fitLine(`This is the story of ${book.childName}, ${heroTitle}.`, lineSec(cardSec)),
  }];

  s.pages.forEach((pg, i) => {
    const n = i + 1;
    const idx = n === k1 ? 0 : n === k2 ? 1 : n === k3 ? 2 : -1;
    const keyMotion = idx >= 0 && film ? adaptSpecText(film.keyMotions[idx as 0 | 1 | 2], book.colours || 'red and gold', hero) : '';
    const who = pg.wide.outfit === 'everyday' ? book.childName : hero;
    const motion = keyMotion || `${CAMERA_MOVES[i % CAMERA_MOVES.length]} on ${who} (${firstSentences(pg.wide.acting, 140)}) in this scene: ${firstSentences(pg.wide.scene, 220)}`;
    shots.push({
      id: `ch${String(n).padStart(2, '0')}`,
      frameSlot: `p${String(n).padStart(2, '0')}-wide`,
      chapter: n,
      heading: pg.heading,
      durationSec: clipSec,
      keyMoment: idx >= 0,
      motionPrompt: clipPrompt(book, motion, style),
      narration: fitLine(pg.narration, lineSec(clipSec)),
    });
  });

  shots.push({
    id: 'ending', frameSlot: 'back', chapter: null, heading: 'The End', durationSec: cardSec, keyMoment: false,
    motionPrompt: clipPrompt(book, `slow peaceful pull-back from ${hero}, warm light, everyone safe`, style),
    narration: fitLine(s.back.blurb, lineSec(cardSec)),
  });

  return {
    title: book.title,
    subtitle: s.subtitle,
    music: film?.music || 'warm heroic orchestral score',
    ambience: film?.ambience || '',
    characterLock: `${book.childName}: ${book.age}-year-old ${book.gender}, face exactly as in the first frame; ${book.colours} hero suit with a plain round chest light, short cape, face uncovered.`,
    shots,
    totalSec: shots.reduce((t, x) => t + x.durationSec, 0),
  };
}

// ---- making the movie ------------------------------------------------

export interface ThemeFilmDeps {
  capabilities(): Promise<{ durations: number[]; hasAudio: boolean }>;
  submitClip(req: VideoClipRequest): Promise<{ jobId: string } | { error: VideoServiceError }>;
  waitClip(jobId: string, onProgress: (pct: number) => void, isCancelled: () => boolean): Promise<{ videoUrl: string } | { error: VideoServiceError | 'failed' }>;
  /** Narrator audio for one line (null = no voice for this clip). */
  voice(text: string): Promise<Blob | null>;
  fetchBlob(url: string): Promise<Blob>;
  join(clipUrls: string[], narrationUrls: (string | null)[], plan: ThemeFilmPlan, onProgress: (pct: number) => void, isCancelled: () => boolean): Promise<{ blob: Blob; extension: string } | { error: string }>;
}

/** Finished clips and voice lines, kept so a retry never pays twice. */
export interface ThemeFilmCache {
  clips: Record<string, Blob>;
  voices: Record<string, Blob>;
}

export type FilmShotState = 'wait' | 'voice' | 'clip' | 'ok' | 'fail';

export async function defaultThemeFilmDeps(): Promise<ThemeFilmDeps> {
  const vs = await import('./videoService');
  const { fetchVoiceLine } = await import('./film/speechService');
  const { joinVideoClips } = await import('./videoJoin');
  return {
    capabilities: async () => { const c = await vs.getVideoCapabilities(); return { durations: c.durations, hasAudio: c.hasAudio }; },
    submitClip: vs.submitVideoClip,
    waitClip: vs.waitForVideoClip,
    voice: async (text) => { const r = await fetchVoiceLine({ text, voice: HERO_FILM_CONFIG.voice, language: 'en' }); return 'error' in r ? null : r.blob; },
    fetchBlob: async (url) => (await fetch(url)).blob(),
    join: (clipUrls, narrationUrls, plan, onProgress, isCancelled) => joinVideoClips(clipUrls, {
      ratio: HERO_FILM_CONFIG.aspectRatio, quality: HERO_FILM_CONFIG.quality, preferredFormat: 'mp4',
      narrationUrls, maxClipSec: Math.max(...plan.shots.map((s) => s.durationSec)),
      endTitle: { title: plan.title, subtitle: plan.subtitle, tagline: 'Made with love at ekiddy.com' },
      onProgress, isCancelled,
    }),
  };
}

const pickDuration = (want: number, offered: number[]) =>
  offered.length ? offered.reduce((best, d) => (Math.abs(d - want) < Math.abs(best - want) ? d : best), offered[0]) : want;

/**
 * Make the movie. images = the book's pictures by slot (data URLs).
 * Returns the joined movie, or an error with whatever finished (cached).
 */
export async function generateThemeFilm(args: {
  plan: ThemeFilmPlan;
  images: Record<string, string>;
  cache: ThemeFilmCache;
  deps?: ThemeFilmDeps;
  onShot?: (id: string, state: FilmShotState) => void;
  onProgress?: (pct: number) => void;
  isCancelled?: () => boolean;
}): Promise<{ blob: Blob; extension: string } | { error: string; failed: string[] }> {
  const deps = args.deps || await defaultThemeFilmDeps();
  const cancelled = args.isCancelled || (() => false);
  const caps = await deps.capabilities();
  const { plan, cache } = args;
  const failed: string[] = [];
  let done = 0;
  const tick = () => args.onProgress?.(Math.round((90 * ++done) / (plan.shots.length * 2)));

  // 1. narrator lines (one at a time: the speech service rate-limits)
  for (const shot of plan.shots) {
    if (cancelled()) return { error: 'cancelled', failed };
    if (!cache.voices[shot.id] && shot.narration) {
      args.onShot?.(shot.id, 'voice');
      const b = await deps.voice(shot.narration);
      if (b) cache.voices[shot.id] = b;
    }
    tick();
  }

  // 2. clips, a few at a time
  const queue = [...plan.shots];
  const worker = async () => {
    for (let shot = queue.shift(); shot; shot = queue.shift()) {
      if (cancelled()) return;
      if (cache.clips[shot.id]) { args.onShot?.(shot.id, 'ok'); tick(); continue; }
      const frame = args.images[shot.frameSlot];
      if (!frame) { failed.push(shot.id); args.onShot?.(shot.id, 'fail'); tick(); continue; }
      args.onShot?.(shot.id, 'clip');
      let ok = false;
      for (let attempt = 0; attempt < 2 && !ok; attempt++) {
        const sub = await deps.submitClip({
          prompt: attempt === 0 ? shot.motionPrompt : `${shot.motionPrompt} Gentle, calm, family-friendly motion.`.slice(0, 1150),
          duration: pickDuration(shot.durationSec, caps.durations),
          aspectRatio: HERO_FILM_CONFIG.aspectRatio,
          withAudio: caps.hasAudio,
          firstFrameImage: frame,
          identityLock: true,
          seed: 42,
          characterLock: plan.characterLock,
        });
        if ('error' in sub) { if (['not-configured', 'paid-plan', 'limit'].includes(sub.error)) { failed.push(shot.id); args.onShot?.(shot.id, 'fail'); tick(); return; } continue; }
        const res = await deps.waitClip(sub.jobId, () => undefined, cancelled);
        if ('videoUrl' in res) { cache.clips[shot.id] = await deps.fetchBlob(res.videoUrl); ok = true; }
      }
      if (!ok) failed.push(shot.id);
      args.onShot?.(shot.id, ok ? 'ok' : 'fail');
      tick();
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, HERO_FILM_CONFIG.concurrency) }, worker));
  if (cancelled()) return { error: 'cancelled', failed };
  if (failed.length) return { error: `${failed.length} clip(s) could not be made. Finished clips are kept; try again to fill the gaps.`, failed };

  // 3. join clips + narration into one movie
  const urls = plan.shots.map((s) => URL.createObjectURL(cache.clips[s.id]));
  const voices = plan.shots.map((s) => (cache.voices[s.id] ? URL.createObjectURL(cache.voices[s.id]) : null));
  try {
    const out = await deps.join(urls, voices, plan, (p) => args.onProgress?.(90 + Math.round(p / 10)), cancelled);
    if ('error' in out) return { error: out.error, failed };
    args.onProgress?.(100);
    return out;
  } finally {
    [...urls, ...voices].forEach((u) => u && URL.revokeObjectURL(u));
  }
}
