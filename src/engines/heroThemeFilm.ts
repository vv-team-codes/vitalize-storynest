// Superhero animated movie (19 Dec 2026; on Meta muse-video-2.0 since
// 25 Dec 2026, through the site's video service in videoService.ts).
//
// The movie is made FROM the finished storybook, so the story, the child's
// face and the suit are already approved:
//   title clip (cover) -> 12 chapter clips (each chapter's wide picture is
//   the clip's first frame) -> ending clip (back cover)
// Each clip gets a short movement prompt (the theme's film spec for the
// three big moments, a gentle camera move elsewhere) and a narrator line
// cut from the chapter text. Clips + narration are joined into one movie.
import { FILM_PROMPTS, heroFilmSpecFor, HERO_FILM_CONFIG, type FilmCamera, type FilmEntityBeat, type FilmSceneSpec, type FilmShotBlock, type ShotRole } from '../data/heroFilmSpecs';
import { heroPromptSpecFor } from '../data/heroPromptSpecs';
import { adaptSpecText, keyPagesFor } from './heroPromptSpec';
import type { ThemeBook } from './heroThemeBook';
import { fitLine } from './film/filmPipeline';
import { MIN_RATE } from './film/timeline';
import { getVideoCapabilities, submitVideoClip, waitForVideoClip, type VideoClipRequest, type VideoServiceError } from './videoService';

/** The video service accepts 3600 characters and adds its own locks (about 900). */
export const FILM_PROMPT_CAP = 2600;

export interface ThemeFilmShot {
  id: string;
  /** Book picture used as the clip's first frame. */
  frameSlot: string;
  /** Second picture sent only as a face and suit reference (suit scenes). */
  characterSlot?: string;
  /** 1-based chapter, or null for the title and ending clips. */
  chapter: number | null;
  heading: string;
  role: ShotRole;
  durationSec: number;
  motionPrompt: string;
  /** Quieter wording for a scene the video service refused. */
  calmPrompt?: string;
  narration: string;
  keyMoment: boolean;
  /** Lines the characters speak inside the clip, with their planned times. */
  lines?: { speaker: string; line: string; start: number; end: number }[];
  /** Final length, lines and prompt once the narrator's real length is known. */
  fit?: (narrationSec: number) => Pick<ThemeFilmShot, 'durationSec' | 'lines' | 'motionPrompt' | 'calmPrompt'>;
}

export interface ThemeFilmPlan {
  title: string;
  subtitle: string;
  music: string;
  ambience: string;
  /** Character lock sent with every clip (same child, same suit). */
  characterLock: string;
  /** Background sound on; false mutes the clips under the narrator. */
  withSound: boolean;
  /** Default 16:9. */
  ratio?: '16:9' | '9:16';
  shots: ThemeFilmShot[];
  totalSec: number;
}

const angleText = (d: number) => (d === 0 ? 'eye level' : d > 0 ? `${d}° low angle looking up` : `${-d}° high angle looking down`);
const cameraText = (c: FilmCamera) =>
  `${c.size}, ${c.lens}, ${angleText(c.angle_deg)}, about ${c.distance_m} m from ${c.target}${c.orbit_deg ? `, orbiting ${c.orbit_deg}°` : ''}, ${c.movement}`;
const entityText = (e: FilmEntityBeat | undefined) =>
  e ? [e.Action, e.Body && `body: ${e.Body}`, e.Micro && `face: ${e.Micro}`, e.VFX && `effects: ${e.VFX}`].filter(Boolean).join('; ') : '';

/**
 * One clip prompt from the JSON specs (Corefall layout), always in the same
 * order: camera, setup, timed beats, light, atmosphere, sound, then the locks.
 * The first frame already shows who and where, so the beats say what moves.
 */
