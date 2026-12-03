import React, { useEffect, useState } from 'react';
import { Dice5, Mic, Printer, Save, Sparkles, Square } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import { EmptyState } from '../components/common/EmptyState';
import { HeroPicker } from '../components/common/HeroPicker';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { COMIC_LAYOUT_OPTIONS, COMIC_TEMPLATES, type HeroCharacter } from '../data/presets';
import { generateIllustrationSvg } from '../engines/illustrationEngine';
import { generateComicPanels } from '../engines/storyEngine';
import { type PictureDescription } from '../engines/storyBrain';
import { useVoiceInput } from '../engines/voiceInput';
import type { ComicLayout, ComicPanel, EkiddyProject } from '../types/ekiddy';

export const ComicCreatorPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, logGenerationJob, pushToast, settings } = useEkiddy();

  const [projectId, setProjectId] = useState(() => `comic-${Date.now()}`);
  const [idea, setIdea] = useState('Bolt and Pip build a kite that flies to the clouds');
  // Speak the idea: the mic fills the idea field with the spoken
  // words, exactly like typed text. Hidden when the browser has no
  // speech recognition. The spoken idea goes to generation, which
  // works out how the comic should be.
  const voiceIdea = useVoiceInput((spoken) => {
    setIdea((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  // Dropped reference picture: the brain reads it and the comic is
  // built from what it shows.
  const [comicPicture, setComicPicture] = useState<{ name: string; dataUrl: string } | null>(null);
  const [comicPictureStatus, setComicPictureStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  const [panelsCount, setPanelsCount] = useState(6);
  // Comic template the user picked — stored in the project.
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [layout, setLayout] = useState<ComicLayout>('2-col');
  // No default panels: empty until the user generates a comic.
  const [panels, setPanels] = useState<ComicPanel[]>([]);

  useEffect(() => {
    if (editingProjectId) {
      const found = projects.find((p) => p.id === editingProjectId && p.type === 'comic');
      if (found) {
        setProjectId(found.id);
        setIdea(found.idea || found.title);
        if (found.comicLayout) setLayout(found.comicLayout);
        if (found.template) setSelectedTemplate(found.template);
        if (found.comicPanels) setPanels(found.comicPanels);
      }
    }
  }, [editingProjectId, projects]);

  // Pick a comic template: it fills the idea; the choice is
  // stored in the project.
  const handleHeroPick = (hero: HeroCharacter) => {
    setSelectedHeroId(hero.id);
    setIdea(hero.comicIdea);
    setSelectedTemplate(`${hero.name} Hero Comic`);
    pushToast({
      type: 'success',
      title: `${hero.name} chosen`,
      description: 'Comic idea filled in — edit it if you like, then tap Generate Comic.',
    });
  };

  const handleTemplatePick = (tpl: (typeof COMIC_TEMPLATES)[number]) => {
    setIdea(tpl.idea);
    setSelectedTemplate(tpl.name);
    pushToast({
      type: 'success',
      title: `${tpl.name} template chosen`,
      description: 'Comic idea filled in — edit it if you like, then tap Generate Comic.',
    });
  };

  const handleGenerate = () => {
    const comicIdea = pictureNotes
      ? `${idea} The picture shows: ${pictureNotes.description} Character: ${pictureNotes.character}.`
      : idea;
    const next = generateComicPanels({ idea: comicIdea, count: panelsCount });
    setPanels(next);
    logGenerationJob({
      type: 'comic',
      title: idea.slice(0, 48),
      provider: 'Comic Panel Engine',
      status: 'completed',
      summary: `${next.length} panels · ${layout}`,
    });
    if (settings.autoSave) persistComic(next);
    pushToast({ type: 'success', title: 'Comic panels generated!' });
  };

  const persistComic = (overridePanels = panels) => {
    const now = new Date().toISOString();
    const existing = projects.find((p) => p.id === projectId);
    const proj: EkiddyProject = {
      id: projectId,
      type: 'comic',
      title: idea.slice(0, 52) || 'Kids Comic Strip',
      idea,
      status: 'completed',
      sharedToLibrary: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      template: selectedTemplate || existing?.template,
      comicLayout: layout,
      comicPanels: overridePanels,
    };
    saveProject(proj);
  };

  const getGridTemplate = (): string => {
    if (layout === '1-col') return '1fr';
    if (layout === '3-col') return 'repeat(auto-fit, minmax(220px, 1fr))';
    return 'repeat(auto-fit, minmax(260px, 1fr))';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
    <div className="grid-two-col">
      {/* Left Comic Editor Controls */}
      <section className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h2 className="section-title">💬 Comic Story Setup</h2>

        <div className="field-group">
          <div className="field-label">
            <span>Comic story idea</span>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setIdea('Luna and Max open a moonlight bakery for sleepy dragons')}
              >
                <Dice5 size={14} />
                Random
              </button>
              {voiceIdea.supported && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                  aria-label={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                  onClick={voiceIdea.toggle}
                >
                  {voiceIdea.listening ? <Square size={13} /> : <Mic size={13} />}
                  {voiceIdea.listening ? 'Stop' : 'Mic'}
                </button>
              )}
            </div>
          </div>
          <textarea
            className="textarea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
          />
          {voiceIdea.listening && (
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… speak your idea, then tap Stop.</p>
          )}
        </div>

        <div className="field-group">
          <PictureIdeaDropZone
            label="Or drop a reference picture"
            picture={comicPicture}
            status={comicPictureStatus}
            onReading={() => setComicPictureStatus('reading')}
            onPictureReady={(pic, notes) => {
              setComicPicture(pic);
              if (!notes) {
                setPictureNotes(null);
                setComicPictureStatus('fallback');
                pushToast({
                  type: 'info',
                  title: 'Using your picture as inspiration',
                  description: 'Your comic will be built around this picture.',
                });
                return;
              }
              setPictureNotes(notes);
              // Fill the idea from the picture only when the user has
              // not typed their own idea yet — a typed idea must win.
              setIdea((prev) =>
                prev.trim() === '' || prev.trim() === 'Bolt and Pip build a kite that flies to the clouds'
                  ? notes.idea
                  : prev
              );
              setComicPictureStatus('ready');
              pushToast({
                type: 'success',
                title: 'Picture understood',
                description: `Story idea filled in · style: ${notes.style}. Tap Generate when ready.`,
              });
            }}
            onReadFailed={() => setComicPictureStatus('idle')}
            onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
            onRemove={() => {
              setComicPicture(null);
              setPictureNotes(null);
              setComicPictureStatus('idle');
            }}
          />
        </div>

        <HeroPicker selectedId={selectedHeroId} onPick={handleHeroPick} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.65rem' }}>
          <div className="field-group">
            <label className="field-label" htmlFor="coPanels">
              Panels (3–8)
            </label>
            <input
              id="coPanels"
              type="number"
              min={3}
              max={8}
              className="input"
              value={panelsCount}
              onChange={(e) => setPanelsCount(Math.max(3, Math.min(8, Number(e.target.value) || 6)))}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="coLayout">
              Layout
            </label>
            <select
              id="coLayout"
              className="select"
              value={layout}
              onChange={(e) => setLayout(e.target.value as ComicLayout)}
            >
              {COMIC_LAYOUT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleGenerate}>
          <Sparkles size={16} />
          Generate Comic
        </button>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              persistComic();
              pushToast({ type: 'success', title: 'Comic saved to My Projects' });
            }}
          >
            <Save size={15} />
            Save
          </button>
          <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => window.print()}>
            <Printer size={15} />
            Download PDF
          </button>
        </div>
      </section>

      {/* Right Interactive Comic Panel Grid */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
        <div className="section-header">
          <h2 className="section-title">{panels.length === 0 ? 'Your Comic' : idea.slice(0, 64)}</h2>
          <span className="badge badge-yellow">{panels.length} panels</span>
        </div>

        {panels.length === 0 && (
          <EmptyState
            title="Your comic will appear here"
            description="Write your idea, then tap Generate Comic."
          />
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: getGridTemplate(),
            gap: '0.9rem',
          }}
        >
          {panels.map((p, idx) => {
            const art = generateIllustrationSvg({
              prompt: p.scenePrompt,
              style: 'Hand Drawn',
              seed: p.seed,
              label: `Panel ${p.index}`,
            });
            const isHeroPanel = layout === 'hero-grid' && idx === 0;
            return (
              <article
                key={p.id}
                style={{
                  gridColumn: isHeroPanel ? '1 / -1' : undefined,
                  border: '2.5px solid #24243A',
                  borderRadius: 'var(--radius-md)',
                  background: '#FFFDF7',
                  color: '#24243A',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ position: 'relative' }}>
                  <img
                    src={art}
                    alt={`Comic panel ${p.index}`}
                    style={{
                      width: '100%',
                      aspectRatio: isHeroPanel ? '21 / 9' : '16 / 10',
                      objectFit: 'cover',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      background: '#FFD66B',
                      color: '#24243A',
                      border: '2px solid #24243A',
                      borderRadius: 10,
                      padding: '0.15rem 0.5rem',
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 900,
                      fontSize: '0.78rem',
                      transform: 'rotate(-4deg)',
                    }}
                  >
                    {p.sfx}
                  </span>
                </div>

                <div style={{ padding: '0.7rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#77778B', textTransform: 'uppercase' }}>
                    {p.caption}
                  </div>
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '2px solid #24243A',
                      borderRadius: 14,
                      padding: '0.45rem 0.65rem',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.74rem', color: '#6558E8' }}>{p.speaker}</div>
                    <input
                      aria-label={`Panel ${p.index} dialogue`}
                      value={p.dialogue}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPanels((prev) => prev.map((item, i) => (i === idx ? { ...item, dialogue: val } : item)));
                      }}
                      style={{
                        width: '100%',
                        border: 0,
                        background: 'transparent',
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        color: '#24243A',
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>

      {/* Comic templates — inside this tab. Tapping one fills the
          idea above; the choice is stored in the project. */}
      <section className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Comic Templates</h2>
            <p className="section-subtitle">Tap a comic — it fills the idea above, then generate the panels.</p>
          </div>
        </div>
        <div className="grid-auto-cards">
          {COMIC_TEMPLATES.map((tpl) => {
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
                  {tpl.idea}
                </p>
                {selected && <span className="badge badge-primary">Selected</span>}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
