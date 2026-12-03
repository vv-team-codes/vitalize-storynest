import React, { useEffect, useState } from 'react';
import {
  BookText,
  Dice5,
  Download,
  Lightbulb,
  Mic,
  Save,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { GenerationSkeleton } from '../components/common/GenerationSkeleton';
import { HeroPicker } from '../components/common/HeroPicker';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import { AGE_GROUPS, HERO_CHARACTERS, STORY_GENRES, STORY_LANGUAGES, SUGGESTED_IDEAS, pickRandomIdea, type HeroCharacter } from '../data/presets';
import { downloadTextFile } from '../engines/mediaEngine';
import {
  NARRATION_FALLBACK_NOTE,
  playNarrationSequence,
  stopNarration,
} from '../engines/narration';
import { generateStoryChapters } from '../engines/storyEngine';
import { chapterWordFor, fetchRemoteStory, pageTitleFromText, type PictureDescription } from '../engines/storyBrain';
import { useVoiceInput } from '../engines/voiceInput';
import type { AgeGroup, EkiddyProject, StoryChapter, StoryGenre } from '../types/ekiddy';

export const StoryPage: React.FC = () => {
  const {
    projects,
    editingProjectId,
    templateSeed,
    clearTemplateSeed,
    saveProject,
    logGenerationJob,
    pushToast,
    settings,
  } = useEkiddy();

  const [projectId, setProjectId] = useState<string>(() => `story-${Date.now()}`);
  const [title, setTitle] = useState('Batman’s Moonlight Adventure');
  const [idea, setIdea] = useState(SUGGESTED_IDEAS[0]);
  // Speak the idea: the mic fills this field with the spoken words,
  // exactly like typed text. Hidden entirely when the browser has
  // no speech recognition.
  const voiceIdea = useVoiceInput((spoken) => {
    setIdea((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  const [ageGroup, setAgeGroup] = useState<AgeGroup | ''>('');
  const [genre, setGenre] = useState<StoryGenre>('Fairy Tale');
  const [language, setLanguage] = useState('English');
  const [chaptersCount, setChaptersCount] = useState(5);
  const [heroName, setHeroName] = useState('Batman');
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [chapters, setChapters] = useState<StoryChapter[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [generating, setGenerating] = useState(false);
  // Dropped picture idea: the story brain reads the picture and
  // the story is written about it, exactly like Book Studio.
  const [storyPicture, setStoryPicture] = useState<{ name: string; dataUrl: string } | null>(null);
  const [storyPictureStatus, setStoryPictureStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  const [speakingIdx, setSpeakingIdx] = useState<number>(-1);
  // Shown when the premium voice is unavailable and the browser
  // voice is reading instead.
  const [narrationNote, setNarrationNote] = useState<string | null>(null);

  // Every option is mandatory: Generate stays disabled until the
  // story idea and the age group are both set. The other fields
  // (story type, language, chapters, hero) always have a value.
  const missingFields: string[] = [];
  if (!idea.trim()) missingFields.push('a story idea');
  if (!ageGroup) missingFields.push('an age group');
  const canGenerate = missingFields.length === 0;

  useEffect(() => {
    if (editingProjectId) {
      const found = projects.find((p) => p.id === editingProjectId && p.type === 'story');
      if (found) {
        setProjectId(found.id);
        setTitle(found.title);
        setIdea(found.idea);
        if (found.ageGroup) setAgeGroup(found.ageGroup);
        if (found.genre) setGenre(found.genre);
        if (found.language) setLanguage(found.language);
        if (found.heroName) setHeroName(found.heroName);
        if (found.storyPictureDataUrl) {
          setStoryPicture({ name: 'Your picture', dataUrl: found.storyPictureDataUrl });
          setStoryPictureStatus('fallback');
        }
        setChapters(found.chapters || []);
      }
    }
  }, [editingProjectId, projects]);

  useEffect(() => {
    if (templateSeed && templateSeed.route === 'story') {
      setIdea(templateSeed.idea);
      if (templateSeed.genre) setGenre(templateSeed.genre);
      const hero = HERO_CHARACTERS.find((h) => h.id === templateSeed.heroId);
      if (hero) {
        setSelectedHeroId(hero.id);
        setHeroName(hero.name);
      }
      clearTemplateSeed();
    }
  }, [templateSeed, clearTemplateSeed]);

  useEffect(() => () => stopNarration(), []);

  const handleHeroPick = (hero: HeroCharacter) => {
    setSelectedHeroId(hero.id);
    setHeroName(hero.name);
    setIdea(hero.storyIdea);
    setGenre('Adventure');
  };

  const handleRandomIdea = () => {
    setIdea(pickRandomIdea(idea));
  };

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setGenerating(true);
    stopNarration();
    setSpeakingIdx(-1);

    await new Promise((r) => window.setTimeout(r, 420));

    // The story service writes the story first when it answers; any
    // failure (not set up, out of credits, network) falls back
    // silently to the built-in engine. A dropped picture seeds the
    // story: its description and character go to the brain, so the
    // story is written about that picture.
    const remote = await fetchRemoteStory({
      idea,
      ageGroup,
      storyType: genre,
      pages: chaptersCount,
      language,
      hero: heroName,
      character:
        pictureNotes?.character ||
        (() => {
          const hero = HERO_CHARACTERS.find((h) => h.id === selectedHeroId);
          return hero
            ? `${hero.character.name} (${hero.character.kind}), outfit: ${hero.character.outfit}, colours: ${hero.character.colors}, expression: ${hero.character.expression}`
            : '';
        })(),
      picture: pictureNotes?.description || '',
    });

    let generated: StoryChapter[];
    let usedProvider: string;
    let nextTitle: string;
    if (remote) {
      const chapterWord = chapterWordFor(language);
      generated = remote.pages.map((p, idx) => ({
        id: `chap-${Date.now()}-${idx + 1}`,
        number: idx + 1,
        title: `${chapterWord} ${idx + 1}: ${pageTitleFromText(p.text, idx + 1)}`,
        text: p.text,
      }));
      usedProvider = 'Story Brain';
      nextTitle = remote.title;
    } else {
      generated = generateStoryChapters({
        idea,
        ageGroup: ageGroup as AgeGroup,
        genre,
        language,
        count: chaptersCount,
        heroName,
      });
      usedProvider = 'Story Engine';
      nextTitle = `${heroName.trim() || 'Batman'} — ${genre} Tale`;
    }

    setTitle(nextTitle);
    setChapters(generated);
    setGenerating(false);

    logGenerationJob({
      type: 'story',
      title: nextTitle,
      provider: usedProvider,
      status: 'completed',
      summary: `${generated.length} chapters in ${language} (${ageGroup})`,
    });

    if (settings.autoSave) {
      persistStory(nextTitle, generated, 'completed');
    }

    pushToast({
      type: 'success',
      title: 'Story generated!',
      description: `Created ${generated.length} chapters using ${usedProvider}.`,
    });
  };

  const persistStory = (storyTitle = title, storyChapters = chapters, status: 'draft' | 'completed' = 'completed') => {
    const now = new Date().toISOString();
    const existing = projects.find((p) => p.id === projectId);
    const project: EkiddyProject = {
      id: projectId,
      type: 'story',
      title: storyTitle.trim() || `${heroName} Story`,
      idea,
      status: storyChapters.length > 0 ? status : 'draft',
      sharedToLibrary: existing?.sharedToLibrary ?? false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      ageGroup: ageGroup || undefined,
      genre,
      language,
      heroName,
      storyPictureDataUrl: storyPicture?.dataUrl,
      chapters: storyChapters,
    };
    saveProject(project);
  };

  const handleSaveClick = () => {
    persistStory(title, chapters, chapters.length > 0 ? 'completed' : 'draft');
    pushToast({ type: 'success', title: 'Story saved to My Projects' });
  };

  const handleReadAloud = () => {
    if (chapters.length === 0) return;
    if (speakingIdx >= 0) {
      stopNarration();
      setSpeakingIdx(-1);
      return;
    }
    setNarrationNote(null);
    playNarrationSequence(
      chapters.map((c) => ({ text: `${c.title}. ${c.text}`, voice: 'narrator' as const })),
      (idx) => setSpeakingIdx(idx),
      () => setSpeakingIdx(-1),
      () => setNarrationNote(NARRATION_FALLBACK_NOTE)
    );
  };

  const handleDownloadTxt = () => {
    if (chapters.length === 0) return;
    const body = [
      title,
      `Hero: ${heroName} · Genre: ${genre} · Age: ${ageGroup} · Language: ${language}`,
      '',
      ...chapters.map((c) => `${c.title}\n${c.text}\n`),
    ].join('\n');
    downloadTextFile(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`, body);
    pushToast({ type: 'success', title: 'Downloaded .txt story' });
  };

  return (
    <div className="grid-two-col">
      {/* Left Studio Controls */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <h2 className="section-title">✦ Tell it as a Story</h2>
          <span className="badge badge-success">Unlimited · No Key</span>
        </div>

        <div className="field-group">
          <div className="field-label">
            <span>Step 1 — Story idea</span>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowSuggestions((s) => !s)}
              >
                <Lightbulb size={14} />
                Ideas
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title="Random idea — tap again for another one"
                aria-label="Random idea"
                onClick={handleRandomIdea}
              >
                <Dice5 size={14} />
                Random idea
              </button>
              {voiceIdea.supported && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                  aria-label={voiceIdea.listening ? 'Stop listening' : 'Speak your idea'}
                  onClick={voiceIdea.toggle}
                >
                  {voiceIdea.listening ? <Square size={14} /> : <Mic size={14} />}
                  {voiceIdea.listening ? 'Stop' : 'Mic'}
                </button>
              )}
            </div>
          </div>
          <textarea
            className="textarea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe your child's story idea..."
          />
          {voiceIdea.listening && (
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… speak your idea, then tap Stop.</p>
          )}
          {showSuggestions && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.25rem' }}>
              {SUGGESTED_IDEAS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left', height: 'auto' }}
                  onClick={() => {
                    setIdea(item);
                    setShowSuggestions(false);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field-group">
          <PictureIdeaDropZone
            label="Or drop a picture idea"
            picture={storyPicture}
            status={storyPictureStatus}
            onReading={() => setStoryPictureStatus('reading')}
            onPictureReady={(pic, notes) => {
              setStoryPicture(pic);
              if (!notes) {
                setPictureNotes(null);
                setStoryPictureStatus('fallback');
                pushToast({
                  type: 'info',
                  title: 'Using your picture as inspiration',
                  description: 'Your story will be built around this picture.',
                });
                return;
              }
              setPictureNotes(notes);
              // Fill the idea from the picture only when the user has
              // not typed their own idea yet — a typed idea must win.
              setIdea((prev) =>
                prev.trim() === '' || prev.trim() === SUGGESTED_IDEAS[0] ? notes.idea : prev
              );
              setStoryPictureStatus('ready');
              pushToast({
                type: 'success',
                title: 'Picture understood',
                description: `Story idea filled in · style: ${notes.style}. Tap Generate when ready.`,
              });
            }}
            onReadFailed={() => setStoryPictureStatus('idle')}
            onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
            onRemove={() => {
              setStoryPicture(null);
              setPictureNotes(null);
              setStoryPictureStatus('idle');
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.75rem' }}>
          <div className="field-group">
            <label className="field-label" htmlFor="stAge">
              Age group
            </label>
            <select
              id="stAge"
              className="select"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
              style={{ color: ageGroup ? undefined : 'var(--color-text-secondary)' }}
            >
              <option value="" disabled>
                Choose age group (e.g. 5)
              </option>
              {AGE_GROUPS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="stType">
              Story type
            </label>
            <select
              id="stType"
              className="select"
              value={genre}
              onChange={(e) => setGenre(e.target.value as StoryGenre)}
            >
              {STORY_GENRES.map((g) => (
                <option key={g.genre} value={g.genre}>
                  {g.genre}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="stLang">
              Language
            </label>
            <select
              id="stLang"
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {STORY_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="stChapters">
              Chapters (3–6)
            </label>
            <input
              id="stChapters"
              type="number"
              min={3}
              max={6}
              className="input"
              value={chaptersCount}
              onChange={(e) => setChaptersCount(Math.max(3, Math.min(6, Number(e.target.value) || 5)))}
            />
          </div>
        </div>

        <HeroPicker selectedId={selectedHeroId} onPick={handleHeroPick} />

        <div className="field-group">
          <label className="field-label" htmlFor="stHero">
            Main character name
          </label>
          <input
            id="stHero"
            className="input"
            value={heroName}
            onChange={(e) => setHeroName(e.target.value)}
            placeholder="Batman"
          />
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleGenerate}
          disabled={generating || !canGenerate}
        >
          <Sparkles size={17} />
          {generating ? 'Writing chapters...' : 'Generate Story'}
        </button>
        {!canGenerate && (
          <p className="field-hint">To generate, please add {missingFields.join(' and ')}.</p>
        )}
        <p className="field-hint">No external key needed. Unlimited & auto-saved.</p>
      </section>

      {/* Right Story Output & Read-Aloud Reader */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
        <div className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.65rem' }}>
          <input
            aria-label="Story title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ flex: '1 1 220px', fontWeight: 700, fontFamily: 'var(--font-heading)' }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleSaveClick}>
              <Save size={15} />
              Save
            </button>
            <button
              type="button"
              className={`btn btn-sm ${speakingIdx >= 0 ? 'btn-secondary' : 'btn-primary'}`}
              onClick={handleReadAloud}
              disabled={chapters.length === 0}
            >
              {speakingIdx >= 0 ? <Square size={15} /> : <Volume2 size={15} />}
              {speakingIdx >= 0 ? 'Stop' : 'Read aloud'}
            </button>
            {narrationNote && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', alignSelf: 'center' }}>
                {narrationNote}
              </span>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleDownloadTxt}
              disabled={chapters.length === 0}
            >
              <Download size={15} />
              .txt
            </button>
          </div>
        </div>

        {generating ? (
          <GenerationSkeleton lines={6} withMedia={false} label="Writing chapters..." />
        ) : chapters.length === 0 ? (
          <EmptyState
            title="Your story chapters will appear here"
            description="Customize your age group, story type, and hero on the left, then click Generate Story."
            action={
              <button type="button" className="btn btn-primary" onClick={handleGenerate} disabled={!canGenerate}>
                <BookText size={16} />
                Generate Sample Story Now
              </button>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {chapters.map((ch, idx) => (
              <article
                key={ch.id}
                className="card"
                style={{
                  borderColor: speakingIdx === idx ? 'var(--color-primary)' : undefined,
                  boxShadow: speakingIdx === idx ? 'var(--shadow-md)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <input
                    aria-label={`Chapter ${ch.number} title`}
                    className="input"
                    value={ch.title}
                    onChange={(e) => {
                      const next = chapters.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item));
                      setChapters(next);
                    }}
                    style={{ fontWeight: 700, fontFamily: 'var(--font-heading)', borderColor: 'transparent', paddingLeft: 0 }}
                  />
                  {speakingIdx === idx && <span className="badge badge-primary">Reading aloud</span>}
                </div>
                <textarea
                  aria-label={`Chapter ${ch.number} text`}
                  className="textarea"
                  value={ch.text}
                  onChange={(e) => {
                    const next = chapters.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item));
                    setChapters(next);
                  }}
                  style={{ minHeight: 82 }}
                />
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