function clipPrompt(
  book: ThemeBook,
  block: FilmShotBlock,
  extras: { ambient: string; style: string; grade: string; withSound: boolean; music: string; sfx: string },
  map: (t: string) => string,
  mood: string | null,
): string {
  const g = FILM_PROMPTS;
  const beats = block.Beats.map((bt, i) => {
    const hero = { ...bt.HERO, Micro: i === 0 && mood ? mood : bt.HERO.Micro };
    const around = bt.THREAT ? ` Around: ${map(entityText(bt.THREAT))}.` : '';
    const end = bt.End && !hero.Action.endsWith(bt.End) ? ` Ends on: ${map(bt.End)}.` : '';
    return `Beat ${i + 1} (${bt.t}): ${map(entityText(hero))}.${around}${end}`;
  });
  const sound = [block.Sound.sfx && block.Sound.sfx !== 'theme sfx' ? block.Sound.sfx : extras.sfx, block.Sound.music || extras.music].filter(Boolean).join('; music: ');
  const lines = [
    `Camera: ${cameraText(block.Camera)}.`,
    `Setup: start exactly on the first frame; same place, light and people.`,
    ...beats,
    `Light: ${block.Light}.`,
    g.identity_lock.replace('{name}', book.childName).replace('{age}', String(book.age)).replace('{gender}', book.gender).replace('{colours}', book.colours),
    `${g.quality} ${g.safety}`,
    extras.ambient ? `Atmosphere: ${extras.ambient}.` : '',
    extras.withSound && sound ? `Sound: ${sound}; no speech, no singing.` : '',
    `Look: ${book.look === 'cartoon' ? g.Ref.cartoon_style : g.Ref.style}${extras.grade ? `, ${extras.grade}` : ''}${extras.style && book.look !== 'cartoon' ? `, ${extras.style}` : ''}.`,
  ];
  const p = lines.filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/; ;/g, ';').replace(/\.\./g, '.');
  return p.length <= FILM_PROMPT_CAP ? p : p.slice(0, FILM_PROMPT_CAP - 1).replace(/\s+\S*$/, '') + '.';
}

const firstSentences = (text: string, max = 160) => {
  const s = (text || '').replace(/\s+/g, ' ').trim();
  const cut = s.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '));
  return (end > 30 ? cut.slice(0, end) : cut).replace(/[.;,]$/, '');
};

const fill = (t: string, who: string, hero: string) => t.replace(/\{who\}/g, who).replace(/\{hero\}/g, hero);
const sceneById = (id: string) => FILM_PROMPTS.scenes.find((x) => x.id === id) as FilmSceneSpec;

