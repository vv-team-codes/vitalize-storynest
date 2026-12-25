// Superhero Movie (19 Dec 2026): the child's photo + a theme -> an animated
// movie with a narrator. Its own flow, no storybook needed:
//   story -> 8 vertical pictures (cover and 7 scenes) -> narrator lines +
//   8 clips with talking characters -> captions, title, end card, one file.
// The format follows the person's sample video (src/engines/storyMovie.ts).
// Until the server has a video key the page says "coming soon" and the
// button stays off, so nothing is spent.
import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Clapperboard, Download, FolderKanban, Loader2, XCircle } from 'lucide-react';
import { THEME_STORIES, type ThemeStory } from '../data/heroThemeStories';
import { HERO_THEMES as HERO_ONLY } from '../data/heroThemes';
import { KINGDOM_STORY, KINGDOM_THEME } from '../data/kingdomStory';
import { SOLAR_STORY, SOLAR_THEME } from '../data/solarStory';
import { heroFilmSpecFor } from '../data/heroFilmSpecs';
import { toJpeg } from '../engines/dreamJobPdf';
import { useEkiddy } from '../context/EkiddyContext';
import type { HeroThemeSave } from '../engines/heroThemeProject';
import { generateThemeBookImages, outlineThemeStory, prepareThemeBook, writeThemeStory } from '../engines/heroThemeBook';
import { imageServiceGenerator } from '../engines/heroStorybookPipeline';
import { downscaleDataUrl } from '../engines/realImage';
import { joinStoryMovie, planStoryMovie, storyMovieSlots } from '../engines/storyMovie';
import { defaultThemeFilmDeps, generateThemeFilm, movieMakerReady, type FilmShotState, type ThemeFilmCache } from '../engines/heroThemeFilm';
import type { EkiddyProject } from '../types/ekiddy';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || 'https://vitalize-storynest.vercel.app';
const HERO_THEMES = [KINGDOM_THEME, SOLAR_THEME, ...HERO_ONLY];
// Written for the movie page: used as they are, never sent to the story writer.
const MOVIE_STORIES: Record<string, ThemeStory> = { [KINGDOM_THEME.id]: KINGDOM_STORY, [SOLAR_THEME.id]: SOLAR_STORY };
const isKingdom = (id: string) => id === KINGDOM_THEME.id;
const CHOICES = HERO_THEMES.map((t) => ({ value: t.id, label: isKingdom(t.id) ? `${t.label} (own clothes)` : `${t.label} - ${t.heroTitle.replace(/^the /, 'The ')}` }));
const VOICES = [
  { id: 'narrator', label: 'Warm storyteller (man)' },
  { id: 'luna', label: 'Bright and playful (woman)' },
  { id: 'max', label: 'Deep and energetic (man)' },
  { id: 'pip', label: 'Easygoing (woman)' },
];
type Stage = 'idle' | 'story' | 'pictures' | 'movie' | 'done' | 'error';
type Row = 'wait' | 'work' | 'ok' | 'fail';

function bytesToDataUrl(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return 'data:image/jpeg;base64,' + btoa(bin);
}

const StepRow: React.FC<{ state: Row; label: string; detail?: string }> = ({ state, label, detail }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.92rem' }}>
    {state === 'ok' ? <CheckCircle2 size={18} style={{ color: 'var(--color-success, #2bb673)' }} />
      : state === 'work' ? <Loader2 size={18} style={{ color: 'var(--color-primary, #7c6cff)', animation: 'spin 1s linear infinite' }} />
      : state === 'fail' ? <XCircle size={18} style={{ color: 'var(--color-danger)' }} />
      : <Circle size={18} style={{ opacity: 0.4 }} />}
    <span style={{ fontWeight: state === 'work' ? 700 : 500, opacity: state === 'wait' ? 0.6 : 1 }}>{label}</span>
    {detail ? <span className="field-hint" style={{ marginLeft: 'auto' }}>{detail}</span> : null}
  </div>
);

