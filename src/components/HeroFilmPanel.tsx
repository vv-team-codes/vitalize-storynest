// "Make it an animated movie" for a finished Superhero Storybook.
// Until the video key is set on the server, it shows a "coming soon" state.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Download, Loader2 } from 'lucide-react';
import { HERO_FILM_CONFIG } from '../data/heroFilmSpecs';
import { heroThemeBookFor, type HeroThemeSave } from '../engines/heroThemeProject';
import { generateThemeFilm, movieMakerReady, planThemeFilm, type FilmShotState, type ThemeFilmCache } from '../engines/heroThemeFilm';

const VOICES = [
  { id: 'narrator', label: 'Warm storyteller (man)' },
  { id: 'luna', label: 'Bright and playful (woman)' },
  { id: 'max', label: 'Deep and energetic (man)' },
  { id: 'pip', label: 'Easygoing (woman)' },
];

export function HeroFilmPanel(props: { save: HeroThemeSave; onFilm?: (film: { video: Blob; extension: string }) => void }) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [voice, setVoice] = useState(HERO_FILM_CONFIG.voice);
  const [sound, setSound] = useState(true);
  const [keepOpen, setKeepOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [shots, setShots] = useState<Record<string, FilmShotState>>({});
  const [error, setError] = useState('');
  const [movie, setMovie] = useState<{ url: string; name: string } | null>(null);
  const cache = useRef<ThemeFilmCache>({ clips: {}, voices: {} });
  const stop = useRef(false);

  useEffect(() => {
    let alive = true;
    movieMakerReady().then((ok) => { if (alive) setReady(ok); });
    return () => { alive = false; };
  }, []);
  useEffect(() => { cache.current.voices = {}; }, [voice]);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const plan = useMemo(() => planThemeFilm(heroThemeBookFor(props.save), { withSound: sound }), [props.save, sound]);
  if (!HERO_FILM_CONFIG.enabled) return null;
  const mins = Math.round(plan.totalSec / 6) / 10;

  const make = async () => {
    if (!keepOpen) { setError('Please tick the box to confirm you will keep this page open.'); return; }
    setBusy(true); setError(''); setPct(0); stop.current = false;
    const out = await generateThemeFilm({
      plan, images: props.save.images, cache: cache.current, voice,
      onShot: (id, st) => setShots((s) => ({ ...s, [id]: st })),
      onProgress: setPct,
      isCancelled: () => stop.current,
    });
    setBusy(false);
    if ('error' in out) {
      setError(out.error === 'cancelled' ? 'Stopped. Finished scenes are kept, so you can carry on later.'
        : out.error === 'not-configured' ? 'The movie maker is not switched on yet. Please try again soon.'
        : out.error === 'paid-plan' ? 'The video service is out of credits. Finished scenes are kept.'
        : out.error === 'limit' ? 'Today\'s movie limit is reached. Finished scenes are kept; please try again tomorrow.'
        : out.error);
      return;
    }
    const name = `${props.save.childName}-${props.save.themeLabel}-movie.${out.extension}`.replace(/\s+/g, '-');
    setMovie({ url: URL.createObjectURL(out.blob), name });
    props.onFilm?.({ video: out.blob, extension: out.extension });
  };

  const okCount = plan.shots.filter((s) => shots[s.id] === 'ok').length;
  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Clapperboard size={18} /> Make it an animated movie</h3>
      <p className="field-hint" style={{ margin: 0 }}>
        Your book's pictures come to life: {plan.shots.length} moving scenes with a narrator reading the story, about {mins} minutes long.
      </p>
      {ready === false ? (
        <p className="field-hint" style={{ margin: 0, fontWeight: 600 }}>Coming soon. The movie maker is being switched on; your book is saved in My Creations, so you can come back and make the movie later.</p>
      ) : movie ? (
        <>
          <video src={movie.url} controls style={{ width: '100%', borderRadius: 10 }} />
          <a className="btn btn-accent" href={movie.url} download={movie.name}><Download size={18} /> Download movie</a>
          <p className="field-hint" style={{ margin: 0 }}>Saved in My Creations with the book.</p>
        </>
      ) : busy ? (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><strong>Making your movie</strong><span style={{ fontSize: '1.6rem', fontWeight: 800 }}>{pct}%</span></div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 14, background: 'var(--surface-2, #eee)', borderRadius: 99, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent, #7c3aed)', transition: 'width .4s' }} />
          </div>
          <p className="field-hint" style={{ margin: 0 }}><Loader2 size={14} className="spin" /> {okCount} of {plan.shots.length} scenes ready. Please keep this page open.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {plan.shots.map((s) => (
              <span key={s.id} title={s.heading} style={{ fontSize: 12, padding: '2px 6px', borderRadius: 6, background: shots[s.id] === 'ok' ? 'var(--success-bg, #d1fae5)' : shots[s.id] === 'fail' ? 'var(--danger-bg, #fee2e2)' : 'var(--surface-2, #eee)' }}>
                {s.chapter ? `Ch ${s.chapter}` : s.id === 'title' ? 'Title' : 'End'}
              </span>
            ))}
          </div>
          <button type="button" className="btn btn-outline" onClick={() => { stop.current = true; }}>Stop</button>
        </>
      ) : (
        <>
          <label className="field-label" htmlFor="film-voice">Narrator voice <span aria-hidden="true">*</span></label>
          <select id="film-voice" className="input" required value={voice} onChange={(e) => setVoice(e.target.value)}>
            {VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Background music and sound effects (when available)
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <input type="checkbox" required checked={keepOpen} onChange={(e) => setKeepOpen(e.target.checked)} />
            <span>I'll keep this page open and in front while the movie is made (about 20 to 30 minutes). <span aria-hidden="true">*</span></span>
          </label>
          <button type="button" className="btn btn-accent" disabled={ready === null} onClick={make}>
            <Clapperboard size={18} /> {okCount ? 'Finish the movie' : 'Make the movie'}
          </button>
        </>
      )}
      {error ? <p className="field-hint" style={{ margin: 0, color: 'var(--danger, #c00)' }}>{error}</p> : null}
    </section>
  );
}
