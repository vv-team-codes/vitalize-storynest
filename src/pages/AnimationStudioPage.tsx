import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Dice5,
  Download,
  Film,
  Mic,
  Pause,
  Play,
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
  drawAnimationFrame,
  getCanvasDimensions,
  playGentleMelody,
  renderAnimationVideoBlob,
} from '../engines/mediaEngine';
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
import { extractLastFrame, joinVideoClips, rasterizeSceneFrame } from '../engines/videoJoin';
import { submitVideoClip, videoServiceErrorText, waitForVideoClip } from '../engines/videoService';
import { downscaleDataUrl, realImageErrorText, submitRealImage, waitForRealImage } from '../engines/realImage';
import { buildPagePrompt, cleanSceneText, nameFromBible, REALISTIC_STYLE } from '../engines/likenessPrompt';
import { HERO_COSTUME, superheroIdea } from '../engines/superhero';
import { fillHeroText, findHeroStyle, type HeroStyle } from '../data/heroStories';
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

export const AnimationStudioPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, logGenerationJob, pushToast, settings, templateSeed, clearTemplateSeed } = useEkiddy();
  // One-shot start from the home page: 'storyboard' -> 'film' -> done.
  const [autoStep, setAutoStep] = useState<'storyboard' | 'film' | null>(null);
  // Child's first name from the home page (story + end title).
  const [childName, setChildName] = useState('');
  const [heroStyle, setHeroStyle] = useState<HeroStyle | undefined>(undefined);
  const [usePresetStory, setUsePresetStory] = useState(false);
  const costume = heroStyle?.costume || HERO_COSTUME;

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
  const [isPlaying, setIsPlaying] = useState(false);
  // Scene dialogue read aloud in the character's voice. Falls back
  // to the browser voice when the narration service is unavailable.
  const [speakingSceneIdx, setSpeakingSceneIdx] = useState<number | null>(null);
  const [narrationNote, setNarrationNote] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [renderedExt, setRenderedExt] = useState('webm');

  // Real video (moving clips with spoken dialogue, via the site's video service)
  const [rvBusy, setRvBusy] = useState(false);
  const [rvStatus, setRvStatus] = useState('');
  const [rvPct, setRvPct] = useState(0);
  const [rvClipUrls, setRvClipUrls] = useState<string[]>([]);
  const [rvJoinedUrl, setRvJoinedUrl] = useState<string | null>(null);
  const [rvJoinedExt, setRvJoinedExt] = useState('webm');
  const [rvJoinFailed, setRvJoinFailed] = useState(false);
  const rvCancelRef = useRef(false);
  // After a storyboard is created, ask before generating the video.
  const [showVideoAsk, setShowVideoAsk] = useState(false);
  // Random ideas cycle through the chosen hero's ten, one per tap.
  const randomIdeaIdxRef = useRef<Record<string, number>>({});


  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const activeSample =
    HERO_VIDEO_OPTIONS.find((c) => c.id === selectedSampleId) || HERO_VIDEO_OPTIONS[0];
  const activeCharName = activeSample.name;
  // Hero flow (3 Dec): uploaded photo + one of only four hero options.
  // The prompt must keep the uploaded person's face/likeness and dress
  // them as the selected hero in the 8-second video.
  const heroPromptLine = charUploadUrl
    ? `The main character is the child in the uploaded photo as a young superhero: exactly the same face, hair, skin tone and age, wearing ${costume}. Ultra-realistic cinematic movie look. No logo, no watermark, no text anywhere in the video.`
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

  // Live Canvas preview renderer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || scenes.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = getCanvasDimensions(ratio, '720p');
    canvas.width = width;
    canvas.height = height;

    const currentScene = scenes[activeSceneIdx] || scenes[0];
    if (!isPlaying) {
      drawAnimationFrame(ctx, width, height, currentScene, 0.25, activeCharName, uploadedImgRef.current);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = ((now - start) / 2400) % 1;
      drawAnimationFrame(ctx, width, height, currentScene, elapsed, activeCharName, uploadedImgRef.current);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scenes, activeSceneIdx, isPlaying, ratio, activeCharName]);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopNarration();
      if (renderedVideoUrl) URL.revokeObjectURL(renderedVideoUrl);
    };
  }, [renderedVideoUrl]);

  // While the preview plays, the active scene's dialogue is spoken
  // in the character's voice alongside the music bed. Switching
  // scenes while playing speaks the new scene's dialogue. Pausing
  // stops the voice.
  useEffect(() => {
    if (!isPlaying) {
      stopNarration();
      setSpeakingSceneIdx(null);
      return;
    }
    const scene = scenes[activeSceneIdx];
    if (!scene || !scene.dialogue.trim()) return;
    setNarrationNote(null);
    setSpeakingSceneIdx(activeSceneIdx);
    playNarration(scene.dialogue, voiceForCharacter(activeCharName), {
      onEnd: () => setSpeakingSceneIdx((cur) => (cur === activeSceneIdx ? null : cur)),
      onFallback: () => setNarrationNote(NARRATION_FALLBACK_NOTE),
    });
    // Speak on play / scene change only — not on every scene edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, activeSceneIdx]);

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
      setRenderedVideoUrl(null);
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
    setRenderedVideoUrl(null);
    logGenerationJob({
      type: 'animation',
      title: fallbackTitle,
      provider: 'Storyboard & Canvas Renderer',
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

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      stopNarration();
      setSpeakingSceneIdx(null);
    } else {
      setIsPlaying(true);
      stopAudioRef.current = playGentleMelody('Cheerful pop', 6000);
    }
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

  const handleRenderVideo = async () => {
    if (scenes.length === 0) return;
    setRendering(true);
    setRenderPct(0);
    try {
      const { blob, extension } = await renderAnimationVideoBlob({
        scenes,
        ratio,
        quality,
        characterName: activeCharName,
        characterImageUrl: charUploadUrl,
        preferredFormat: dlFormat,
        onProgress: setRenderPct,
      });
      if (renderedVideoUrl) URL.revokeObjectURL(renderedVideoUrl);
      const url = URL.createObjectURL(blob);
      setRenderedVideoUrl(url);
      setRenderedExt(extension);
      pushToast({
        type: 'success',
        title: `Video rendered (.${extension})!`,
        description: 'Ready to preview or download right from your browser.',
      });
    } catch {
      pushToast({ type: 'error', title: 'Browser MediaRecorder not supported here' });
    } finally {
      setRendering(false);
    }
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
    setRvStatus('Starting your film…');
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

    // Narration for every scene, fetched while the pictures are made.
    // One at a time: the narration service allows one request every
    // couple of seconds, so parallel requests were refused.
    const narrationAll = (async () => {
      const urls: (string | null)[] = [];
      for (const sc of clipScenes) {
        let got: string | null = null;
        for (let attempt = 0; attempt < 3 && !got; attempt++) {
          if (attempt > 0) await new Promise((r) => window.setTimeout(r, 2500));
          const r = await fetchNarrationAudio(shortLine(sc.narration || sc.dialogue || ''), 'narrator');
          got = 'audioUrl' in r ? r.audioUrl : null;
        }
        urls.push(got);
        await new Promise((r) => window.setTimeout(r, 2300));
      }
      return urls;
    })();

    const urls: string[] = [];
    let firstStill: string | null = null;
    for (let i = 0; i < clipScenes.length; i++) {
      if (rvCancelRef.current) return stop('Film cancelled.', 'Film cancelled');
      const sc = clipScenes[i];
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
        setRvStatus(`Scene ${i + 1} of ${clipScenes.length}: continuing from the last scene…`);
        still = await extractLastFrame(urls[i - 1], '16:9', 1280);
      }
      if (!still) {
      setRvStatus(`Scene ${i + 1} of ${clipScenes.length}: drawing your child…`);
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
          prompt: `${stillPrompt} Keep the EXACT same shirt/costume as in the reference photo — same colours, same design, never a different shirt.${firstStill ? ' Same outfit and look as in the second reference picture.' : ''}`.slice(0, 1190),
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
      setRvStatus(`Scene ${i + 1} of ${clipScenes.length}: bringing it to life…`);
      setRvPct(Math.round((base + step * 0.3) * 100));
      const motionPrompt = [
        'Ultra-realistic cinematic superhero movie shot, blockbuster quality, dramatic lighting.',
        'Animate this exact picture as one continuous shot continuing from the first frame: the young hero keeps exactly the same face, hair and skin tone, and wears the EXACT same shirt/costume in the exact same colours as in the first frame for the whole clip — his shirt never changes, is never recoloured and is never replaced by another shirt.',
        cleanSceneText(sc.visualPrompt),
        'Dynamic heroic action: flying, cape flowing in the wind, sweeping camera moves, a slow-motion hero moment, smooth realistic motion and expressions.',
        'Sound: uplifting orchestral superhero music and matching sound effects, no speech or singing. No text, no logos.',
      ].join(' ').slice(0, 1150);
      const submitted = await submitVideoClip({
        prompt: motionPrompt,
        duration: PHOTO_CLIP_SEC,
        aspectRatio: '16:9',
        withAudio: false,
        firstFrameImage: still,
        identityLock: true,
      });
      if ('error' in submitted) return stop(videoServiceErrorText(submitted.error), 'Video unavailable');
      const waited = await waitForVideoClip(
        submitted.jobId,
        (pct) => setRvPct(Math.round((base + step * (0.3 + 0.7 * (pct / 100))) * 100)),
        () => rvCancelRef.current
      );
      if ('error' in waited) return stop(videoServiceErrorText(waited.error), 'Video stopped');
      urls.push(waited.videoUrl);
      setRvClipUrls([...urls]);
    }

    // 3. Join clips + narration into one film.
    setRvStatus('Adding the narrator and joining the scenes…');
    setRvPct(97);
    const narrationUrls = await narrationAll;
    const joined = await joinVideoClips(urls, {
      ratio: '16:9',
      quality: '720p', // matches the 720p test model
      preferredFormat: dlFormat,
      onProgress: setRvPct,
      isCancelled: () => rvCancelRef.current,
      narrationUrls,
      // Music under the narrator, then a short title card.
      clipVolume: 0.35,
      endTitle: {
        title: name && name !== 'the child' ? name.toUpperCase() : (title || 'Our Little Hero').toUpperCase(),
        subtitle: name && name !== 'the child' ? (heroStyle ? `THE ${heroStyle.label.toUpperCase()}` : 'THE LITTLE SUPERHERO') : '',
        tagline: 'A little hero. A big heart.',
      },
    });
    narrationUrls.forEach((u) => u && window.setTimeout(() => URL.revokeObjectURL(u), 60000));
    if ('error' in joined) {
      setRvJoinFailed(true);
      setRvStatus('The scenes are ready, but joining did not work in this browser — they play one by one below.');
      setRvBusy(false);
      return;
    }
    if (rvJoinedUrl) URL.revokeObjectURL(rvJoinedUrl);
    setRvJoinedUrl(URL.createObjectURL(joined.blob));
    setRvJoinedExt(joined.extension);
    setRvStatus(`Done — a ${clipScenes.length * PHOTO_CLIP_SEC}s narrated film of your child.`);
    setRvPct(100);
    setRvBusy(false);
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
    setRvStatus('Starting real video…');
    setRvPct(0);
    setRvClipUrls([]);
    setRvJoinedUrl(null);
    setRvJoinFailed(false);

    const clipPrompt = (sc: AnimationScene) =>
      `${artStyle} children's animation. ${heroPromptLine} ${sc.visualPrompt} The character says aloud: "${sc.dialogue}". ${sc.narration}`.slice(0, 1150);

    const urls: string[] = [];
    for (let i = 0; i < clipScenes.length; i++) {
      const sc = clipScenes[i];
      setRvStatus(`Scene ${i + 1} of ${clipScenes.length}: requesting clip…`);
      setRvPct(Math.round((i / clipScenes.length) * 100));
      const firstFrame =
        i === 0
          ? await rasterizeSceneFrame(sc, ratio, activeCharName, uploadedImgRef.current)
          : (await extractLastFrame(urls[i - 1], ratio)) ||
            (await rasterizeSceneFrame(sc, ratio, activeCharName, uploadedImgRef.current));
      const submitted = await submitVideoClip({
        prompt: clipPrompt(sc),
        duration: 8,
        aspectRatio: ratio === '1:1' ? '1:1' : ratio,
        withAudio: true,
        firstFrameImage: firstFrame,
      });
      if ('error' in submitted) {
        setRvStatus(videoServiceErrorText(submitted.error));
        setRvBusy(false);
        pushToast({ type: 'error', title: 'Real video unavailable', description: videoServiceErrorText(submitted.error) });
        return;
      }
      setRvStatus(`Scene ${i + 1} of ${clipScenes.length}: rendering clip…`);
      const waited = await waitForVideoClip(
        submitted.jobId,
        (pct) => setRvPct(Math.round(((i + pct / 100) / clipScenes.length) * 100)),
        () => rvCancelRef.current
      );
      if ('error' in waited) {
        setRvStatus(videoServiceErrorText(waited.error));
        setRvBusy(false);
        pushToast({ type: 'error', title: 'Real video stopped', description: videoServiceErrorText(waited.error) });
        return;
      }
      urls.push(waited.videoUrl);
      setRvClipUrls([...urls]);
    }

    setRvStatus('Joining clips into one film…');
    setRvPct(98);
    const joined = await joinVideoClips(urls, {
      ratio,
      quality,
      preferredFormat: dlFormat,
      onProgress: setRvPct,
      isCancelled: () => rvCancelRef.current,
    });
    if ('error' in joined) {
      setRvJoinFailed(true);
      setRvStatus('Clips are ready, but the join did not work in this browser — they play one by one below.');
      setRvBusy(false);
      pushToast({ type: 'info', title: 'Clips ready (join skipped)', description: joined.error });
      return;
    }
    if (rvJoinedUrl) URL.revokeObjectURL(rvJoinedUrl);
    const url = URL.createObjectURL(joined.blob);
    setRvJoinedUrl(url);
    setRvJoinedExt(joined.extension);
    setRvStatus(`Done — one ${clipScenes.length * 8}s film with spoken dialogue.`);
    setRvPct(100);
    setRvBusy(false);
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
    const ideas = HERO_VIDEO_IDEAS[activeSample.id] || [];
    if (ideas.length === 0) return;
    let idx = randomIdeaIdxRef.current[activeSample.id] ?? Math.floor(Math.random() * ideas.length);
    if (ideas[idx] === prompt) idx = (idx + 1) % ideas.length;
    setPrompt(ideas[idx]);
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
                pushToast({
                  type: 'info',
                  title: 'Photo ready',
                  description: 'Now write a prompt or tap Random, then Generate Storyboard.',
                });
                return;
              }
              setPictureNotes(notes);
              // Fill the prompt from the picture only when the user
              // has not typed their own instruction yet.
              setPrompt((prev) => (prev.trim() === '' ? notes.idea : prev));
              setAnimPictureStatus('ready');
              pushToast({
                type: 'success',
                title: 'Picture understood',
                description: 'Now write a prompt or tap Random, then Generate Storyboard.',
              });
            }}
            onReadFailed={() => setAnimPictureStatus('idle')}
            onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
            onRemove={() => {
              setAnimPicture(null);
              setPictureNotes(null);
              setAnimPictureStatus('idle');
              setCharUploadUrl(undefined);
            }}
          />

          {/* 3 — Prompt box (type or speak) with Random beside it.
              Random cycles the chosen hero's ten ready-made ideas. */}
          <div className="field-group">
            <div className="field-label">
              <span>3. Video prompt — type or speak</span>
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
              onChange={(e) => setPrompt(e.target.value)}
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

          {/* 4 — Aspect ratio, duration, quality */}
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
              {scenes.length === 0 ? (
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
                  Your video preview will appear here
                </div>
              ) : (
                <canvas
                  ref={canvasRef}
                  style={{
                    width: ratio === '9:16' ? 'min(100%, 300px)' : '100%',
                    maxHeight: 420,
                    aspectRatio: ratio.replace(':', ' / '),
                  }}
                />
              )}
            </div>

            {/* Playback & Browser Render Controls */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.6rem',
              }}
            >
              <button type="button" className="btn btn-primary btn-sm" onClick={handleTogglePlay} disabled={scenes.length === 0}>
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                {isPlaying ? 'Pause Preview' : 'Play Preview + Music'}
              </button>
              {narrationNote && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                  {narrationNote}
                </span>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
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
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRenderVideo}
                  disabled={rendering || scenes.length === 0}
                >
                  <Video size={15} />
                  {rendering ? `Rendering ${renderPct}%...` : 'Render Video in Browser'}
                </button>
              </div>
            </div>

            {rendering && (
              <div style={{ width: '100%', height: 8, borderRadius: 999, background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${renderPct}%`,
                    height: '100%',
                    background: 'var(--gradient-brand)',
                    transition: 'width 120ms linear',
                  }}
                />
              </div>
            )}

            {renderedVideoUrl && (
              <div
                className="card-soft"
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  Rendered .{renderedExt} video is ready!
                </span>
                <a
                  href={renderedVideoUrl}
                  download={`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${renderedExt}`}
                  className="btn btn-primary btn-sm"
                >
                  <Download size={15} />
                  Download Video
                </a>
              </div>
            )}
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
              With a photo uploaded, this makes a narrated film of your child exactly as they look in the
              photo: each scene is drawn from the photo, brought to life as an 8-second clip, and the clips are
              joined with the narrator's voice. Keep this tab open while the film is joined. Without a photo,
              each scene becomes an 8-second clip in the hero's style. The service needs credits to run.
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
            {rvClipUrls.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {rvClipUrls.map((u, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', fontSize: '0.84rem' }}>
                    <span>Scene {i + 1} clip ready</span>
                    <a href={u} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                      <Download size={13} /> Clip {i + 1}
                    </a>
                  </div>
                ))}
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
            {rvJoinFailed && rvClipUrls.length > 0 && (
              <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                The clips above play one by one — download each clip from its link.
              </p>
            )}
          </div>

          {/* Interactive Timeline Bar */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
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