export const HeroMoviePage: React.FC = () => {
  const { projects, editingProjectId, saveProject, navigate } = useEkiddy();
  const newId = () => `heromovie-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const projectRef = useRef<{ id: string; createdAt: string }>({ id: newId(), createdAt: new Date().toISOString() });
  const [ready, setReady] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [age, setAge] = useState(7);
  const [colours, setColours] = useState('');
  const [choice, setChoice] = useState(CHOICES[0].value);
  const [voice, setVoice] = useState('narrator');
  const [sound, setSound] = useState(true);
  const [consent, setConsent] = useState(false);
  const [keepOpen, setKeepOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState('');
  const [pics, setPics] = useState<Record<string, Row>>({});
  const [shots, setShots] = useState<Record<string, FilmShotState>>({});
  const [moviePct, setMoviePct] = useState(0);
  const [totalShots, setTotalShots] = useState(8);
  const [shotPct, setShotPct] = useState<Record<string, number>>({});
  const [live, setLive] = useState<Record<string, string>>({});
  const [movie, setMovie] = useState<{ url: string; name: string } | null>(null);
  const stop = useRef(false);
  const cache = useRef<{ key: string; story?: ThemeStory; images: Record<string, string>; film: ThemeFilmCache }>({ key: '', images: {}, film: { clips: {}, voices: {} } });
  const keyOf = () => [photo?.length, photo?.slice(-64), name.trim(), gender, age, colours, choice].join('|');

  useEffect(() => {
    let alive = true;
    movieMakerReady().then((ok) => { if (alive) setReady(ok); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  // Leaving the page pauses the movie; the ordered clips are saved and picked up again.
  useEffect(() => () => { stop.current = true; }, []);

  // Reopened from My Creations: restore inputs, story and finished scene pictures.
  useEffect(() => {
    const saved = projects.find((p) => p.id === editingProjectId && p.heroMovie);
    if (!saved?.heroMovie || !saved.characterUploadDataUrl) return;
    const h = saved.heroMovie;
    projectRef.current = { id: saved.id, createdAt: saved.createdAt };
    setPhoto(saved.characterUploadDataUrl); setName(h.childName); setGender(h.gender); setAge(h.age);
    setColours(h.suitColours || ''); setChoice(h.themeId); setVoice(h.voice || 'narrator'); setSound(h.sound !== false); setConsent(true);
    cache.current = { key: [saved.characterUploadDataUrl.length, saved.characterUploadDataUrl.slice(-64), h.childName.trim(), h.gender, h.age, h.suitColours || '', h.themeId].join('|'), story: h.story, images: { ...h.images }, film: { clips: {}, voices: {}, jobs: { ...h.clipJobs } } };
    setLive({ ...h.images });
    if (saved.film?.video) setMovie({ url: URL.createObjectURL(saved.film.video), name: `${h.childName}-${h.themeLabel}-movie.${saved.film.extension}`.replace(/\s+/g, '-') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProjectId]);

  const save = (story: ThemeStory, film?: { video: Blob; extension: string }) => {
    const theme = HERO_THEMES.find((t) => t.id === choice)!;
    const h: HeroThemeSave & { voice: string; sound: boolean } = { themeId: theme.id, themeLabel: theme.label, childName: name.trim(), gender, age, suitColours: colours || undefined, story, images: { ...cache.current.images }, clipJobs: { ...cache.current.film.jobs }, voice, sound };
    const existing = projects.find((p) => p.id === projectRef.current.id);
    const now = new Date().toISOString();
    const proj: EkiddyProject = {
      id: projectRef.current.id,
      type: 'animation',
      title: `${h.childName}: ${story.heroTitle.replace(/^the /, 'The ')} (movie)`,
      idea: isKingdom(theme.id) ? theme.label : `${theme.label} superhero movie`,
      status: film || existing?.film ? 'completed' : 'draft',
      sharedToLibrary: false,
      createdAt: projectRef.current.createdAt,
      updatedAt: now,
      characterUploadDataUrl: photo || undefined,
      heroMovie: h,
      film: film ? { ...film, madeAt: now } : existing?.film,
    } as EkiddyProject;
    saveProject(proj);
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoNote('');
    if (file.size > 25 * 1024 * 1024) { setPhotoNote('That photo is too large (over 25 MB). Please choose a smaller one.'); return; }
    try {
      const raw = await new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => bad(new Error('read')); r.readAsDataURL(file); });
      const size = await new Promise<{ w: number; h: number }>((ok, bad) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => bad(new Error('decode')); i.src = raw; });
      const jpeg = await toJpeg(raw, 1024, 0.9);
      setPhoto(bytesToDataUrl(jpeg.bytes));
      if (Math.min(size.w, size.h) < 400) setPhotoNote('This photo is quite small, so the face may not match well. A sharper photo works best.');
    } catch {
      setPhotoNote('We could not open that photo. Please use a JPG or PNG (iPhone HEIC photos: export or screenshot as JPG first).');
    }
  };

  const run = async () => {
    if (!photo || !name.trim()) { setError('Add a clear photo of the child and the child\'s name.'); return; }
    if (!consent) { setError('Please confirm you are the parent or guardian and have permission to use this photo.'); return; }
    if (!keepOpen) { setError('Please tick the box to confirm you will keep this page open.'); return; }
    setBusy(true); setError(''); setMovie(null); setMoviePct(0); setShots({}); setShotPct({}); stop.current = false;
    const theme = HERO_THEMES.find((t) => t.id === choice)!;
    const key = keyOf();
    if (cache.current.key !== key) {
      if (cache.current.key) projectRef.current = { id: newId(), createdAt: new Date().toISOString() };
      cache.current = { key, images: {}, film: { clips: {}, voices: {} } };
      setLive({});
    }
    let story: ThemeStory | undefined = MOVIE_STORIES[theme.id] || THEME_STORIES[theme.id] || cache.current.story;
    try {
      setStage('story');
      for (let attempt = 0; attempt < 2 && !story; attempt++) {
        if (attempt) await new Promise((r) => setTimeout(r, 4000));
        try { story = await writeThemeStory(API_BASE, theme, { gender, age }); } catch { /* retry, then backup */ }
      }
      story = story || outlineThemeStory(theme);
      cache.current.story = story;
      save(story);

      const book = prepareThemeBook(story, { childName: name, gender, age, suitColours: colours || undefined, look: 'cartoon' });
      const slots = storyMovieSlots(book);
      setPics(Object.fromEntries(slots.map((sl) => [sl, cache.current.images[sl] ? 'ok' : 'wait'])));
      setStage('pictures');
      const service = imageServiceGenerator(API_BASE);
      const { failures } = await generateThemeBookImages({
        book, photo, slots,
        generate: async (req) => {
          const hit = cache.current.images[req.slot];
          if (hit) return hit;
          setPics((m) => ({ ...m, [req.slot]: 'work' }));
          // References over 1.4 MB are dropped by the picture service, which would lose the suit and face.
          const extraReferences = await Promise.all(req.extraReferences.map((r) => downscaleDataUrl(r, 1280).catch(() => r)));
          const img = await service({ ...req, extraReferences });
          cache.current.images[req.slot] = img;
          setLive((m) => ({ ...m, [req.slot]: img }));
          return img;
        },
        onProgress: (slot, ok) => setPics((m) => ({ ...m, [slot]: ok ? 'ok' : 'fail' })),
      });
      save(story);
      if (failures.length) throw new Error(`${failures.length} scene picture(s) could not be made. Your movie is saved in My Creations; press the button again in a minute to carry on.`);

      setStage('movie');
      const plan = planStoryMovie(book, { withSound: sound });
      setTotalShots(plan.shots.length);
      const deps = { ...(await defaultThemeFilmDeps()), join: joinStoryMovie };
      const out = await generateThemeFilm({
        plan, deps, images: cache.current.images, cache: cache.current.film, voice,
        onShot: (id, st) => setShots((s) => ({ ...s, [id]: st })),
        onShotProgress: (id, p) => setShotPct((s) => ({ ...s, [id]: p })),
        onProgress: setMoviePct,
        onJobs: () => save(story!),
        isCancelled: () => stop.current,
      });
      if ('error' in out) {
        throw new Error(out.error === 'cancelled' ? 'Stopped. Finished scenes are kept, so you can carry on.'
          : out.error === 'not-configured' ? 'The movie maker is not switched on yet. Please try again soon.'
          : out.error === 'paid-plan' ? 'The video service is out of credits. Finished scenes are kept, so you can carry on once it is topped up.'
          : out.error);
      }
      const fileName = `${name.trim()}-${theme.label}-movie.${out.extension}`.replace(/\s+/g, '-');
      setMovie({ url: URL.createObjectURL(out.blob), name: fileName });
      save(story, { video: out.blob, extension: out.extension });
      setStage('done');
    } catch (e) {
      setStage('error');
      const msg = e instanceof Error ? e.message : '';
      setError(/429|limit/i.test(msg) ? 'Today\'s limit has been reached. Your movie is saved in My Creations; come back tomorrow and press the button to finish it.' : msg || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const film = heroFilmSpecFor(choice);
  const picSlots = Object.keys(pics);
  const picsOk = picSlots.filter((s) => pics[s] === 'ok').length;
  const shotIds = Object.keys(shots);
  const shotsOk = shotIds.filter((s) => shots[s] === 'ok').length;
  const pct = Math.round(stage === 'story' ? 5 : stage === 'pictures' || (stage === 'error' && !shotIds.length) ? 5 + (35 * picsOk) / Math.max(1, picSlots.length)
    : stage === 'movie' || stage === 'error' ? 40 + (60 * moviePct) / 100 : stage === 'done' ? 100 : 0);
  const row = (s: Stage): Row => {
    const order: Stage[] = ['story', 'pictures', 'movie', 'done'];
    const cur = stage === 'error' ? (shotIds.length ? 'movie' : picSlots.length ? 'pictures' : 'story') : stage;
    const a = order.indexOf(s), b = order.indexOf(cur);
    return b > a ? 'ok' : b === a ? (stage === 'error' ? 'fail' : 'work') : 'wait';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Clapperboard size={22} /> Superhero Movie</h2>
        <p className="field-hint" style={{ margin: 0 }}>Upload your child's photo, pick an adventure, and get a cartoon-style animated movie (about 90 seconds, upright for phones) starring your child, with talking characters, a narrator and captions.</p>
        {ready === false ? (
          <p style={{ margin: 0, padding: '0.6rem 0.8rem', borderRadius: 8, background: 'var(--surface-2, #f3f0ff)', fontWeight: 600 }}>
            Coming soon. The movie maker is being switched on. You can fill in the details now and come back shortly.
          </p>
        ) : null}

        <label className="field-label" htmlFor="hm-photo">Child's photo <span aria-hidden="true">*</span></label>
        <input id="hm-photo" type="file" accept="image/*" required onChange={(e) => onPhoto(e.target.files?.[0])} disabled={busy} />
        <p className="field-hint" style={{ margin: 0 }}>A clear, front-facing photo with good light works best. Only one child in the photo.</p>
        {photoNote ? <p className="field-hint" style={{ margin: 0, color: 'var(--color-danger)' }}>{photoNote}</p> : null}
        {photo ? <img src={photo} alt="Child" style={{ width: 120, borderRadius: 10 }} /> : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.7rem' }}>
          <div>
            <label className="field-label" htmlFor="hm-name">Child's name <span aria-hidden="true">*</span></label>
            <input id="hm-name" className="input" required maxLength={24} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
          </div>
          <div>
            <label className="field-label" htmlFor="hm-gender">Boy or girl <span aria-hidden="true">*</span></label>
            <select id="hm-gender" className="input" required value={gender} onChange={(e) => setGender(e.target.value as 'boy' | 'girl')} disabled={busy}>
              <option value="boy">Boy</option><option value="girl">Girl</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="hm-age">Age <span aria-hidden="true">*</span></label>
            <select id="hm-age" className="input" required value={age} onChange={(e) => setAge(Number(e.target.value))} disabled={busy}>
              {Array.from({ length: 11 }, (_, i) => i + 5).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="hm-colours">Suit colours</label>
            <input id="hm-colours" className="input" maxLength={40} placeholder="e.g. teal and silver" value={colours} onChange={(e) => setColours(e.target.value)} disabled={busy || isKingdom(choice)} />
          </div>
        </div>

        <label className="field-label" htmlFor="hm-theme">Adventure <span aria-hidden="true">*</span></label>
        <select id="hm-theme" className="input" required value={choice} onChange={(e) => setChoice(e.target.value)} disabled={busy}>
          {CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        {isKingdom(choice) ? <p className="field-hint" style={{ margin: 0 }}>Your child finds a golden gate and helps King Leo, Professor Hoot, Ella and Pico bring back the light. Suit colours are not used.</p> : null}
        {film ? <p className="field-hint" style={{ margin: 0 }}>Where: {film.Ref.LOCATION}. Music: {film.music}.</p> : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
          <div>
            <label className="field-label" htmlFor="hm-voice">Narrator voice <span aria-hidden="true">*</span></label>
            <select id="hm-voice" className="input" required value={voice} onChange={(e) => { setVoice(e.target.value); cache.current.film.voices = {}; }} disabled={busy}>
              {VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: '1.4rem' }}>
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} disabled={busy} /> Background music and sound effects
          </label>
        </div>

        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={busy} />
          <span>I am the parent or guardian and have permission to use this photo. <span aria-hidden="true">*</span></span>
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <input type="checkbox" required checked={keepOpen} onChange={(e) => setKeepOpen(e.target.checked)} disabled={busy} />
          <span>I'll keep this page open and in front while the movie is made (about 20 to 35 minutes). <span aria-hidden="true">*</span></span>
        </label>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-accent" onClick={run} disabled={busy || ready !== true}>
            {busy ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Clapperboard size={18} />} {stage === 'error' ? 'Carry on making the movie' : 'Make the movie'}
          </button>
          {busy && stage === 'movie' ? <button type="button" className="btn btn-outline" onClick={() => { stop.current = true; }}>Stop</button> : null}
        </div>
        {error ? <p className="field-hint" style={{ margin: 0, color: 'var(--color-danger)' }}>{error}</p> : null}
      </section>

      {stage !== 'idle' ? (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{stage === 'done' ? 'Your movie is ready!' : stage === 'error' ? 'Paused' : 'Making your movie'}</h2>
            <span style={{ fontSize: '1.6rem', fontWeight: 800 }}>{pct}%</span>
          </div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 14, borderRadius: 99, background: 'var(--color-surface-2, rgba(255,255,255,0.08))', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: stage === 'error' ? 'var(--color-danger)' : 'linear-gradient(90deg, #7c6cff, #ffb347)', transition: 'width 0.6s ease' }} />
          </div>
          <StepRow state={row('story')} label="Writing the story" />
          <StepRow state={row('pictures')} label="Drawing the scenes" detail={picSlots.length ? `${picsOk} of ${picSlots.length}` : undefined} />
          <StepRow state={row('movie')} label="Recording the narrator and animating the scenes" detail={shotIds.length ? `${shotsOk} of ${totalShots}` : undefined} />
          <StepRow state={row('done')} label="Movie ready" />
          {Object.keys(live).length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.4rem' }}>
              {movieOrder(live).map((sl) => {
                const id = shotIdFor(sl);
                return (
                  <div key={sl} style={{ position: 'relative' }}>
                    <img src={live[sl]} alt={sl} style={{ width: '100%', display: 'block', borderRadius: 6, outline: shots[id] === 'ok' ? '2px solid var(--color-success, #2bb673)' : 'none' }} />
                    {shots[id] === 'clip' ? <span style={{ position: 'absolute', right: 4, bottom: 4, padding: '1px 6px', borderRadius: 99, fontSize: '0.75rem', fontWeight: 700, color: '#fff', background: 'rgba(0,0,0,0.65)' }}>{shotPct[id] || 0}%</span> : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}

      {movie ? (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <video src={movie.url} controls style={{ width: '100%', borderRadius: 10 }} />
          <a className="btn btn-accent" href={movie.url} download={movie.name}><Download size={18} /> Download movie</a>
          <button type="button" className="btn btn-outline" onClick={() => navigate('projects')}><FolderKanban size={16} /> Open My Creations</button>
        </section>
      ) : null}
    </div>
  );
};

const movieOrder = (imgs: Record<string, string>) =>
  Object.keys(imgs).filter((k) => k === 'cover' || k === 'back' || /-wide$/.test(k)).sort((a, b) => rank(a) - rank(b));
const rank = (k: string) => (k === 'cover' ? 0 : k === 'back' ? 99 : Number(k.slice(1, 3)));
const shotIdFor = (slot: string) => (slot === 'cover' ? 'title' : slot === 'back' ? 'ending' : `ch${slot.slice(1, 3)}`);
