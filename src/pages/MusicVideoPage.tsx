import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Mic,
  Music,
  Play,
  Save,
  Sparkles,
  Square,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { HeroPicker } from '../components/common/HeroPicker';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import { BOOK_LANGUAGES, MUSIC_GENRES, MUSIC_TEMPLATES, type HeroCharacter } from '../data/presets';
import { generateIllustrationSvg } from '../engines/illustrationEngine';
import { downloadTextFile, playGentleMelody } from '../engines/mediaEngine';
import { generateMusicLyricsAndScenes } from '../engines/storyEngine';
import { type PictureDescription } from '../engines/storyBrain';
import { useVoiceInput } from '../engines/voiceInput';
import type { EkiddyProject, MusicScene } from '../types/ekiddy';

export const MusicVideoPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, logGenerationJob, pushToast, settings } = useEkiddy();

  const [projectId, setProjectId] = useState(() => `music-${Date.now()}`);
  // One prompt box: the user describes how they want the song
  // (topic, mood, what it should be about). The description drives
  // the lyrics and scenes.
  const [prompt, setPrompt] = useState('Brush, wash, smile — brushing teeth');
  // Speak the prompt in your own language: the mic fills the prompt
  // box with the spoken words, exactly like typed text, for the user
  // to see and edit before generating. Hidden when the browser has
  // no speech recognition.
  const voicePrompt = useVoiceInput((spoken) => {
    setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  const [language, setLanguage] = useState('English');
  const [genre, setGenre] = useState(MUSIC_GENRES[0]);
  // Song template the user picked — stored in the project.
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  // Dropped reference picture: the brain reads it and the song's
  // lyrics and scenes follow what it shows.
  const [musicPicture, setMusicPicture] = useState<{ name: string; dataUrl: string } | null>(null);
  const [musicPictureStatus, setMusicPictureStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  // No default scenes: empty until the user generates lyrics.
  const [scenes, setScenes] = useState<MusicScene[]>([]);
  const [playingMelody, setPlayingMelody] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (editingProjectId) {
      const found = projects.find((p) => p.id === editingProjectId && p.type === 'music');
      if (found) {
        setProjectId(found.id);
        setPrompt(found.idea || found.title);
        if (found.language) setLanguage(found.language);
        if (found.musicGenre) setGenre(found.musicGenre);
        if (found.template) setSelectedTemplate(found.template);
        if (found.musicScenes) setScenes(found.musicScenes);
      }
    }
  }, [editingProjectId, projects]);

  useEffect(() => () => stopRef.current?.(), []);

  const handleGenerate = () => {
    const topic = pictureNotes ? `${prompt} (picture: ${pictureNotes.description})` : prompt;
    const next = generateMusicLyricsAndScenes({ topic, language, genre });
    setScenes(next);
    logGenerationJob({
      type: 'music',
      title: prompt,
      provider: 'Lyrics & Melody Engine',
      status: 'completed',
      summary: `${genre} · ${language} · ${next.length} visual scenes`,
    });
    if (settings.autoSave) persistSong(next);
    pushToast({ type: 'success', title: 'Original lyrics & visual scenes created!' });
  };

  // Pick a song template: it fills the prompt (and its genre);
  // the choice is stored in the project.
  const handleHeroPick = (hero: HeroCharacter) => {
    setSelectedHeroId(hero.id);
    setPrompt(hero.musicPrompt);
    setGenre('Cheerful pop');
    setSelectedTemplate(`${hero.name} Hero Song`);
    pushToast({
      type: 'success',
      title: `${hero.name} chosen`,
      description: 'Song prompt filled in — edit it if you like, then tap Generate Original Lyrics.',
    });
  };

  const handleTemplatePick = (tpl: (typeof MUSIC_TEMPLATES)[number]) => {
    setPrompt(tpl.prompt);
    setGenre(tpl.genre);
    setSelectedTemplate(tpl.name);
    pushToast({
      type: 'success',
      title: `${tpl.name} template chosen`,
      description: 'Song prompt filled in — edit it if you like, then tap Generate Original Lyrics.',
    });
  };

  const persistSong = (overrideScenes = scenes) => {
    const now = new Date().toISOString();
    const existing = projects.find((p) => p.id === projectId);
    const proj: EkiddyProject = {
      id: projectId,
      type: 'music',
      title: prompt.trim() || 'Kids Music Video',
      idea: prompt,
      status: 'completed',
      sharedToLibrary: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      language,
      template: selectedTemplate || existing?.template,
      musicGenre: genre,
      musicScenes: overrideScenes,
    };
    saveProject(proj);
  };

  const handleToggleMelody = () => {
    if (playingMelody) {
      stopRef.current?.();
      stopRef.current = null;
      setPlayingMelody(false);
    } else {
      setPlayingMelody(true);
      stopRef.current = playGentleMelody(genre, 5000);
      window.setTimeout(() => setPlayingMelody(false), 5100);
    }
  };

  const handleDownloadLyrics = () => {
    const text = [
      `Song prompt: ${prompt}`,
      `Genre: ${genre} · Language: ${language}`,
      '',
      ...scenes.map((s) => `[${s.section}]\n${s.lyrics}\nVisual Cue: ${s.visualCue}\n`),
    ].join('\n');
    downloadTextFile('ekiddy-song-lyrics.txt', text);
    pushToast({ type: 'success', title: 'Lyrics downloaded (.txt)' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Provider Status Banner */}
      <div
        className="card card-soft"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${playingMelody ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handleToggleMelody}
          >
            {playingMelody ? <Square size={15} /> : <Play size={15} />}
            {playingMelody ? 'Stop Melody' : 'Play Melody Bed'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              persistSong();
              pushToast({ type: 'success', title: 'Saved song to My Projects' });
            }}
          >
            <Save size={15} />
            Save
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleDownloadLyrics}>
            <Download size={15} />
            Lyrics .txt
          </button>
        </div>
      </div>

      <div className="grid-two-col">
        {/* Left: Song Configuration */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <h2 className="section-title">🎵 Original Kids Song Setup</h2>

          <div className="field-group">
            <div className="field-label">
              <span>Song prompt — describe how you want the song</span>
              {voicePrompt.supported && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title={voicePrompt.listening ? 'Stop listening' : 'Speak your prompt'}
                  aria-label={voicePrompt.listening ? 'Stop listening' : 'Speak your prompt'}
                  onClick={voicePrompt.toggle}
                >
                  {voicePrompt.listening ? <Square size={13} /> : <Mic size={13} />}
                  {voicePrompt.listening ? 'Stop' : 'Mic'}
                </button>
              )}
            </div>
            <textarea
              id="muPrompt"
              className="textarea"
              style={{ minHeight: 84 }}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. A cheerful, bouncy song about brushing teeth, for a 5-year-old"
            />
            {voicePrompt.listening && (
              <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… speak your prompt, then tap Stop.</p>
            )}
          </div>

          <div className="field-group">
            <PictureIdeaDropZone
              label="Or drop a reference picture"
              picture={musicPicture}
              status={musicPictureStatus}
              onReading={() => setMusicPictureStatus('reading')}
              onPictureReady={(pic, notes) => {
                setMusicPicture(pic);
                if (!notes) {
                  setPictureNotes(null);
                  setMusicPictureStatus('fallback');
                  pushToast({
                    type: 'info',
                    title: 'Using your picture as inspiration',
                    description: 'Your song will be built around this picture.',
                  });
                  return;
                }
                setPictureNotes(notes);
                // Fill the prompt from the picture only when the user
                // has not typed their own prompt yet — a typed prompt wins.
                setPrompt((prev) =>
                  prev.trim() === '' || prev.trim() === 'Brush, wash, smile — brushing teeth'
                    ? notes.idea
                    : prev
                );
                setMusicPictureStatus('ready');
                pushToast({
                  type: 'success',
                  title: 'Picture understood',
                  description: `Song idea filled in · style: ${notes.style}. Tap Generate when ready.`,
                });
              }}
              onReadFailed={() => setMusicPictureStatus('idle')}
              onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
              onRemove={() => {
                setMusicPicture(null);
                setPictureNotes(null);
                setMusicPictureStatus('idle');
              }}
            />
          </div>

          <HeroPicker selectedId={selectedHeroId} onPick={handleHeroPick} />

          <div className="field-group">
            <label className="field-label" htmlFor="muLang">
              Language
            </label>
            <select
              id="muLang"
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {BOOK_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <span className="field-label">Music genre</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
              {MUSIC_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`btn btn-sm ${genre === g ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setGenre(g)}
                >
                  <Music size={14} />
                  {g}
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={handleGenerate}>
            <Sparkles size={16} />
            Generate Original Lyrics
          </button>
        </section>

        {/* Right: Lyrics Editor & Visual Scene Cards */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
          {scenes.length === 0 && (
            <div className="card">
              <EmptyState
                title="Your song will appear here"
                description="Describe your song, then tap Generate Original Lyrics."
              />
            </div>
          )}
          <div className="grid-auto-cards">
            {scenes.map((sc, idx) => {
              const art = generateIllustrationSvg({
                prompt: sc.visualCue,
                style: '3D Cartoon',
                seed: sc.seed,
                label: sc.section,
              });
              return (
                <article key={sc.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <img
                    src={art}
                    alt={sc.section}
                    style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                  />
                  <span className="badge badge-coral">{sc.section}</span>
                  <textarea
                    aria-label={`${sc.section} lyrics`}
                    className="textarea"
                    style={{ minHeight: 98, fontFamily: 'var(--font-heading)', fontWeight: 600 }}
                    value={sc.lyrics}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) => prev.map((item, i) => (i === idx ? { ...item, lyrics: val } : item)));
                    }}
                  />
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                    <strong>Visual cue:</strong> {sc.visualCue}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Song templates — inside this tab. Tapping one fills the
          prompt above (and its genre); the choice is stored. */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Song Templates</h2>
            <p className="section-subtitle">Tap a song — it fills the prompt above, then generate the lyrics.</p>
          </div>
        </div>
        <div className="grid-auto-cards">
          {MUSIC_TEMPLATES.map((tpl) => {
            const selected = selectedTemplate === tpl.name;
            return (
              <button
                key={tpl.name}
                type="button"
                className="card card-interactive"
                onClick={() => handleTemplatePick(tpl)}
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  padding: '0.85rem',
                  cursor: 'pointer',
                  border: `2px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                }}
              >
                {tpl.image && (
                  <img src={tpl.image} alt={tpl.name} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 8 }} />
                )}
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {tpl.emoji} {tpl.name}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>{tpl.tagline}</div>
                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.45 }}>
                  {tpl.prompt}
                </p>
                <span className="badge badge-coral">{tpl.genre}</span>
                {selected && <span className="badge badge-primary">Selected</span>}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
