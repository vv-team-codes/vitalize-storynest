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
  fetchNarrationAudio,
  NARRATION_FALLBACK_NOTE,
  playNarration,
  stopNarration,
  voiceForCharacter,
} from '../engines/narration';
import { generateAnimationStoryboard } from '../engines/storyEngine';
import { fetchRemoteStory, pageTitleFromText, type PictureDescription } from '../engines/storyBrain';
import { useVoiceInput } from '../engines/voiceInput';
import { extractLastFrame, joinVideoClips } from '../engines/videoJoin';
import {
  clearOtherResumes,
  clearResume,
  fingerprint,
  latestUnfinished,
  loadResume,
  saveClip,
  saveNarration,
  saveResume,
  savedUrl,
  type ResumeRecord,
} from '../engines/clipResume';
import { submitVideoClip, videoServiceErrorText, waitForVideoClip } from '../engines/videoService';
import { downscaleDataUrl, realImageErrorText, submitRealImage, waitForRealImage } from '../engines/realImage';
import { buildPagePrompt, cleanSceneText, nameFromBible, REALISTIC_STYLE } from '../engines/likenessPrompt';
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

// One short narrator line per clip, so the voice fits the clip length
// (about 2.5 words per second) and the film stays close to its length.
function shortLine(text: string): string {
  const first = (text.match(/[^.!?]+[.!?]/) || [text])[0].trim();
  const words = first.split(/\s+/).filter(Boolean);
  const max = Math.round(PHOTO_CLIP_SEC * 2.6);
  return words.length <= max ? first : `${words.slice(0, max).join(' ').replace(/[,;:]$/, '')}.`;
}

