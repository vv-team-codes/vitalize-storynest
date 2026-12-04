import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  BookText,
  ChevronLeft,
  ChevronRight,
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
import { SITE_IMAGES } from '../data/siteImages';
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

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// JSON embedded in a <script> tag must not be able to close that tag or
// break out of a JavaScript string, even when a story contains markup.
const safeJsonForScript = (value: unknown): string =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

const storyFileSlug = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'ekiddy-story';

interface PocketBookDownload {
  title: string;
  heroName: string;
  genre: string;
  ageGroup: string;
  language: string;
  chapters: StoryChapter[];
  logo: string;
}

const buildPocketBookHtml = ({ title, heroName, genre, ageGroup, language, chapters, logo }: PocketBookDownload): string => {
  const safeLogo = /^data:image\/(?:png|jpeg|jpg|webp|gif);/i.test(logo) ? logo : '';
  const bookData = {
    title,
    heroName,
    genre,
    ageGroup,
    language,
    logo: safeLogo,
    chapters: chapters.map((chapter) => ({ title: chapter.title, text: chapter.text })),
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — ekiddy pocket book</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 20px 14px;
    font-family: Georgia, 'Times New Roman', serif;
    color: #1e2a4a;
    background: radial-gradient(circle at top, #ede9fe 0, #dbeafe 48%, #fef3c7 100%);
  }
  .wrap { display: grid; justify-items: center; gap: 16px; width: 100%; }
  .book {
    width: min(92vw, 460px, 58.5dvh);
    aspect-ratio: 3 / 4;
    padding: 12px 12px 12px 22px;
    border-radius: 10px 24px 24px 10px;
    background: linear-gradient(145deg, #6d28d9, #2563eb 62%, #f59e0b);
    box-shadow: 0 24px 55px rgba(30, 42, 74, .30), inset 8px 0 18px rgba(0,0,0,.22);
  }
  .page {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: 5px 16px 16px 5px;
    background: linear-gradient(90deg, rgba(109,40,217,.16), transparent 34px), #fffaf0;
    box-shadow: inset 14px 0 24px rgba(109,40,217,.12);
  }
  .page-body {
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: clamp(20px, 6vw, 34px) clamp(20px, 6vw, 34px) clamp(18px, 5vw, 28px) clamp(28px, 7vw, 42px);
  }
  .logo { display: block; width: min(78%, 300px); max-height: 112px; object-fit: contain; margin: 0 auto; }
  .logo-small { width: 128px; max-height: 44px; margin: 0; }
  .cover, .end { align-items: center; justify-content: center; text-align: center; gap: 18px; }
  .cover h1 { margin: 0; font-size: clamp(1.75rem, 7vw, 2.55rem); line-height: 1.12; }
  .meta { margin: 0; color: #5b5f7a; font-family: Arial, sans-serif; font-size: .95rem; line-height: 1.55; }
  .chapter-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .page-label { color: #6d28d9; font-family: Arial, sans-serif; font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; }
  .chapter-title { margin: 18px 0 12px; font-size: clamp(1.3rem, 5vw, 1.75rem); line-height: 1.2; }
  .story-text { flex: 1; min-height: 0; overflow-y: auto; padding-right: 6px; font-size: clamp(1rem, 4vw, 1.12rem); line-height: 1.78; }
  .story-text p { margin: 0 0 1em; }
  .footer { padding-top: 14px; color: #777b94; font-family: Arial, sans-serif; font-size: .8rem; text-align: center; }
  .end h2 { margin: 0; font-size: clamp(2rem, 8vw, 3rem); }
  .controls { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; font-family: Arial, sans-serif; }
  button {
    border: 0; border-radius: 999px; padding: 10px 18px; cursor: pointer;
    background: #6d28d9; color: white; font: 700 .95rem Arial, sans-serif;
    box-shadow: 0 8px 20px rgba(109,40,217,.25);
  }
  button:disabled { opacity: .38; cursor: not-allowed; box-shadow: none; }
  .indicator { min-width: 92px; text-align: center; font-weight: 700; }
  .dots { display: flex; justify-content: center; gap: 7px; flex-wrap: wrap; }
  .dot { width: 10px; height: 10px; padding: 0; background: rgba(109,40,217,.28); box-shadow: none; }
  .dot.active { background: #6d28d9; transform: scale(1.25); }
  @media print { body { background: white; } .controls, .dots { display: none; } .book { box-shadow: none; } }
</style>
</head>
<body>
<main class="wrap">
  <section class="book" aria-label="Interactive ekiddy pocket book">
    <article class="page"><div id="pageBody" class="page-body"></div></article>
  </section>
  <nav class="controls" aria-label="Book pages">
    <button id="prev" type="button">← Prev</button>
    <span id="indicator" class="indicator"></span>
    <button id="next" type="button">Next →</button>
  </nav>
  <div id="dots" class="dots" aria-label="Choose a page"></div>
</main>
<script>
  const book = ${safeJsonForScript(bookData)};
  const totalPages = book.chapters.length + 2;
  let pageIndex = 0;
  const pageBody = document.getElementById('pageBody');
  const prev = document.getElementById('prev');
  const next = document.getElementById('next');
  const indicator = document.getElementById('indicator');
  const dots = document.getElementById('dots');

  function addLogo(className) {
    if (!book.logo) return;
    const img = document.createElement('img');
    img.className = className;
    img.src = book.logo;
    img.alt = 'ekiddy';
    pageBody.appendChild(img);
  }
  function addText(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    pageBody.appendChild(el);
    return el;
  }
  function render() {
    pageBody.replaceChildren();
    pageBody.className = 'page-body' + (pageIndex === 0 ? ' cover' : pageIndex === totalPages - 1 ? ' end' : '');
    if (pageIndex === 0) {
      addLogo('logo');
      addText('h1', '', book.title);
      const details = [book.heroName, book.genre, book.ageGroup ? 'Age ' + book.ageGroup : '', book.language].filter(Boolean).join(' · ');
      addText('p', 'meta', details);
      addText('p', 'meta', 'Tap Next to start reading');
    } else if (pageIndex === totalPages - 1) {
      addLogo('logo');
      addText('h2', '', 'The End');
      addText('p', 'meta', book.title);
    } else {
      const chapter = book.chapters[pageIndex - 1];
      const head = document.createElement('div');
      head.className = 'chapter-head';
      if (book.logo) {
        const img = document.createElement('img');
        img.className = 'logo logo-small';
        img.src = book.logo;
        img.alt = 'ekiddy';
        head.appendChild(img);
      }
      const label = document.createElement('span');
      label.className = 'page-label';
      label.textContent = 'Page ' + pageIndex + ' of ' + (totalPages - 2);
      head.appendChild(label);
      pageBody.appendChild(head);
      addText('h2', 'chapter-title', chapter.title);
      const textBox = document.createElement('div');
      textBox.className = 'story-text';
      chapter.text.split(/\\n{2,}/).forEach((paragraph) => {
        const p = document.createElement('p');
        p.textContent = paragraph;
        textBox.appendChild(p);
      });
      pageBody.appendChild(textBox);
      addText('div', 'footer', 'ekiddy · ' + pageIndex);
    }
    indicator.textContent = 'Page ' + (pageIndex + 1) + ' of ' + totalPages;
    prev.disabled = pageIndex === 0;
    next.disabled = pageIndex === totalPages - 1;
    dots.replaceChildren();
    for (let i = 0; i < totalPages; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot' + (i === pageIndex ? ' active' : '');
      dot.setAttribute('aria-label', 'Go to page ' + (i + 1));
      dot.addEventListener('click', () => { pageIndex = i; render(); });
      dots.appendChild(dot);
    }
  }
  prev.addEventListener('click', () => { pageIndex = Math.max(0, pageIndex - 1); render(); });
  next.addEventListener('click', () => { pageIndex = Math.min(totalPages - 1, pageIndex + 1); render(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') prev.click();
    if (event.key === 'ArrowRight') next.click();
    if (event.key === 'Home') { pageIndex = 0; render(); }
    if (event.key === 'End') { pageIndex = totalPages - 1; render(); }
  });
  let touchX = null;
  document.addEventListener('touchstart', (event) => { touchX = event.changedTouches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    if (dx < -45) next.click();
    if (dx > 45) prev.click();
    touchX = null;
  }, { passive: true });
  render();
</script>
</body>
</html>`;
};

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
  // Pocket-book position: 0 is the cover, 1..n are chapters, and
  // n + 1 is the end page.
  const [bookPageIdx, setBookPageIdx] = useState(0);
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
        setBookPageIdx(0);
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

  useEffect(() => {
    setBookPageIdx((idx) => Math.max(0, Math.min(idx, chapters.length + 1)));
  }, [chapters.length]);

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
    setBookPageIdx(0);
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
      (idx) => {
        setSpeakingIdx(idx);
        if (idx >= 0) setBookPageIdx(idx + 1);
      },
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
    downloadTextFile(`${storyFileSlug(title)}.txt`, body);
    pushToast({ type: 'success', title: 'Downloaded .txt story' });
  };

  const handleDownloadBook = () => {
    if (chapters.length === 0) return;
    const html = buildPocketBookHtml({
      title,
      heroName,
      genre,
      ageGroup,
      language,
      chapters,
      logo: SITE_IMAGES['logo-ekiddy'] || '',
    });
    downloadTextFile(`${storyFileSlug(title)}-pocket-book.html`, html, 'text/html;charset=utf-8');
    pushToast({
      type: 'success',
      title: 'Downloaded interactive pocket book',
      description: 'Open the HTML file to flip through the story pages.',
    });
  };

  const totalBookPages = chapters.length + 2;
  const currentChapter = bookPageIdx >= 1 && bookPageIdx <= chapters.length ? chapters[bookPageIdx - 1] : null;
  const currentChapterIdx = currentChapter ? bookPageIdx - 1 : -1;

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
              className="btn btn-primary btn-sm"
              onClick={handleDownloadBook}
              disabled={chapters.length === 0}
            >
              <BookOpen size={15} />
              Download Book
            </button>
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
          <div style={{ display: 'grid', justifyItems: 'center', gap: '0.9rem' }}>
            <div
              role="region"
              aria-label="Interactive ekiddy pocket book. Use the previous and next buttons, page dots, or arrow keys."
              tabIndex={0}
              onKeyDown={(e) => {
                const target = e.target as HTMLElement;
                if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
                if (e.key === 'ArrowLeft') setBookPageIdx((idx) => Math.max(0, idx - 1));
                if (e.key === 'ArrowRight') setBookPageIdx((idx) => Math.min(totalBookPages - 1, idx + 1));
                if (e.key === 'Home') setBookPageIdx(0);
                if (e.key === 'End') setBookPageIdx(totalBookPages - 1);
              }}
              style={{
                width: 'min(100%, 460px, 58.5dvh)',
                aspectRatio: '3 / 4',
                padding: '12px 12px 12px 22px',
                borderRadius: '10px 24px 24px 10px',
                background: 'linear-gradient(145deg, #6d28d9, #2563eb 62%, #f59e0b)',
                boxShadow: '0 24px 55px rgba(30, 42, 74, 0.30), inset 8px 0 18px rgba(0, 0, 0, 0.22)',
                outlineOffset: 4,
              }}
            >
              <article
                style={{
                  position: 'relative',
                  height: '100%',
                  overflow: 'hidden',
                  borderRadius: '5px 16px 16px 5px',
                  background: '#fffaf0',
                  color: '#1e2a4a',
                  boxShadow: 'inset 14px 0 24px rgba(109, 40, 217, 0.12)',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '0 auto 0 0',
                    width: 34,
                    background: 'linear-gradient(90deg, rgba(109, 40, 217, 0.18), transparent)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: 'clamp(1.25rem, 6vw, 2.1rem) clamp(1.25rem, 6vw, 2.1rem) clamp(1.1rem, 5vw, 1.75rem) clamp(1.75rem, 7vw, 2.6rem)',
                  }}
                >
                  {bookPageIdx === 0 ? (
                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '1.1rem',
                        textAlign: 'center',
                      }}
                    >
                      <img
                        src={SITE_IMAGES['logo-ekiddy']}
                        alt="ekiddy"
                        style={{ width: 'min(82%, 310px)', maxHeight: 118, objectFit: 'contain' }}
                      />
                      <h3
                        style={{
                          margin: 0,
                          color: '#1e2a4a',
                          fontFamily: 'Georgia, serif',
                          fontSize: 'clamp(1.75rem, 7vw, 2.55rem)',
                          lineHeight: 1.12,
                        }}
                      >
                        {title}
                      </h3>
                      <p style={{ margin: 0, color: '#5b5f7a', lineHeight: 1.55 }}>
                        {[heroName, genre, ageGroup ? `Age ${ageGroup}` : '', language].filter(Boolean).join(' · ')}
                      </p>
                      <span className="badge badge-primary">Tap Next to start reading</span>
                    </div>
                  ) : currentChapter ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                        <img
                          src={SITE_IMAGES['logo-ekiddy']}
                          alt="ekiddy"
                          style={{ width: 128, maxHeight: 44, objectFit: 'contain' }}
                        />
                        {speakingIdx === currentChapterIdx ? (
                          <span className="badge badge-primary">Reading aloud</span>
                        ) : (
                          <span
                            style={{
                              color: '#6d28d9',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Page {bookPageIdx} of {chapters.length}
                          </span>
                        )}
                      </div>
                      <input
                        aria-label={`Chapter ${currentChapter.number} title`}
                        className="input"
                        value={currentChapter.title}
                        onChange={(e) => {
                          const next = chapters.map((item, i) =>
                            i === currentChapterIdx ? { ...item, title: e.target.value } : item
                          );
                          setChapters(next);
                        }}
                        style={{
                          marginTop: '1rem',
                          padding: '0.35rem 0',
                          borderColor: 'transparent',
                          background: 'transparent',
                          color: '#1e2a4a',
                          fontFamily: 'Georgia, serif',
                          fontSize: 'clamp(1.3rem, 5vw, 1.75rem)',
                          fontWeight: 700,
                          lineHeight: 1.2,
                        }}
                      />
                      <textarea
                        aria-label={`Chapter ${currentChapter.number} text`}
                        className="textarea"
                        value={currentChapter.text}
                        onChange={(e) => {
                          const next = chapters.map((item, i) =>
                            i === currentChapterIdx ? { ...item, text: e.target.value } : item
                          );
                          setChapters(next);
                        }}
                        style={{
                          flex: 1,
                          minHeight: 0,
                          width: '100%',
                          marginTop: '0.65rem',
                          padding: '0.25rem 0.4rem 0.25rem 0',
                          overflowY: 'auto',
                          resize: 'none',
                          borderColor: 'transparent',
                          background: 'transparent',
                          color: '#1e2a4a',
                          fontFamily: 'Georgia, serif',
                          fontSize: 'clamp(1rem, 4vw, 1.12rem)',
                          lineHeight: 1.78,
                        }}
                      />
                      <div style={{ paddingTop: '0.85rem', color: '#777b94', fontSize: '0.8rem', textAlign: 'center' }}>
                        ekiddy · {bookPageIdx}
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '1.1rem',
                        textAlign: 'center',
                      }}
                    >
                      <img
                        src={SITE_IMAGES['logo-ekiddy']}
                        alt="ekiddy"
                        style={{ width: 'min(82%, 310px)', maxHeight: 118, objectFit: 'contain' }}
                      />
                      <h3
                        style={{
                          margin: 0,
                          color: '#1e2a4a',
                          fontFamily: 'Georgia, serif',
                          fontSize: 'clamp(2rem, 8vw, 3rem)',
                        }}
                      >
                        The End
                      </h3>
                      <p style={{ margin: 0, color: '#5b5f7a', lineHeight: 1.55 }}>{title}</p>
                      <button type="button" className="btn btn-primary" onClick={handleDownloadBook}>
                        <BookOpen size={16} />
                        Download Book
                      </button>
                    </div>
                  )}
                </div>
              </article>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setBookPageIdx((idx) => Math.max(0, idx - 1))}
                disabled={bookPageIdx === 0}
              >
                <ChevronLeft size={16} />
                Prev
              </button>
              <span aria-live="polite" style={{ minWidth: 92, textAlign: 'center', fontWeight: 700 }}>
                Page {bookPageIdx + 1} of {totalBookPages}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setBookPageIdx((idx) => Math.min(totalBookPages - 1, idx + 1))}
                disabled={bookPageIdx >= totalBookPages - 1}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap' }} aria-label="Choose a book page">
              {Array.from({ length: totalBookPages }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Go to page ${idx + 1}`}
                  aria-current={idx === bookPageIdx ? 'page' : undefined}
                  onClick={() => setBookPageIdx(idx)}
                  style={{
                    width: 10,
                    height: 10,
                    padding: 0,
                    border: 0,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    background: idx === bookPageIdx ? '#6d28d9' : 'rgba(109, 40, 217, 0.28)',
                    transform: idx === bookPageIdx ? 'scale(1.25)' : undefined,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