/** Plan the movie for a finished (or planned) Superhero Storybook. */
export function planThemeFilm(book: ThemeBook, opts: { clipSec?: number; cardSec?: number; withSound?: boolean } = {}): ThemeFilmPlan {
  const s = book.story;
  const film = heroFilmSpecFor(s.themeId);
  const spec = heroPromptSpecFor(s.themeId);
  const style = spec ? spec.style.split(',').slice(1, 3).join(',').replace(/\b(8K|IMAX|film still|still|photography|blockbuster|live-action)\b/gi, '').replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/^[\s,]+|[\s,]+$/g, '') : '';
  const withSound = opts.withSound ?? HERO_FILM_CONFIG.withSound;
  const extras = { ambient: film?.ambient_motion || '', style, grade: film?.Ref.color_grade || '', withSound, music: film?.music || '', sfx: film?.sfx || '' };
  const hero = `${book.childName} in the ${book.colours} hero suit`;
  const [k1, k2, k3] = keyPagesFor(s.pages.length, s.keyPages);
  const heroTitle = s.heroTitle.replace(/^the /, 'The ');
  const lineSec = (sec: number) => sec / MIN_RATE;

  const make = (sc: FilmSceneSpec, who: string, mood: string | null, keyIdx: number) => {
    const map = (t: string) => adaptSpecText(fill(t, who, hero), book.colours || 'red and gold', hero);
    const km = keyIdx >= 0 && film ? film.key_moments[keyIdx] : null;
    const block: FilmShotBlock = km
      ? { ...km, Sound: { sfx: km.Sound.sfx, music: sc.Sound.music } }
      : { Scene_Setup: sc.Scene_Setup || '', Beats: sc.Beats || [], Camera: sc.Camera!, Light: sc.Light || '', Sound: sc.Sound };
    return clipPrompt(book, block, extras, map, mood);
  };

  const title = sceneById('title');
  const shots: ThemeFilmShot[] = [{
    id: 'title', frameSlot: title.frame, chapter: null, heading: book.title, role: 'title', durationSec: opts.cardSec ?? title.durationSec, keyMoment: false,
    motionPrompt: make(title, hero, null, -1),
    narration: fitLine(`This is the story of ${book.childName}, ${heroTitle}.`, lineSec(opts.cardSec ?? title.durationSec)),
  }];

  s.pages.forEach((pg, i) => {
    const n = i + 1;
    const idx = n === k1 ? 0 : n === k2 ? 1 : n === k3 ? 2 : -1;
    const who = pg.wide.outfit === 'everyday' ? book.childName : hero;
    // Key pages take the key scene; a plain page whose usual scene is a key scene (a book
    // with other key pages) takes the struggle scene instead.
    let sc = idx >= 0 ? FILM_PROMPTS.scenes.find((x) => x.key === idx)! : sceneById(`ch${String(Math.min(n, 12)).padStart(2, '0')}`);
    if (idx < 0 && sc.key !== null) sc = sceneById('ch07');
    // The page's own acting note is the best guide to the face.
    const mood = firstSentences(pg.wide.acting, 90) || null;
    const sec = opts.clipSec ?? sc.durationSec;
    shots.push({
      id: `ch${String(n).padStart(2, '0')}`,
      frameSlot: `p${String(n).padStart(2, '0')}-wide`,
      characterSlot: pg.wide.outfit === 'suit' ? 'cover' : undefined,
      chapter: n,
      heading: pg.heading,
      role: sc.role as ShotRole,
      durationSec: sec,
      keyMoment: idx >= 0,
      motionPrompt: make(sc, who, mood, idx),
      narration: fitLine(pg.narration, lineSec(sec)),
    });
  });

  const ending = sceneById('ending');
  shots.push({
    id: 'ending', frameSlot: ending.frame, characterSlot: 'cover', chapter: null, heading: 'The End', role: 'ending', durationSec: opts.cardSec ?? ending.durationSec, keyMoment: false,
    motionPrompt: make(ending, hero, null, -1),
    narration: fitLine(s.back.blurb, lineSec(opts.cardSec ?? ending.durationSec)),
  });

  return {
    title: book.title,
    subtitle: s.subtitle,
    music: film?.music || 'warm heroic orchestral score',
    ambience: film?.sfx || '',
    withSound,
    characterLock: `${book.childName}: ${book.age}-year-old ${book.gender}, face exactly as in the first frame; ${book.colours} hero suit with a plain round chest light, short cape, face uncovered.`,
    shots,
    totalSec: shots.reduce((t, x) => t + x.durationSec, 0),
  };
}

// ---- making the movie ------------------------------------------------

export interface ThemeFilmDeps {
  capabilities(): Promise<{ durations: number[]; hasAudio: boolean; durationRange?: [number, number] }>;
  /** Length of a recorded line in seconds. */
  measure?(voice: Blob): Promise<number | null>;
  submitClip(req: VideoClipRequest): Promise<{ jobId: string } | { error: VideoServiceError }>;
  waitClip(jobId: string, onProgress: (pct: number) => void, isCancelled: () => boolean): Promise<{ videoUrl: string } | { error: VideoServiceError | 'failed' }>;
  /** Shrink a picture before sending (the service refuses very large ones). */
  prepareImage?(dataUrl: string): Promise<string>;
  /** Narrator audio for one line (null = no voice for this clip). */
  voice(text: string, voice?: string): Promise<Blob | null>;
  fetchBlob(url: string): Promise<Blob>;
  join(clipUrls: string[], narrationUrls: (string | null)[], plan: ThemeFilmPlan, onProgress: (pct: number) => void, isCancelled: () => boolean): Promise<{ blob: Blob; extension: string } | { error: string }>;
}

/** Finished clips and voice lines, kept so a retry never pays twice. */
export interface ThemeFilmCache {
  clips: Record<string, Blob>;
  voices: Record<string, Blob>;
  /** Service job of each ordered clip, so a clip is fetched again instead of bought again. */
  jobs?: Record<string, string>;
}