// Internal prompt-repair (user, 10 Dec 2026): if generation errors,
// retry automatically with a rewritten safe/legal prompt. Local
// rule-based only — zero API cost, never wastes credits.
function repairPrompt(prompt: string, attempt: number): string {
  if (attempt === 0) return prompt;
  let p = prompt
    .replace(/\b(kill|killing|blood|weapon|gun|knife|fight|fighting|attack|war|dead|death|scary|horror|sexy|superman|batman|spider-?man|iron man|marvel|dc comics)\b/gi, 'hero')
    .replace(/cape flowing/gi, 'heroic pose');
  p += ' Safe, family-friendly, kind and gentle action only. Everyone is safe and happy. Original character and original outfit exactly as in the first frame — no emblem, no logos, no brand names, no text.';
  if (attempt >= 2) p = 'A kind young hero in the exact outfit from the first frame gently helps people in a bright city, smiling, safe family-friendly cinematic scene. No emblem, no logos, no text.';
  return p.slice(0, 1150);
}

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
  const [ratio, setRatio] = useState<AspectRatio>('16:9');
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
    ? `The main character is the exact person in the uploaded photo dressed as ${heroStyle ? heroStyle.styleOf.replace(' style', '') : 'a young superhero'}: exactly the same face and head, hair, skin tone and age, with ${person.bodyLine}, wearing ${costume}. Same face, body, outfit and colours in every part. Ultra-realistic cinematic movie look. No logo, no watermark, no text anywhere in the video.`
    : `The main character is dressed as ${activeSample.name}, wearing ${activeSample.costume}. No logo, no watermark, no text anywhere in the video.`;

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
    const combinedIdea = `${ideaText}${templateLine}${charactersLine}`;
    // Concept picked: complete script prepared locally, free —
    // no paid credits for prompt/script preparation.
    if (selectedConcept) {
      const beats = conceptScenes(selectedConcept, count);
      const nextScenes: AnimationScene[] = beats.map((b, idx) => ({
        id: `scene-${Date.now()}-${idx + 1}`, index: idx + 1,
        title: selectedConcept.title, dialogue: b.dialogue,
        narration: b.dialogue,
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
      language: 'English',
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

  const saveAnimProject = (overrideScenes = scenes) => {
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

  // Photo film: the child exactly as in the uploaded photo, in a
  // realistic style, narrated. For each scene:
  //   1. the picture service draws a realistic still of the child from
  //      the photo (same method as the picture books),
  //   2. the video service animates that still (it is the clip's first
  //      frame, so face and clothes carry into the motion), no audio,
  //   3. the narrator reads the scene's line,
  // then the clips and the voice-over are joined into one film.
  const handlePhotoFilm = async (photo: string) => {
    const clipCount = Math.max(1, Math.min(scenes.length, Math.round(parseDurationSec() / PHOTO_CLIP_SEC)));
    const clipScenes = scenes.slice(0, clipCount);
    rvCancelRef.current = false;
    setShowVideoAsk(false);
    setRvBusy(true);
    setRvStatus('Generating your video…');
    setRvPct(0);
    setRvClipUrls([]);
    setRvJoinedUrl(null);
    setRvJoinFailed(false);

    const bible = pictureNotes?.character || '';
    const name = childName.trim() || nameFromBible(bible) || 'the child';
    const stop = (msg: string, title: string) => {
      setRvStatus(msg);
      setRvBusy(false);
      pushToast({ type: 'error', title, description: msg });
    };

    // Reuse clips that already succeeded for this exact storyboard;
    // generate ONLY the remaining ones (never waste credits).
    const resume = await openResume('photo', clipScenes, photo);
    const clipByIndex = new Map<number, string>();
    clipScenes.forEach((_, i) => {
      const u = savedUrl(resume.clips[i]);
      if (u) clipByIndex.set(i, u);
    });
    const prevClipUrl = (before: number): string | null => {
      for (let j = before - 1; j >= 0; j--) if (clipByIndex.has(j)) return clipByIndex.get(j)!;
      return null;
    };

    // Narration for every scene, fetched while the pictures are made.
    // One at a time: the narration service allows one request every
    // couple of seconds, so parallel requests were refused.
    const narrationAll = (async () => {
      const urls: (string | null)[] = [];
      for (let nIdx = 0; nIdx < clipScenes.length; nIdx++) {
        const sc = clipScenes[nIdx];
        const saved = savedUrl(resume.narration[nIdx]);
        if (saved) { urls.push(saved); continue; }
        let got: string | null = null;
        for (let attempt = 0; attempt < 3 && !got; attempt++) {
          if (attempt > 0) await new Promise((r) => window.setTimeout(r, 2500));
          const r = await fetchNarrationAudio(shortLine(sc.dialogue || sc.narration || ''), 'max');
          got = 'audioUrl' in r ? r.audioUrl : null;
        }
        if (got) void saveNarration(resume, nIdx, got);
        urls.push(got);
        await new Promise((r) => window.setTimeout(r, 2300));
      }
      return urls;
    })();

    const doneIdx: number[] = [];
    let firstStill: string | null = null;
    for (let i = 0; i < clipScenes.length; i++) {
      if (rvCancelRef.current) return stop('Film cancelled.', 'Film cancelled');
      const sc = clipScenes[i];
      if (clipByIndex.has(i)) {
        // Already generated earlier — reuse it, spend nothing.
        doneIdx.push(i);
        setRvPct(Math.round(((i + 1) / clipScenes.length) * 100));
        continue;
      }
      const base = i / clipScenes.length;
      const step = 1 / clipScenes.length;

      // 1. First frame for this clip.
      //    Scene 1: a realistic still drawn from the sent photo.
      //    Every later scene: the PREVIOUS clip's last frame, so the
      //    film is one continuous shot — the same boy, same face and
      //    the exact same shirt/costume in the same colours carry
      //    through to the end (user rule, 10 Dec 2026). Drawing a
      //    fresh still per scene is what changed his face/shirt
      //    between scenes, so that only happens now if the last
      //    frame cannot be read from the previous clip.
      setRvPct(Math.round(base * 100));
      let still: string | null = null;
      if (i > 0) {
        setRvStatus('Generating your video…');
        const prev = prevClipUrl(i);
        still = prev ? await extractLastFrame(prev, '16:9', 1280) : null;
      }
      if (!still) {
      setRvStatus('Generating your video…');
      const stillPrompt = buildPagePrompt({
        style: REALISTIC_STYLE,
        bible,
        scene: sc.visualPrompt,
        name,
        hasReference: true,
        outfit: costume,
        cinematic: true,
      });
      // Later scenes also see scene 1's picture, so the outfit and look
      // stay the same across the whole film.
      // One retry: a busy moment at the picture service shouldn't stop
      // the whole film.
      const askStill = () =>
        submitRealImage({
          prompt: `${stillPrompt} Keep the EXACT same face and head as in the reference photo, with ${person.bodyLine}. Dress that exact person in ${costume} — same costume and colours throughout, never a different shirt. Do NOT add any emblem, logo or text.${firstStill ? ' Same outfit and look as in the second reference picture.' : ''}`.slice(0, 1190),
          aspectRatio: '16:9',
          referenceImage: photo,
          extraReferences: firstStill ? [firstStill] : undefined,
        });
      let img = await askStill();
      if (!('jobId' in img) && img.error === 'unavailable') {
        await new Promise((r) => window.setTimeout(r, 4000));
        img = await askStill();
      }
      if (!('jobId' in img)) return stop(realImageErrorText(img.error), 'Picture unavailable');
      const imgDone = await waitForRealImage(img.jobId, () => undefined, () => rvCancelRef.current);
      if (!('image' in imgDone)) return stop(realImageErrorText(imgDone.error), 'Picture unavailable');
      try {
        still = await downscaleDataUrl(imgDone.image, 1280);
      } catch {
        still = imgDone.image;
      }
      if (!firstStill) firstStill = still;
      }

      // 2. Animate the still.
      setRvStatus('Generating your video…');
      setRvPct(Math.round((base + step * 0.3) * 100));
      const motionPrompt = [
        'Ultra-realistic cinematic superhero movie shot, blockbuster quality, dramatic lighting.',
        'Animate this exact picture as one continuous shot continuing from the first frame: the young hero keeps exactly the same face and head, hair, skin tone and body, and wears the EXACT same costume in the exact same colours as in the first frame for the whole clip — the costume never changes, is never recoloured and is never replaced by another outfit.',
        cleanSceneText(sc.visualPrompt),
        'Dynamic heroic action: flying, sweeping camera moves, a slow-motion hero moment, smooth realistic motion and expressions. Do NOT add any emblem, logo or new colours/accessories — the outfit stays exactly as in the first frame.',
        `The hero speaks aloud in a clear young voice with natural lip movement, saying exactly: "${sc.dialogue || 'I am here to help!'}" Other characters reply naturally where the action shows them. Sound: uplifting orchestral superhero music under the voices. No text, no logos.`,
      ].join(' ').slice(0, 1150);
      // Retry a failed clip (backend-only; user sees only %): one
      // transient render failure must not abort the whole film
      // (10 Dec 2026: stopped at scene 3). After 3 attempts, skip
      // that part and continue with the rest.
      let clipUrl: string | null = null;
      let lastErr: string | null = null;
      for (let attempt = 0; attempt < 3 && !clipUrl; attempt++) {
        if (rvCancelRef.current) return stop('Film cancelled.', 'Film cancelled');
        if (attempt > 0) await new Promise((r) => window.setTimeout(r, 4000 * attempt));
        const submitted = await submitVideoClip({
          prompt: repairPrompt(motionPrompt, attempt),
          duration: PHOTO_CLIP_SEC,
          aspectRatio: '16:9',
          withAudio: true,
          firstFrameImage: still,
          identityLock: true,
        });
        if ('error' in submitted) { lastErr = submitted.error; continue; }
        const waited = await waitForVideoClip(
          submitted.jobId,
          (pct) => setRvPct(Math.round((base + step * (0.3 + 0.7 * (pct / 100))) * 100)),
          () => rvCancelRef.current
        );
        if ('error' in waited) { lastErr = waited.error; continue; }
        clipUrl = waited.videoUrl;
      }
      if (!clipUrl) {
        if (clipByIndex.size === 0 && i === clipScenes.length - 1) return stop(videoServiceErrorText((lastErr || 'failed') as never), 'Video unavailable');
        continue;
      }
      clipByIndex.set(i, clipUrl);
      doneIdx.push(i);
      setRvClipUrls([...clipByIndex.values()]);
      // Persist immediately: a later failure/reload reuses this clip.
      await saveClip(resume, i, clipUrl, motionPrompt);
    }

    // 3. Join clips + narration into one film.
    setRvStatus('Generating your video…');
    setRvPct(97);
    const urls = [...doneIdx].sort((a, b) => a - b).map((i) => clipByIndex.get(i)!).filter(Boolean);
    if (urls.length === 0) return stop('Your video could not be generated — please try again.', 'Video unavailable');
    const narrationUrls = (await narrationAll).filter((_, idx) => doneIdx.includes(idx));
    const joined = await joinVideoClips(urls, {
      ratio: '16:9',
      quality: '720p', // matches the 720p test model
      preferredFormat: dlFormat,
      onProgress: setRvPct,
      isCancelled: () => rvCancelRef.current,
      narrationUrls,
      // Music under the narrator, then a short title card.
      clipVolume: 0.25,
      maxClipSec: PHOTO_CLIP_SEC,
      // No end title card: requested duration is exact (30s = 30s).
    });
    narrationUrls.forEach((u) => u && window.setTimeout(() => URL.revokeObjectURL(u), 60000));
    if ('error' in joined) {
      setRvJoinFailed(true);
      setRvStatus('Your video could not be finished in this browser — please try again.');
      setRvBusy(false);
      return;
    }
    if (rvJoinedUrl) URL.revokeObjectURL(rvJoinedUrl);
    setRvJoinedUrl(URL.createObjectURL(joined.blob));
    setRvJoinedExt(joined.extension);
    setRvStatus('Your video is ready!');
    setRvPct(100);
    setRvBusy(false);
    await clearResume(resume.key);
    logGenerationJob({
      type: 'animation',
      title,
      provider: 'Real Video Service',
      status: 'completed',
      summary: `${clipScenes.length} photo scenes · narrated · 16:9`,
    });
    pushToast({ type: 'success', title: 'Your film is ready!', description: 'Realistic scenes of your child with narration.' });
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
    setRatio('16:9');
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

  const handleRealVideo = async () => {
    if (rvBusy || scenes.length === 0) return;
    if (charUploadUrl) {
      await handlePhotoFilm(charUploadUrl);
      return;
    }
    const clipScenes = charUploadUrl ? scenes.slice(0, 1) : scenes.slice(0, Math.max(1, Math.round(parseDurationSec() / 8)));
    rvCancelRef.current = false;
    setShowVideoAsk(false);
    setRvBusy(true);
    setRvStatus('Generating your video…');
    setRvPct(0);
    setRvClipUrls([]);
    setRvJoinedUrl(null);
    setRvJoinFailed(false);

    const clipPrompt = (sc: AnimationScene) =>
      `${artStyle} children's animation. ${heroPromptLine} ${sc.visualPrompt} The character says aloud: "${sc.dialogue}". ${sc.narration}`.slice(0, 1150);

    // Reuse finished clips for this storyboard; generate only the rest.
    const resume = await openResume('real', clipScenes);
    const clipByIndex = new Map<number, string>();
    clipScenes.forEach((_, i) => {
      const u = savedUrl(resume.clips[i]);
      if (u) clipByIndex.set(i, u);
    });
    const prevClipUrl = (before: number): string | null => {
      for (let j = before - 1; j >= 0; j--) if (clipByIndex.has(j)) return clipByIndex.get(j)!;
      return null;
    };

    for (let i = 0; i < clipScenes.length; i++) {
      const sc = clipScenes[i];
      setRvStatus('Generating your video…');
      setRvPct(Math.round((i / clipScenes.length) * 100));
      if (clipByIndex.has(i)) continue; // already paid for — reuse
      // First frame: never a scene card (user rule, 10 Dec 2026).
      // Scene 1 is text-to-video; later scenes continue from the
      // previous clip's last frame only.
      const prev = prevClipUrl(i);
      const firstFrame = prev ? await extractLastFrame(prev, ratio) : null;
      let clipUrl: string | null = null;
      for (let attempt = 0; attempt < 3 && !clipUrl; attempt++) {
        if (attempt > 0) await new Promise((r) => window.setTimeout(r, 4000 * attempt));
        const submitted = await submitVideoClip({
          prompt: repairPrompt(clipPrompt(sc), attempt),
          duration: 8,
          aspectRatio: ratio === '1:1' ? '1:1' : ratio,
          withAudio: true,
          firstFrameImage: firstFrame,
        });
        if ('error' in submitted) continue;
        const waited = await waitForVideoClip(
          submitted.jobId,
          (pct) => setRvPct(Math.round(((i + pct / 100) / clipScenes.length) * 100)),
          () => rvCancelRef.current
        );
        if ('error' in waited) continue;
        clipUrl = waited.videoUrl;
      }
      if (!clipUrl) continue; // skip failed part, finish the rest
      clipByIndex.set(i, clipUrl);
      setRvClipUrls([...clipByIndex.values()]);
      await saveClip(resume, i, clipUrl, clipPrompt(sc));
    }

    const urls = [...clipByIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, u]) => u);
    if (urls.length === 0) { setRvStatus('Your video could not be generated — please try again.'); setRvBusy(false); return; }
    setRvStatus('Generating your video…');
    setRvPct(98);
    const joined = await joinVideoClips(urls, {
      ratio,
      quality,
      preferredFormat: dlFormat,
      onProgress: setRvPct,
      isCancelled: () => rvCancelRef.current,
      maxClipSec: 8,
    });
    if ('error' in joined) {
      setRvJoinFailed(true);
      setRvStatus('Your video could not be finished in this browser — please try again.');
      setRvBusy(false);
      pushToast({ type: 'info', title: 'Clips ready (join skipped)', description: joined.error });
      return;
    }
    if (rvJoinedUrl) URL.revokeObjectURL(rvJoinedUrl);
    const url = URL.createObjectURL(joined.blob);
    setRvJoinedUrl(url);
    setRvJoinedExt(joined.extension);
    setRvStatus('Your video is ready!');
    setRvPct(100);
    setRvBusy(false);
    await clearResume(resume.key);
    logGenerationJob({
      type: 'animation',
      title,
      provider: 'Real Video Service',
      status: 'completed',
      summary: `${clipScenes.length} clips joined · ${ratio} · ${artStyle}`,
    });
    pushToast({ type: 'success', title: 'Real video ready!', description: 'One joined film with spoken dialogue.' });
  };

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
                  { v: '30s', l: '30 seconds' },
                  { v: '1 min', l: '60 seconds' },
                  { v: '1.5 min', l: '90 seconds' },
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
                onClick={handleRealVideo}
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
                onClick={handleRealVideo}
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
