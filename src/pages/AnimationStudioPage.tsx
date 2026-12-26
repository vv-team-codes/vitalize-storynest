import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Dice5,
  Download,
  Film,
  Mic,
  Save,
  Sparkles,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import { HERO_VIDEO_IDEAS, HERO_VIDEO_OPTIONS, STORY_GENRES } from '../data/presets';
import {
  NARRATION_FALLBACK_NOTE,
  playNarration,
  stopNarration,
  voiceForCharacter,
} from '../engines/narration';
import { generateAnimationStoryboard } from '../engines/storyEngine';
import { fetchRemoteStory, pageTitleFromText, type PictureDescription } from '../engines/storyBrain';
import { useVoiceInput } from '../engines/voiceInput';
import { runFilm, type SceneState } from '../engines/film/filmPipeline';
import { createProfile, lockStatus, type CharacterIdentityProfile } from '../engines/film/characterProfile';
import type { ShotPlan } from '../engines/film/cinematicDirector';
import type { CaptionCue } from '../engines/film/captions';
import type { QualityReport } from '../engines/film/qualityChecker';
import { FilmStudioPanel, type FilmSettings } from '../components/film/FilmStudioPanel';
import {
  clearOtherResumes,
  clearResume,
  fingerprint,
  latestUnfinished,
  loadResume,
  saveResume,
  type ResumeRecord,
} from '../engines/clipResume';
import { nameFromBible } from '../engines/likenessPrompt';
import { HERO_COSTUME, superheroIdea } from '../engines/superhero';
import { conceptsForHero, conceptPrompt, conceptScenes, type VideoConcept } from '../data/videoConcepts';
import { HERO_STYLES, fillHeroText, findHeroStyle, type HeroStyle } from '../data/heroStories';
import type {
  AnimationMotion,
  AnimationScene,
  ArtStyle,
  AspectRatio,
  EkiddyProject,
  StoryGenre,
  VideoQuality,
} from '../types/ekiddy';

// Photo films are built from short clips of this length (the testing
// video model, Mischief-1, makes 3 or 5 second clips).
const PHOTO_CLIP_SEC = 5 as const;

// Recognise the person in the uploaded photo from the existing
// picture-understanding notes (free route already used on upload):
// boy face -> boy hero body, girl face -> girl hero body, with
// age-appropriate proportions. Prompt-based fallback when the
// notes do not say: keep the exact person from the photo.
function recognisePerson(notes: PictureDescription | null): { kind: 'boy' | 'girl' | 'child'; label: string; bodyLine: string } {
  const text = `${notes?.character || ''} ${notes?.description || ''}`.toLowerCase();
  const age = text.match(/\b(\d{1,2})\s*(?:years? old|yr\b|y\/o)/)?.[1];
  const ageBit = age ? `about ${age} years old, ` : '';
  if (/\b(girl|female|daughter|she|her)\b/.test(text) && !/\b(boy|male|son|he|his)\b/.test(text)) {
    return { kind: 'girl', label: `girl${age ? `, about ${age}` : ''}`, bodyLine: `a girl hero body matching her — ${ageBit}age-appropriate girl proportions, same height and build as the person in the photo` };
  }
  if (/\b(boy|male|son|he|his)\b/.test(text)) {
    return { kind: 'boy', label: `boy${age ? `, about ${age}` : ''}`, bodyLine: `a boy hero body matching him — ${ageBit}age-appropriate boy proportions, same height and build as the person in the photo` };
  }
  return { kind: 'child', label: 'child from your photo', bodyLine: `body proportions exactly matching the child in the photo — ${ageBit}same height, build and age` };
}