export type FilmShotState = 'wait' | 'voice' | 'clip' | 'ok' | 'fail';

export async function defaultThemeFilmDeps(): Promise<ThemeFilmDeps> {
  const { decodeAudio, fetchVoiceLine } = await import('./film/speechService');
  const { joinVideoClips } = await import('./videoJoin');
  const { downscaleDataUrl } = await import('./realImage');
  let clipAudio = false;
  return {
    capabilities: async () => { const c = await getVideoCapabilities(); clipAudio = c.hasAudio; return c; },
    submitClip: (req) => submitVideoClip(req),
    waitClip: (jobId, onProgress, isCancelled) => waitForVideoClip(jobId, onProgress, isCancelled),
    measure: async (blob) => (await decodeAudio(blob))?.duration ?? null,
    prepareImage: (img) => downscaleDataUrl(img, 1280),
    voice: async (text, voice) => {
      // The voice service wants 2 s between lines and answers "limit" when they come faster.
      for (let a = 0; ; a++) {
        const r = await fetchVoiceLine({ text, voice: voice || HERO_FILM_CONFIG.voice, language: 'en' });
        if (!('error' in r)) return r.blob;
        if (a >= 4 || r.error === 'not-configured') return null;
        await new Promise((res) => setTimeout(res, 2300));
      }
    },
    fetchBlob: async (url) => {
      for (let a = 0; ; a++) {
        try {
          const r = await fetch(url);
          if (!r.ok) throw new Error(`clip download ${r.status}`);
          return await r.blob();
        } catch (e) {
          if (a >= 2) throw e;
          await new Promise((res) => setTimeout(res, 3000));
        }
      }
    },
    join: (clipUrls, narrationUrls, plan, onProgress, isCancelled) => joinVideoClips(clipUrls, {
      ratio: HERO_FILM_CONFIG.aspectRatio, quality: HERO_FILM_CONFIG.quality, preferredFormat: 'mp4',
      narrationUrls, clipVolume: clipAudio && plan.withSound ? HERO_FILM_CONFIG.clipVolume : 0,
      maxClipSec: Math.max(...plan.shots.map((s) => s.durationSec)),
      endTitle: { title: plan.title, subtitle: plan.subtitle, tagline: 'Made with love at ekiddy.com' },
      onProgress, isCancelled,
    }),
  };
}

