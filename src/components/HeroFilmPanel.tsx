// "Make it an animated movie" for a finished Superhero Storybook.
// Shown only when HERO_FILM_CONFIG.enabled is true (off until the video key is set up).
import { useRef, useState } from 'react';
import { Clapperboard, Download, Loader2 } from 'lucide-react';
import { HERO_FILM_CONFIG } from '../data/heroFilmSpecs';
import { heroThemeBookFor, type HeroThemeSave } from '../engines/heroThemeProject';
import { generateThemeFilm, planThemeFilm, type FilmShotState, type ThemeFilmCache } from '../engines/heroThemeFilm';

export function HeroFilmPanel(props: { save: HeroThemeSave; onFilm?: (film: { video: Blob; extension: string }) => void }) {
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [shots, setShots] = useState<Record<string, FilmShotState>>({});
  const [error, setError] = useState('');
  const [movie, setMovie] = useState<{ url: string; name: string } | null>(null);
  const cache = useRef<ThemeFilmCache>({ clips: {}, voices: {} });
  const stop = useRef(false);
  if (!HERO_FILM_CONFIG.enabled) return null;

  const plan = planThemeFilm(heroThemeBookFor(props.save));
  const mins = Math.round(plan.totalSec / 6) / 10;

  const make = async () => {
    setBusy(true); setError(''); setPct(0); stop.current = false;
    const out = await generateThemeFilm({
      plan, images: props.save.images, cache: cache.current,
      onShot: (id, st) => setShots((s) => ({ ...s, [id]: st })),
      onProgress: setPct,
      isCancelled: () => stop.current,
    });
    setBusy(false);
    if ('error' in out) { setError(out.error === 'cancelled' ? 'Stopped. Finished clips are kept.' : out.error); return; }
    const name = `${props.save.childName}-${props.save.themeLabel}-movie.${out.extension}`.replace(/\s+/g, '-');
    setMovie({ url: URL.createObjectURL(out.blob), name });
    props.onFilm?.({ video: out.blob, extension: out.extension });
  };

  const okCount = plan.shots.filter((s) => shots[s.id] === 'ok').length;
  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Clapperboard size={18} /> Make it an animated movie</h3>
      <p className="field-hint" style={{ margin: 0 }}>
        Your book's pictures come to life: {plan.shots.length} moving scenes with narration, about {mins} minutes. It takes around 10 to 15 minutes.
      </p>
      {movie ? (
        <>
          <video src={movie.url} controls style={{ width: '100%', borderRadius: 10 }} />
          <a className="btn btn-accent" href={movie.url} download={movie.name}><Download size={18} /> Download movie</a>
        </>
      ) : busy ? (
        <>
          <div style={{ height: 10, background: 'var(--surface-2, #eee)', borderRadius: 6, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent, #7c3aed)', transition: 'width .4s' }} />
          </div>
          <p className="field-hint" style={{ margin: 0 }}><Loader2 size={14} className="spin" /> {pct}% · {okCount} of {plan.shots.length} scenes ready</p>
          <button type="button" className="btn btn-outline" onClick={() => { stop.current = true; }}>Stop</button>
        </>
      ) : (
        <button type="button" className="btn btn-accent" onClick={make}><Clapperboard size={18} /> {okCount ? 'Finish the movie' : 'Make the movie'}</button>
      )}
      {error ? <p className="field-hint" style={{ margin: 0, color: 'var(--danger, #c00)' }}>{error}</p> : null}
    </section>
  );
}