export const AnimationStudioPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, logGenerationJob, pushToast, settings, templateSeed, clearTemplateSeed } = useEkiddy();
  // One-shot start from the home page: 'storyboard' -> 'film' -> done.
  const [autoStep, setAutoStep] = useState<'storyboard' | 'film' | null>(null);
  // Child's first name from the home page (story + end title).
  const [childName, setChildName] = useState('');
  const [heroStyle, setHeroStyle] = useState<HeroStyle | undefined>(undefined);
  const [usePresetStory, setUsePresetStory] = useState(false);
  const [selectedConcept, setSelectedConcept] = useState<VideoConcept | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  const [projectId, setProjectId] = useState(() => `anim-${Date.now()}`);
  // The title, topic and wish-list details are worked out by the
  // brain from the prompt — the user never fills separate fields.
  const [title, setTitle] = useState('Superman’s Rainbow Treehouse');
  const [topic, setTopic] = useState('Kindness and sharing in the Whispering Woods');
  const [wishes, setWishes] = useState('Warm golden sunset, glowing lanterns, playful bounces');
  // One free-form prompt box: the user types or speaks it, and the
  // brain reads it and understands it by itself.
  const [prompt, setPrompt] = useState('');
  const [plan, setPlan] = useState<{ title: string; topic: string; wishes: string } | null>(null);
  const [understanding, setUnderstanding] = useState(false);
  // Dropped reference picture: the brain reads it together with the
  // prompt instruction, so the story follows what the user asked
  // for that picture ("turn this into Superman", ...).
  const [animPicture, setAnimPicture] = useState<{ name: string; dataUrl: string } | null>(null);
  const [animPictureStatus, setAnimPictureStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  // Speak the prompt: the mic fills the prompt box with the spoken
  // words, exactly like typed text. Hidden when the browser has no
  // speech recognition.
  const voicePrompt = useVoiceInput((spoken) => {
    setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  // Template/theme the user picked — stored in the project, and
  // combined with the prompt at generation time.
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState(HERO_VIDEO_OPTIONS[0].id);
  const [charUploadUrl, setCharUploadUrl] = useState<string | undefined>(undefined);
  // Flow (user, 10 Dec 19:43 IST): upload face photo -> recognise
  // boy/girl + body -> choose 1 of 4 heroes -> hero-specific ideas.
  // Chosen hero dress is fitted to the recognised body; without a
  // hero choice the photo outfit stays exactly as sent.
  const person = recognisePerson(pictureNotes);
  const costume = heroStyle
    ? `${heroStyle.costume}, fitted to ${person.bodyLine}`
    : charUploadUrl
      ? 'the exact outfit already worn in the uploaded photo, unchanged — no added colours or accessories'
      : HERO_COSTUME;
  const [artStyle, setArtStyle] = useState<ArtStyle>('3D Cartoon');
  const [motion, setMotion] = useState<AnimationMotion>('Talk & smile');
  const [durationLabel, setDurationLabel] = useState('30s');
  const [ratio, setRatio] = useState<AspectRatio>('9:16');
  const [quality, setQuality] = useState<VideoQuality>('720p');
  const [dlFormat, setDlFormat] = useState<'webm' | 'mp4'>('webm');

  // No default storyboard: the preview stays empty until the user
  // generates one (user, 3 Dec 2026: nothing default in the preview).
  const [scenes, setScenes] = useState<AnimationScene[]>([]);

  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  // Scene dialogue read aloud in the character's voice. Falls back
  // to the browser voice when the narration service is unavailable.
  const [speakingSceneIdx, setSpeakingSceneIdx] = useState<number | null>(null);
  const [narrationNote, setNarrationNote] = useState<string | null>(null);

  // Real video (moving clips with spoken dialogue, via the site's video service)
  const [rvBusy, setRvBusy] = useState(false);
  const [rvStatus, setRvStatus] = useState('');
  const [rvPct, setRvPct] = useState(0);
  const [, setRvClipUrls] = useState<string[]>([]);
  const [rvJoinedUrl, setRvJoinedUrl] = useState<string | null>(null);
  const [rvJoinedExt, setRvJoinedExt] = useState('webm');
  const [, setRvJoinFailed] = useState(false);
  const rvCancelRef = useRef(false);
  // Film Studio (Dec 2026 rebuild)
  const [filmSettings, setFilmSettings] = useState<FilmSettings>({ language: 'en', styleId: '', look: 'cinematic', captions: true, showSpeaker: true, storyText: false, verifyAsr: true });
  const [sceneStates, setSceneStates] = useState<Record<number, SceneState>>({});
  const [sceneContinuity, setSceneContinuity] = useState<Record<number, string | undefined>>({});
  const [filmPlans, setFilmPlans] = useState<ShotPlan[]>([]);
  const [filmCues, setFilmCues] = useState<CaptionCue[]>([]);
  const [srtUrl, setSrtUrl] = useState<string | null>(null);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);
  // Resume/reuse (user, 10 Dec 2026): finished clips are persisted
  // and reused; only remaining clips are generated. Never waste
  // credits regenerating a clip that already succeeded.
  const resumeCheckedRef = useRef(false);
  const [pendingResume, setPendingResume] = useState<ResumeRecord | null>(null);
  // After a storyboard is created, ask before generating the video.
  const [showVideoAsk, setShowVideoAsk] = useState(false);
  // Random ideas cycle through the chosen hero's ten, one per tap.
  const randomIdeaIdxRef = useRef<Record<string, number>>({});


  const uploadedImgRef = useRef<HTMLImageElement | null>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const activeSample =
    HERO_VIDEO_OPTIONS.find((c) => c.id === selectedSampleId) || HERO_VIDEO_OPTIONS[0];
  const activeCharName = activeSample.name;
  // Hero flow (3 Dec): uploaded photo + one of only four hero options.
  // The prompt must keep the uploaded person's face/likeness and dress
  // them as the selected hero in the 8-second video.
  const heroPromptLine = charUploadUrl
    ? `The main character is the exact person in the uploaded photo dressed as ${heroStyle ? heroStyle.styleOf.replace(' style', '') : 'a young superhero'}: exactly the same face shape, eyes, nose, head, hair, skin tone and age at ANY angle (front, side profile, three-quarter view, turned head) — recognisably the same person, never a different or generic face — with ${person.bodyLine}, wearing ${costume}. Same face, body, outfit and colours in every part and every frame. ${filmSettings.look === 'cinematic' ? 'Photorealistic live-action cinematic film look, real actors and real locations.' : 'Hand-painted cartoon animated-film look.'} No logo, no watermark, no text anywhere in the video.`
    : `The main character is dressed as ${activeSample.name}, wearing ${activeSample.costume}. No logo, no watermark, no text anywhere in the video.`;

  // Persistent Character Identity Profile (one per film; hero first).
  const heroProfile: CharacterIdentityProfile | null = React.useMemo(() => {
    if (charUploadUrl) {
      return createProfile({
        name: childName.trim() || nameFromBible(pictureNotes?.character) || 'the hero',
        notes: pictureNotes,
        referenceImage: charUploadUrl,
        outfitOverride: heroStyle ? costume : undefined,
        language: filmSettings.language,
      });
    }
    return createProfile({ name: activeSample.name, notes: { character: `${activeSample.name} wearing ${activeSample.costume}` }, outfitOverride: activeSample.costume, voice: filmSettings.language === 'ta' ? 'ta_male' : voiceForCharacter(activeSample.name), language: filmSettings.language });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charUploadUrl, childName, pictureNotes, heroStyle, costume, activeSample.id, filmSettings.language]);

  useEffect(() => {
    if (editingProjectId) {
      const found = projects.find((p) => p.id === editingProjectId && p.type === 'animation');
      if (found) {
        setProjectId(found.id);
        setTitle(found.title);
        setTopic(found.idea);
        setPrompt(found.idea);
        if (found.artStyle) setArtStyle(found.artStyle);
        if (found.aspectRatio) setRatio(found.aspectRatio);
        if (found.quality) setQuality(found.quality);
        if (found.motion) setMotion(found.motion);
        if (found.sampleCharacterId) setSelectedSampleId(found.sampleCharacterId);
        if (found.genre) setSelectedTemplate(found.genre);
        if (found.template) setSelectedTemplate(found.template);
        if (found.characterUploadDataUrl) {
          setCharUploadUrl(found.characterUploadDataUrl);
          setAnimPicture({ name: 'Your picture', dataUrl: found.characterUploadDataUrl });
          setAnimPictureStatus('fallback');
        }
        if (found.scenes) setScenes(found.scenes);
      }
    }
  }, [editingProjectId, projects]);

  useEffect(() => {
    if (!charUploadUrl) {
      uploadedImgRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      uploadedImgRef.current = img;
    };
    img.src = charUploadUrl;
  }, [charUploadUrl]);

  // Live preview (user rule, 10 Dec 2026): NO scene-card placeholder
  // ever — no gradient/hills/circular-photo/caption card. While
  // generating, only a plain loading indicator; afterwards the real
  // generated video itself. (Canvas preview renderer removed.)

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopNarration();
    };
  }, []);

  const parseDurationSec = (): number => {
    // Films are 30 to 90 seconds (older saved choices map into that range).
    if (durationLabel === '15s') return 30;
    if (durationLabel === '30s') return 30;
    if (durationLabel === '1.5 min') return 90;
    if (durationLabel === '2 min') return 90;
    return 60;
  };

  // Generate the storyboard from ONE free-form prompt. The brain
  // reads the prompt — and, when a picture was dropped, the picture
  // together with the instruction — and works out the video title,
  // the topic and the wish-list details by itself. Its story pages
  // become the scenes, so the film follows what the user asked for
  // (including a transformation like "turn this into Superman").
  // Any brain failure falls back silently to the built-in
  // storyboard, which uses the prompt as-is.
  const handleGenerateStoryboard = async () => {
    const totalSec = parseDurationSec();
    const count = Math.max(1, Math.round(totalSec / (charUploadUrl ? PHOTO_CLIP_SEC : 8)));
    const perScene = Math.max(4, Math.round(totalSec / count));
    if (charUploadUrl && !heroStyle) {
      pushToast({ type: 'info', title: 'Choose your hero first', description: 'Pick Superman, Spider-Man, Iron Man or Batman, then choose an idea.' });
      return;
    }
    if (!prompt.trim() && !pictureNotes) {
      pushToast({
        type: 'info',
        title: 'Add a prompt first',
        description: 'Type or speak a prompt, or tap Random for a hero idea.',
      });
      return;
    }
    const photoHeroName = childName.trim() || nameFromBible(pictureNotes?.character) || 'the child';
    const rawIdea = prompt.trim() || pictureNotes?.idea || 'A kind adventure';
    // Photo films are superhero short films by default (safe and heroic).
    const ideaText = charUploadUrl ? superheroIdea(rawIdea, photoHeroName, costume) : rawIdea;
    const templateLine = selectedTemplate ? ` Follow the ${selectedTemplate} theme and style.` : '';
    const charactersLine = ` ${heroPromptLine}`;
    // Narration-first storytelling (user, 26 Dec 2026): the film is told
    // by a storyteller, so page 1 must state the problem and its cause,
    // page texts narrate in third person, and dialogue is only a short
    // line a character actually says — never the hero narrating himself.
    const narrationLine = ' Narration-first: page 1 text must clearly state the problem and its cause (why it happens); every page text is third-person storyteller narration that moves the story forward and may quote the hero inside the narration (for example: "Hold on!" cried the hero); dialogue holds only one short line a character truly speaks in that scene.';
    const combinedIdea = `${ideaText}${templateLine}${charactersLine}${narrationLine}`;
    // Concept picked: complete script prepared locally, free —
    // no paid credits for prompt/script preparation.
    if (selectedConcept) {
      const beats = conceptScenes(selectedConcept, count);
      const nextScenes: AnimationScene[] = beats.map((b, idx) => ({
        id: `scene-${Date.now()}-${idx + 1}`, index: idx + 1,
        title: selectedConcept.title, dialogue: b.dialogue,
        narration: '',
        visualPrompt: `${b.action}. The hero speaks aloud with clear lip movement: "${b.dialogue}" ${heroPromptLine}`,
        durationSec: perScene, motion,
        seed: (idx + 1) * 131,
      }));
      setTitle(selectedConcept.title); setTopic(selectedConcept.summary);
      setPlan({ title: selectedConcept.title, topic: selectedConcept.summary, wishes: '' });
      setScenes(nextScenes); setActiveSceneIdx(0); setRvJoinedUrl(null); setShowVideoAsk(true);
      if (settings.autoSave) saveAnimProject(nextScenes);
      pushToast({ type: 'success', title: 'Script ready!', description: 'Shall we generate the video?' });
      return;
    }
    setUnderstanding(true);
    // The hero's own hand-written story when no idea was typed.
    const presetName = photoHeroName === 'the child' ? '' : photoHeroName;
    const remote = charUploadUrl && usePresetStory && heroStyle
      ? {
          title: fillHeroText(heroStyle.story.title, presetName),
          pages: heroStyle.story.pages.map((p) => ({
            text: fillHeroText(p.text, presetName),
            imagePrompt: fillHeroText(p.scene, photoHeroName),
            videoPrompt: fillHeroText(p.motion, photoHeroName),
            dialogue: '',
          })),
        }
      : await fetchRemoteStory({
      idea: pictureNotes
        ? `${combinedIdea} The picture shows: ${pictureNotes.description} Character in the picture: ${pictureNotes.character} Apply the instruction to that character and picture.`
        : combinedIdea,
      ageGroup: '4-6',
      storyType: 'Adventure',
      pages: count,
      language: filmSettings.language === 'ta' ? 'Tamil' : 'English',
      // With a photo the child in it is the hero (no superhero name).
      hero: charUploadUrl ? photoHeroName : activeCharName,
      character: `${heroPromptLine}${pictureNotes?.character ? ` ${pictureNotes.character}` : ''}`,
      picture: pictureNotes?.description || '',
      photoHero: !!charUploadUrl,
    });
    setUnderstanding(false);
    if (remote) {
      const nextTitle = remote.title;
      const nextWishes = remote.pages[0]?.imagePrompt || '';
      setTitle(nextTitle);
      setTopic(ideaText);
      setWishes(nextWishes);
      setPlan({ title: nextTitle, topic: ideaText, wishes: nextWishes });
      const nextScenes: AnimationScene[] = remote.pages.map((p, idx) => ({
        id: `scene-${Date.now()}-${idx + 1}`,
        index: idx + 1,
        title: pageTitleFromText(p.text, idx + 1),
        dialogue: p.dialogue || '',
        narration: p.text,
        // Photo films keep the child as in the photo, so no cartoon style
        // or hero costume goes into the scene text.
        visualPrompt: (charUploadUrl
          ? `${p.imagePrompt} ${p.videoPrompt}`
          : `${artStyle}, ${heroPromptLine} Same character throughout. ${p.imagePrompt} ${p.videoPrompt}`
        ).trim(),
        durationSec: perScene,
        motion,
        seed: (idx + 1) * 131 + activeCharName.length * 17,
      }));
      setScenes(nextScenes);
      setActiveSceneIdx(0);
      setRvJoinedUrl(null);
      setShowVideoAsk(true);
      logGenerationJob({
        type: 'animation',
        title: nextTitle,
        provider: 'Story Brain',
        status: 'completed',
        summary: `${nextScenes.length} scenes · ${ratio} · ${artStyle}`,
      });
      if (settings.autoSave) saveAnimProject(nextScenes);
      pushToast({
        type: 'success',
        title: 'Storyboard ready!',
        description: `${nextScenes.length} scenes created from your prompt.`,
      });
      return;
    }
    // Brain unavailable: built-in storyboard from the prompt.
    const words = ideaText.split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
    const fallbackTitle = words ? words.charAt(0).toUpperCase() + words.slice(1) : 'My Animated Story';
    setTitle(fallbackTitle);
    setTopic(ideaText);
    setPlan({ title: fallbackTitle, topic: ideaText, wishes });
    const nextScenes = generateAnimationStoryboard({
      idea: `${combinedIdea}${pictureNotes ? ` Character: ${pictureNotes.character}.` : ''}${wishes ? `. ${wishes}` : ''}`,
      scenesCount: count,
      totalDurationSec: totalSec,
      motion,
      characterName: activeCharName,
      style: artStyle,
    });
    setScenes(nextScenes);
    setActiveSceneIdx(0);
    setRvJoinedUrl(null);
    logGenerationJob({
      type: 'animation',
      title: fallbackTitle,
      provider: 'Storyboard',
      status: 'completed',
      summary: `${nextScenes.length} scenes · ${ratio} · ${artStyle}`,
    });
    if (settings.autoSave) saveAnimProject(nextScenes);
    pushToast({ type: 'success', title: 'Storyboard ready!', description: `${nextScenes.length} scenes created.` });
  };

  // Pick a video template: the theme + starter idea fill the prompt
  // box and the choice is kept for the project.
  const handleTemplatePick = (tpl: (typeof STORY_GENRES)[number]) => {
    setPrompt(tpl.starterIdea);
    setSelectedTemplate(tpl.genre);
    setPlan(null);
    pushToast({
      type: 'success',
      title: `${tpl.genre} template chosen`,
      description: 'Prompt filled in — now tap Generate Storyboard.',
    });
  };

  const saveAnimProject = (overrideScenes = scenes, film?: EkiddyProject['film']) => {
    const now = new Date().toISOString();
    const existing = projects.find((p) => p.id === projectId);
    const proj: EkiddyProject = {
      id: projectId,
      type: 'animation',
      title: title.trim() || 'Animated Story',
      idea: topic,
      status: overrideScenes.length > 0 ? 'completed' : 'draft',
      sharedToLibrary: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      artStyle,
      genre: (selectedTemplate as StoryGenre) || existing?.genre,
      template: selectedTemplate || existing?.template,
      characterDescription: existing?.characterDescription,
      aspectRatio: ratio,
      quality,
      motion,
      sampleCharacterId: selectedSampleId,
      characterUploadDataUrl: charUploadUrl,
      scenes: overrideScenes,
      film: film || existing?.film,
    };
    saveProject(proj);
  };

  // Hear one scene's dialogue in the character's voice, with Stop.
  const handleHearScene = (idx: number) => {
    const sc = scenes[idx];
    if (!sc || !sc.dialogue.trim()) return;
    if (speakingSceneIdx === idx) {
      stopNarration();
      setSpeakingSceneIdx(null);
      return;
    }
    setNarrationNote(null);
    setSpeakingSceneIdx(idx);
    playNarration(sc.dialogue, voiceForCharacter(activeCharName), {
      onEnd: () => setSpeakingSceneIdx(null),
      onFallback: () => setNarrationNote(NARRATION_FALLBACK_NOTE),
    });
  };


  // Storyboard identity for clip reuse: same prompt + scenes + photo
  // + length = same film, so its finished clips are reused.
  const resumeKeyFor = (flow: 'photo' | 'real', clipScenes: AnimationScene[], photo?: string) =>
    fingerprint([
      flow,
      prompt.trim(),
      title,
      durationLabel,
      ratio,
      photo ? fingerprint([photo]) : '',
      ...clipScenes.map((sc) => `${sc.visualPrompt}|${sc.narration}|${sc.dialogue}`),
    ]);

  const openResume = async (
    flow: 'photo' | 'real',
    clipScenes: AnimationScene[],
    photo?: string
  ): Promise<ResumeRecord> => {
    const key = resumeKeyFor(flow, clipScenes, photo);
    await clearOtherResumes(key);
    const existing = await loadResume(key);
    const record: ResumeRecord = existing && !existing.complete
      ? { ...existing, total: clipScenes.length, scenes: clipScenes as unknown[], prompt, title, photo, durationLabel, ratio, projectId }
      : {
          key, flow, projectId, title, prompt, photo, childName,
          durationLabel, ratio, total: clipScenes.length,
          scenes: clipScenes as unknown[], clips: {}, narration: {},
          createdAt: Date.now(), updatedAt: Date.now(),
        };
    await saveResume(record);
    return record;
  };

  // One-shot start: photo, idea and length arrive from the home page;
  // then the storyboard and the film are made with no more taps.
  useEffect(() => {
    if (!templateSeed || templateSeed.route !== 'animation') return;
    if (templateSeed.photo) {
      setAnimPicture(templateSeed.photo);
      setCharUploadUrl(templateSeed.photo.dataUrl);
      setPictureNotes(templateSeed.photoNotes || null);
      setAnimPictureStatus(templateSeed.photoNotes ? 'ready' : 'fallback');
    }
    setPrompt(templateSeed.idea);
    setChildName(templateSeed.childName || '');
    const hs = findHeroStyle(templateSeed.heroStyleId);
    setHeroStyle(hs);
    setUsePresetStory(!!(hs && templateSeed.presetStory));
    setPlan(null);
    const sec = templateSeed.durationSec || 30;
    setDurationLabel(sec >= 90 ? '1.5 min' : sec >= 60 ? '1 min' : '30s');
    setRatio('9:16');
    setScenes([]);
    setProjectId(`anim-${Date.now()}`);
    if (templateSeed.autoStart && templateSeed.photo) setAutoStep('storyboard');
    if (hs && templateSeed.presetStory) setPrompt(fillHeroText(hs.story.title, templateSeed.childName || ''));
    clearTemplateSeed();
  }, [templateSeed, clearTemplateSeed]);

  useEffect(() => {
    if (autoStep === 'storyboard' && charUploadUrl && prompt.trim() && !understanding) {
      setAutoStep('film');
      void handleGenerateStoryboard();
    } else if (autoStep === 'film' && scenes.length > 0 && !understanding && !rvBusy) {
      setAutoStep(null);
      void handleRealVideo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStep, charUploadUrl, prompt, scenes, understanding, rvBusy]);


  // Auto-resume an unfinished film on return/reload (user, 10 Dec
  // 2026): restore its storyboard/photo and finish it automatically,
  // reusing every clip already generated — only the remaining clips
  // are created, so no credits are wasted.
  useEffect(() => {
    if (resumeCheckedRef.current || templateSeed) return;
    resumeCheckedRef.current = true;
    void (async () => {
      const rec = await latestUnfinished();
      if (!rec || Date.now() - rec.updatedAt > 24 * 60 * 60 * 1000) return;
      if (editingProjectId && rec.projectId !== editingProjectId) return;
      if (!Array.isArray(rec.scenes) || rec.scenes.length === 0) return;
      setProjectId(rec.projectId);
      setTitle(rec.title);
      setPrompt(rec.prompt);
      setChildName(rec.childName || '');
      setDurationLabel(rec.durationLabel);
      if (rec.ratio === '16:9' || rec.ratio === '9:16' || rec.ratio === '1:1') setRatio(rec.ratio);
      if (rec.photo) {
        setCharUploadUrl(rec.photo);
        setAnimPicture({ name: 'Your picture', dataUrl: rec.photo });
        setAnimPictureStatus('fallback');
      }
      setScenes(rec.scenes as AnimationScene[]);
      setPendingResume(rec);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!pendingResume || rvBusy || scenes.length === 0) return;
    if (pendingResume.flow === 'photo' && !charUploadUrl) return;
    setPendingResume(null);
    void handleRealVideo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingResume, scenes, charUploadUrl, rvBusy]);

  // Film pipeline (Dec 2026 rebuild): identity profile -> shot plans ->
  // continuity-linked clips -> speech with alignment -> captions ->
  // timeline render -> automatic quality report. Finished clips are
  // reused; `regenerate` redoes only the listed scenes.
  const handleRealVideo = async (regenerate?: number[]) => {
    if (rvBusy || scenes.length === 0) return;
    const clipCount = Math.max(1, Math.min(scenes.length, Math.round(parseDurationSec() / PHOTO_CLIP_SEC)));
    const clipScenes = scenes.slice(0, clipCount);
    rvCancelRef.current = false;
    setShowVideoAsk(false);
    setRvBusy(true);
    setRvStatus('Preparing your film…');
    setRvPct(0);
    setRvClipUrls([]);
    setRvJoinFailed(false);
    if (!regenerate) setQualityReport(null);
    setSceneStates(Object.fromEntries(clipScenes.map((_, i) => [i, 'pending' as SceneState])));
    const resume = await openResume(charUploadUrl ? 'photo' : 'real', clipScenes, charUploadUrl);
    const result = await runFilm({
      title,
      tagline: childName.trim() ? `Starring ${childName.trim()}` : undefined,
      storyPrompt: `${prompt} ${topic}`,
      scenes: clipScenes.map((sc, i) => ({ index: i, visual: sc.visualPrompt, line: (sc.dialogue || '').trim(), narration: (sc.narration || '').trim() })),
      profiles: heroProfile ? [heroProfile] : [],
      photo: charUploadUrl,
      ratio,
      quality,
      language: filmSettings.language,
      styleId: filmSettings.styleId || undefined,
      cinematic: filmSettings.look === 'cinematic',
      narratorMode: true,
      targetDurationSec: parseDurationSec(),
      captionStyle: { enabled: filmSettings.captions, showSpeaker: filmSettings.showSpeaker },
      storyTextEnabled: filmSettings.storyText,
      verifyWithAsr: filmSettings.verifyAsr,
      seed: 42,
      resume,
      regenerate,
      onStatus: setRvStatus,
      onProgress: setRvPct,
      onScene: (i, st, info) => {
        setSceneStates((m) => ({ ...m, [i]: st }));
        if (info?.continuity) setSceneContinuity((m) => ({ ...m, [i]: info.continuity }));
      },
      isCancelled: () => rvCancelRef.current,
    });
    if ('error' in result) {
      const cancelled = result.error === 'cancelled';
      setRvStatus(cancelled ? 'Film cancelled — finished scenes are saved and will be reused.' : result.error);
      setRvJoinFailed(!cancelled);
      setRvBusy(false);
      if (!cancelled) pushToast({ type: 'error', title: 'Film not finished', description: result.error });
      return;
    }
    if (rvJoinedUrl) URL.revokeObjectURL(rvJoinedUrl);
    setRvJoinedUrl(URL.createObjectURL(result.blob));
    setRvJoinedExt(result.extension);
    // Keep the finished film in My Creations (user, 19 Dec 2026).
    saveAnimProject(scenes, { video: result.blob, extension: result.extension, srt: result.srt, madeAt: new Date().toISOString() });
    setFilmPlans(result.plans);
    setFilmCues(result.cues);
    if (srtUrl) URL.revokeObjectURL(srtUrl);
    setSrtUrl(URL.createObjectURL(new Blob([result.srt], { type: 'application/x-subrip' })));
    setQualityReport(result.report);
    setRvStatus(result.report.passedForPublish ? 'Your film is ready!' : 'Your film is ready — the quality report found items to review.');
    setRvPct(100);
    setRvBusy(false);
    // Keep saved clips while scenes still fail, so "Fix" stays cheap.
    if (result.report.failedScenes.length === 0) await clearResume(resume.key);
    logGenerationJob({
      type: 'animation',
      title,
      provider: 'Real Video Service',
      status: 'completed',
      summary: `${clipScenes.length} scenes · ${ratio} · quality ${result.report.overall ?? '—'}/100`,
    });
    pushToast({ type: 'success', title: 'Your film is ready!', description: `Quality score ${result.report.overall ?? '—'}/100.` });
  };

  const handleRegenerateScene = (i: number) => { void handleRealVideo([i]); };

  const handleRandomIdea = () => {
    if (heroStyle) {
      const list = conceptsForHero(heroStyle.id);
      const c = list[Math.floor(Math.random() * list.length)];
      setSelectedConcept(c);
      setPrompt(conceptPrompt(c, { heroLabel: heroStyle.styleOf.replace(' style', ''), costume, bodyLine: person.bodyLine }));
      setPlan(null); setScenes([]); setShowVideoAsk(false);
      return;
    }
    const ideas = HERO_VIDEO_IDEAS[activeSample.id] || [];
    if (ideas.length === 0) return;
    let idx = randomIdeaIdxRef.current[activeSample.id] ?? Math.floor(Math.random() * ideas.length);
    if (ideas[idx] === prompt) idx = (idx + 1) % ideas.length;
    setSelectedConcept(null); setPrompt(ideas[idx]);
    randomIdeaIdxRef.current[activeSample.id] = (idx + 1) % ideas.length;
    setPlan(null);
  };

  const handleCopyPrompts = () => {
    const text = scenes.map((s) => `Scene ${s.index}: ${s.visualPrompt}`).join('\n');
    navigator.clipboard?.writeText(text);
    pushToast({ type: 'info', title: 'Copied all scene video prompts' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Top Preview & Quick Film Controls */}
      <div className="grid-two-col">
        {/* Left: Quick Video & Storyboard Setup */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="section-header">
            <h2 className="section-title">⚡ Quick Video & Storyboard</h2>
          </div>

          {/* 2 — Your photo: the face is kept and dressed as the hero */}
          <PictureIdeaDropZone
            label="1. Upload your child’s photo"
            picture={animPicture}
            status={animPictureStatus}
            onReading={() => setAnimPictureStatus('reading')}
            onPictureReady={(pic, notes) => {
              setAnimPicture(pic);
              setCharUploadUrl(pic.dataUrl);
              if (!notes) {
                setPictureNotes(null);
                setAnimPictureStatus('fallback');
                setSelectedConcept(null);
                pushToast({
                  type: 'info',
                  title: 'Photo ready',
                  description: 'Now choose your hero: Superman, Spider-Man, Iron Man or Batman.',
                });
                return;
              }
              setPictureNotes(notes);
              setSelectedConcept(null);
              setAnimPictureStatus('ready');
              pushToast({
                type: 'success',
                title: 'Picture understood',
                description: 'Face recognised. Now choose your hero.',
              });
            }}
            onReadFailed={() => setAnimPictureStatus('idle')}
            onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
            onRemove={() => {
              setAnimPicture(null);
              setPictureNotes(null);
              setAnimPictureStatus('idle');
              setCharUploadUrl(undefined);
              setHeroStyle(undefined);
              setSelectedConcept(null);
            }}
          />

          {/* 2 — Recognised person + choose 1 of 4 heroes */}
          {charUploadUrl && (
            <div className="field-group">
              <div className="field-label"><span>2. Choose your hero</span></div>
              <p className="field-hint">
                Recognised from your photo: <strong>{person.label}</strong> — the same face and head will be kept,
                with a matching {person.kind === 'child' ? 'child' : person.kind} hero body. Pick the hero dress:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.5rem' }}>
                {HERO_STYLES.map((h) => (
                  <button key={h.id} type="button" className="card card-interactive"
                    onClick={() => { setHeroStyle(h); setUsePresetStory(false); setSelectedConcept(null); setPrompt(''); setPlan(null); setScenes([]); setShowVideoAsk(false); }}
                    style={{ textAlign: 'left', padding: '0.65rem', cursor: 'pointer', border: `2px solid ${heroStyle?.id === h.id ? 'var(--color-primary)' : 'var(--color-border)'}` }}>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{h.styleOf.replace(' style', '')}</div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', margin: '0.3rem 0 0', lineHeight: 1.4 }}>{h.label} dress, fitted to the recognised body</p>
                    {heroStyle?.id === h.id && <span className="badge badge-primary">Selected</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3 — Ideas specific to the chosen hero */}
          <div className="field-group">
            <div className="field-label"><span>{charUploadUrl ? '3' : '2'}. Choose a video idea{heroStyle ? ` for ${heroStyle.styleOf.replace(' style', '')}` : ''}</span></div>
            <p className="field-hint">{charUploadUrl && !heroStyle ? 'Choose a hero first — ideas for that hero will appear here.' : 'Tap an idea — the full story script with dialogues is ready free. Then generate.'}</p>
            {(!charUploadUrl || heroStyle) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.5rem' }}>
              {conceptsForHero(heroStyle?.id).map((c) => (
                <button key={c.id} type="button" className="card card-interactive"
                  onClick={() => { setSelectedConcept(c); setPrompt(conceptPrompt(c, { heroLabel: heroStyle?.styleOf.replace(' style', ''), costume, bodyLine: person.bodyLine })); setPlan(null); setScenes([]); setShowVideoAsk(false); }}
                  style={{ textAlign: 'left', padding: '0.65rem', cursor: 'pointer', border: `2px solid ${selectedConcept?.id === c.id ? 'var(--color-primary)' : 'var(--color-border)'}` }}>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{c.emoji} {c.title}</div>
                  <p style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', margin: '0.3rem 0 0', lineHeight: 1.4 }}>{c.summary}</p>
                  {selectedConcept?.id === c.id && <span className="badge badge-primary">Selected</span>}
                </button>
              ))}
            </div>
            )}
          </div>

          {/* 4 — Prompt box (type or speak) with Random beside it.
              Random cycles the chosen hero's ten ready-made ideas. */}
          <div className="field-group">
            <div className="field-label">
              <span>{charUploadUrl ? '4' : '3'}. Video prompt — type or speak</span>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title={`Random ${activeSample.name} idea — tap again for another one`}
                  aria-label="Random idea"
                  onClick={handleRandomIdea}
                >
                  <Dice5 size={13} />
                  Random
                </button>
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
            </div>
            <textarea
              className="textarea"
              style={{ minHeight: 84 }}
              value={prompt}
              onChange={(e) => { setPrompt(e.target.value); setSelectedConcept(null); }}
              placeholder={`Describe your ${activeSample.name} video, or tap Random for an idea`}
            />
            {voicePrompt.listening && (
              <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… speak your prompt, then tap Stop.</p>
            )}
            {understanding && (
              <p style={{ fontSize: '0.85rem', margin: 0 }}>Understanding your prompt…</p>
            )}
            {plan ? (
              <div
                style={{
                  fontSize: '0.84rem',
                  background: 'var(--color-primary-soft)',
                  border: '1px solid var(--color-primary-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.6rem 0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                }}
              >
                <div>
                  <strong>Video title:</strong> {plan.title}
                </div>
                <div>
                  <strong>Topic:</strong> {plan.topic}
                </div>
                {plan.wishes && (
                  <div>
                    <strong>Details:</strong> {plan.wishes}
                  </div>
                )}
              </div>
            ) : (
              <p className="field-hint">
                Tap Generate Storyboard — the storyboard with images and dialogues is created for your hero and prompt.
              </p>
            )}
          </div>

          {/* 5 — Aspect ratio, duration, quality */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.65rem' }}>
            <div className="field-group">
              <label className="field-label" htmlFor="anRatio">
                Aspect Ratio
              </label>
              <select
                id="anRatio"
                className="select"
                value={ratio}
                onChange={(e) => setRatio(e.target.value as AspectRatio)}
              >
                <option value="16:9">16:9 (YouTube)</option>
                <option value="9:16">9:16 (Shorts)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="anDur">
                Duration
              </label>
              <select
                id="anDur"
                className="select"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
              >
                {[
                  { v: '30s', l: '30 seconds (~$2.40)' },
                  { v: '1 min', l: '60 seconds (~$4.80)' },
                  { v: '1.5 min', l: '90 seconds (~$7.20)' },
                ].map((d) => (
                  <option key={d.v} value={d.v}>
                    {d.l}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="anQuality">
                Quality
              </label>
              <select
                id="anQuality"
                className="select"
                value={quality}
                onChange={(e) => setQuality(e.target.value as VideoQuality)}
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
              </select>
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', margin: 0 }}>Video cost: ~$0.08 per second — 30s ~$2.40 · 60s ~$4.80 · 88s ~$7.04 · 90s ~$7.20. Vertical 9:16 story video with captions, like the reference.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => void handleGenerateStoryboard()}
              disabled={understanding}
            >
              <Sparkles size={16} />
              {understanding ? 'Understanding your prompt…' : 'Generate Storyboard'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                saveAnimProject();
                pushToast({ type: 'success', title: 'Animation project saved' });
              }}
            >
              <Save size={16} />
              Save
            </button>
          </div>

          {showVideoAsk && scenes.length > 0 && (
            <div
              className="card-soft"
              style={{
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.65rem',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                Storyboard ready! Shall we generate video?
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void handleRealVideo()}
                disabled={rvBusy}
              >
                <Video size={15} />
                Generate Video
              </button>
            </div>
          )}
        </section>

        {/* Right: Large Video Preview & Browser Video Renderer */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="section-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Film size={19} style={{ color: 'var(--color-primary)' }} />
                <h2 className="section-title">Live Video Preview</h2>
              </div>
            </div>

            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                background: '#141422',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 240,
              }}
            >
              {rvJoinedUrl ? (
                <video
                  ref={previewVideoRef}
                  src={rvJoinedUrl}
                  controls
                  playsInline
                  style={{ width: '100%', maxHeight: 420, aspectRatio: ratio.replace(':', ' / '), background: '#141422' }}
                />
              ) : rvBusy ? (
                <div
                  style={{
                    width: ratio === '9:16' ? 'min(100%, 300px)' : '100%',
                    maxHeight: 420,
                    aspectRatio: ratio.replace(':', ' / '),
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '1rem',
                    color: 'rgba(255, 255, 255, 0.85)',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                  }}
                >
                  <span className="ekiddy-spinner" aria-label="Loading" />
                  <span>Loading… {rvPct}%</span>
                </div>
              ) : (
                <div
                  style={{
                    width: ratio === '9:16' ? 'min(100%, 300px)' : '100%',
                    maxHeight: 420,
                    aspectRatio: ratio.replace(':', ' / '),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '1rem',
                    color: 'rgba(255, 255, 255, 0.75)',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                  }}
                >
                  Your video will appear here
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <select
                aria-label="Download format"
                className="select"
                style={{ minHeight: 38, width: 'auto' }}
                value={dlFormat}
                onChange={(e) => setDlFormat(e.target.value as 'webm' | 'mp4')}
              >
                <option value="webm">WebM (All browsers)</option>
                <option value="mp4">MP4 (Safari / Supported)</option>
              </select>
              {rvJoinedUrl && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { const v = previewVideoRef.current; if (v) { v.pause(); v.currentTime = 0; } stopNarration(); }}>
                  <Square size={13} /> Stop
                </button>
              )}
              {narrationNote && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>{narrationNote}</span>
              )}
            </div>
          </div>

          {/* Real Video — moving clips with spoken dialogue */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div className="section-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Video size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800 }}>Real Video — Moving Clips with Spoken Dialogue</h3>
              </div>
              <span className="badge badge-primary">Video Service</span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              Your complete video with spoken dialogue, exactly the length you chose. Keep this tab open while it generates.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void handleRealVideo()}
                disabled={rvBusy || scenes.length === 0}
              >
                <Video size={15} />
                {rvBusy ? 'Generating real video…' : charUploadUrl ? `Make a ${Math.round(parseDurationSec() / PHOTO_CLIP_SEC) * PHOTO_CLIP_SEC}s Film of Your Child` : 'Generate Real Video'}
              </button>
              {rvBusy && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { rvCancelRef.current = true; }}>
                  Cancel
                </button>
              )}
              {rvBusy && <span className="ekiddy-spinner" aria-label="Processing" />}
              {rvStatus && <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{rvStatus}</span>}
            </div>
            {rvBusy && (
              <div style={{ width: '100%', height: 8, borderRadius: 999, background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                <div style={{ width: `${rvPct}%`, height: '100%', background: 'var(--gradient-brand)', transition: 'width 200ms linear' }} />
              </div>
            )}
            {rvJoinedUrl && (
              <div className="card-soft" style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <video src={rvJoinedUrl} controls playsInline style={{ width: '100%', borderRadius: 'var(--radius-md)', background: '#141422' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>Joined real video is ready!</span>
                  <a
                    href={rvJoinedUrl}
                    download={`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-real.${rvJoinedExt}`}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={15} />
                    Download Joined Film
                  </a>
                </div>
              </div>
            )}
          </div>

          <FilmStudioPanel
            settings={filmSettings}
            onSettings={setFilmSettings}
            lockStatus={lockStatus(heroProfile)}
            heroName={heroProfile?.name || 'Hero'}
            heroVoice={heroProfile?.voice || 'narrator'}
            scenes={scenes.slice(0, Math.max(1, Math.min(scenes.length, Math.round(parseDurationSec() / PHOTO_CLIP_SEC)))).map((sc, i) => ({ index: i, title: sc.title }))}
            sceneStates={sceneStates}
            sceneContinuity={sceneContinuity}
            plans={filmPlans}
            report={qualityReport}
            cues={filmCues}
            srtUrl={srtUrl}
            fileBase={title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'film'}
            busy={rvBusy}
            onRegenerate={handleRegenerateScene}
          />

          {/* Timeline hidden: clips are backend-only (user, 10 Dec 2026) */}
          <div className="card" style={{ display: 'none' }}>
            <div className="section-header">
              <h3 style={{ fontSize: '0.98rem', fontWeight: 800 }}>Timeline ({scenes.length} scenes)</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyPrompts}>
                <Copy size={14} />
                Copy All Prompts
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
              {scenes.map((sc, idx) => {
                const active = idx === activeSceneIdx;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveSceneIdx(idx)}
                    style={{
                      flex: '1 0 118px',
                      padding: '0.55rem 0.65rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `2px solid ${active ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: active ? 'var(--color-primary-soft)' : 'var(--color-surface-muted)',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.78rem' }}>Scene {sc.index}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{sc.durationSec}s · {sc.motion}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Scene Storyboard Cards */}
      <section style={{ display: 'none' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Scene Storyboard & Continuity Lock</h2>
            <p className="section-subtitle">Edit dialogue, narration, or motion per scene without losing character consistency.</p>
          </div>
        </div>

        {scenes.length === 0 ? (
          <EmptyState
            title="No animation scenes yet"
            description="Generate a storyboard above to build and render your film."
          />
        ) : (
          <div className="grid-auto-cards">
            {scenes.map((sc, idx) => (
              <article
                key={sc.id}
                className="card"
                style={{
                  borderColor: idx === activeSceneIdx ? 'var(--color-primary)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="badge badge-primary">Scene {sc.index}</span>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleHearScene(idx)}
                    >
                      {speakingSceneIdx === idx ? <Square size={13} /> : <Volume2 size={13} />}
                      {speakingSceneIdx === idx ? 'Stop' : 'Hear'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setActiveSceneIdx(idx)}
                    >
                      Preview
                    </button>
                  </div>
                </div>
                <input
                  aria-label={`Scene ${sc.index} title`}
                  className="input"
                  style={{ minHeight: 38, fontWeight: 700 }}
                  value={sc.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setScenes((prev) => prev.map((item, i) => (i === idx ? { ...item, title: val } : item)));
                  }}
                />
                <input
                  aria-label={`Scene ${sc.index} dialogue`}
                  className="input"
                  style={{ minHeight: 38 }}
                  value={sc.dialogue}
                  onChange={(e) => {
                    const val = e.target.value;
                    setScenes((prev) => prev.map((item, i) => (i === idx ? { ...item, dialogue: val } : item)));
                  }}
                />
                <textarea
                  aria-label={`Scene ${sc.index} prompt`}
                  className="textarea"
                  style={{ minHeight: 68, fontSize: '0.82rem' }}
                  value={sc.visualPrompt}
                  onChange={(e) => {
                    const val = e.target.value;
                    setScenes((prev) => prev.map((item, i) => (i === idx ? { ...item, visualPrompt: val } : item)));
                  }}
                />
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Video templates — the 10 story themes, inside this tab.
          Tapping one fills the prompt above with its theme + starter
          idea; the choice is stored in the project. */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Video Templates</h2>
            <p className="section-subtitle">
              Tap a theme — it fills the prompt above, then generate your storyboard.
            </p>
          </div>
        </div>

        <div className="grid-auto-cards">
          {STORY_GENRES.map((tpl) => {
            const selected = selectedTemplate === tpl.genre;
            return (
              <button
                key={tpl.genre}
                type="button"
                className="card card-interactive"
                onClick={() => handleTemplatePick(tpl)}
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  padding: '0.85rem',
                  cursor: 'pointer',
                  border: `2px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    background: tpl.gradient,
                  }}
                >
                  <img
                    src={tpl.image}
                    alt={`${tpl.genre} storybook illustration`}
                    loading="lazy"
                    style={{
                      width: '100%',
                      aspectRatio: '16 / 9',
                      objectFit: 'cover',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.26rem 0.65rem',
                      borderRadius: 'var(--radius-pill)',
                      background: 'rgba(36, 36, 58, 0.82)',
                      color: '#FFFFFF',
                      backdropFilter: 'blur(6px)',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      border: '1px solid rgba(255, 255, 255, 0.22)',
                    }}
                  >
                    <span>{tpl.emoji}</span>
                    <span>{tpl.genre}</span>
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--color-text)' }}>
                  {tpl.tagline}
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.45 }}>
                  {tpl.starterIdea}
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