/** Is the movie maker ready (video key present and accepted)? */
export const movieMakerReady = async () => (await getVideoCapabilities()).ready === true;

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
  /** Narrator voice for /api/narrate (narrator, luna, max, pip). */
  voice?: string;
  onShot?: (id: string, state: FilmShotState) => void;
  /** Percent done for one scene's clip. */
  onShotProgress?: (id: string, pct: number) => void;
  onProgress?: (pct: number) => void;
  /** A clip was ordered, or its order was dropped: keep cache.jobs somewhere safe. */
  onJobs?: (jobs: Record<string, string>) => void;
  isCancelled?: () => boolean;
}): Promise<{ blob: Blob; extension: string } | { error: string; failed: string[] }> {
  const deps = args.deps || await defaultThemeFilmDeps();
  const cancelled = args.isCancelled || (() => false);
  const caps = await deps.capabilities();
  const { plan, cache } = args;
  const failed: string[] = [];
  const jobs = (cache.jobs = cache.jobs || {});
  const setJob = (id: string, job?: string) => { if (job) jobs[id] = job; else delete jobs[id]; args.onJobs?.({ ...jobs }); };
  const N = plan.shots.length;
  // Whole movie: narrator 0-8%, clips 8-90% (each clip moves as it renders), joining 90-100%.
  const clipPct: Record<string, number> = {};
  const setClip = (id: string, pct: number) => {
    clipPct[id] = Math.max(clipPct[id] || 0, pct);
    args.onShotProgress?.(id, clipPct[id]);
    args.onProgress?.(Math.round(8 + (82 * plan.shots.reduce((t, x) => t + (clipPct[x.id] || 0), 0)) / (100 * N)));
  };
  // Out of credits, daily limit or key trouble: stop, do not try the other scenes.
  let fatal = '';

  // 1. narrator lines (one at a time: the speech service rate-limits)
  for (const [i, shot] of plan.shots.entries()) {
    if (cancelled()) return { error: 'cancelled', failed };
    if (!cache.voices[shot.id] && shot.narration) {
      args.onShot?.(shot.id, 'voice');
      const b = await deps.voice(shot.narration, args.voice);
      if (b) cache.voices[shot.id] = b;
    }
    args.onProgress?.(Math.round((8 * (i + 1)) / N));
  }

  for (const shot of plan.shots) {
    const v = cache.voices[shot.id];
    const sec = shot.fit && v && deps.measure ? await deps.measure(v) : null;
    if (shot.fit && sec) Object.assign(shot, shot.fit(sec));
  }
  const lengthFor = (want: number) => (caps.durationRange ? Math.min(caps.durationRange[1], Math.max(caps.durationRange[0], Math.round(want))) : pickDuration(want, caps.durations));

  // 2. clips, a few at a time
  const queue = [...plan.shots];
  const worker = async () => {
    for (let shot = queue.shift(); shot; shot = queue.shift()) {
      if (cancelled() || fatal) return;
      if (cache.clips[shot.id]) { args.onShot?.(shot.id, 'ok'); setClip(shot.id, 100); continue; }
      const frame = args.images[shot.frameSlot];
      if (!frame) { failed.push(shot.id); args.onShot?.(shot.id, 'fail'); continue; }
      args.onShot?.(shot.id, 'clip');
      const prep = async (img?: string) => (img && deps.prepareImage ? deps.prepareImage(img).catch(() => img) : img);
      const [firstFrameImage, characterImage] = await Promise.all([prep(frame), prep(shot.characterSlot ? args.images[shot.characterSlot] : undefined)]);
      let ok = false;
      // Tries: as directed, then a calmer version, then calmer with only the first frame.
      let resume = !!jobs[shot.id];
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        const sub = resume ? { jobId: jobs[shot.id] } : await deps.submitClip({
          prompt: attempt === 0 ? shot.motionPrompt : shot.calmPrompt || `${shot.motionPrompt} Gentle, calm, family-friendly motion.`.slice(0, 2900),
          duration: lengthFor(shot.durationSec),
          aspectRatio: plan.ratio || HERO_FILM_CONFIG.aspectRatio,
          speech: !!shot.lines?.length,
          withAudio: caps.hasAudio && plan.withSound,
          firstFrameImage,
          characterImage: attempt < 2 ? characterImage : undefined,
          identityLock: true,
          seed: 42,
          characterLock: plan.characterLock,
        });
        if ('error' in sub) { if (['not-configured', 'paid-plan', 'limit'].includes(sub.error)) { fatal = sub.error; failed.push(shot.id); args.onShot?.(shot.id, 'fail'); return; } continue; }
        if (!resume) setJob(shot.id, sub.jobId);
        const res = await deps.waitClip(sub.jobId, (p) => setClip(shot.id, Math.min(98, p)), cancelled);
        if ('videoUrl' in res) {
          // A download problem must not order (and pay for) the same clip again.
          try { cache.clips[shot.id] = await deps.fetchBlob(res.videoUrl); ok = true; } catch { break; }
        } else if (cancelled()) return;
        else if (res.error !== 'failed') break; // still rendering or unreachable: keep the order for next time
        else {
          setJob(shot.id);
          if (resume) attempt--; // the old order is gone: start with the first wording
        }
        resume = false;
      }
      if (!ok) failed.push(shot.id);
      args.onShot?.(shot.id, ok ? 'ok' : 'fail');
      if (ok) setClip(shot.id, 100);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, HERO_FILM_CONFIG.concurrency) }, worker));
  if (cancelled()) return { error: 'cancelled', failed };
  if (fatal) return { error: fatal, failed };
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

// ---- standalone movie: photo + theme -> movie (no storybook needed) ----

/** Pictures the movie needs: the cover, each chapter's big scene and the back cover. */
export const movieSlotsFor = (book: ThemeBook): string[] =>
  ['cover', ...book.story.pages.map((_, i) => `p${String(i + 1).padStart(2, '0')}-wide`), 'back'];
