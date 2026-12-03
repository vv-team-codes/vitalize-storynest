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
import { ANIMATION_MOTIONS, ART_STYLES, HERO_VIDEO_OPTIONS, STORY_GENRES, pickRandomIdea } from '../data/presets';
import { generateIllustrationSvg } from '../engines/illustrationEngine';
import {
  drawAnimationFrame,
  getCanvasDimensions,
  playGentleMelody,
  renderAnimationVideoBlob,
} from '../engines/mediaEngine';
import {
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
import type {
  AnimationMotion,
  AnimationScene,
  ArtStyle,
  AspectRatio,
  EkiddyProject,
  StoryGenre,
  VideoQuality,
} from '../types/ekiddy';

export const AnimationStudioPage: React.FC = () => {
  const { projects, editingProjectId, saveProject, logGenerationJob, pushToast, settings } = useEkiddy();

  const [projectId, setProjectId] = useState(() => `anim-${Date.now()}`);
  // The title, topic and wish-list details are worked out by the
  // brain from the prompt — the user never fills separate fields.
  const [title, setTitle] = useState('Max & Pip’s Rainbow Treehouse');
  const [topic, setTopic] = useState('Kindness and sharing in the Whispering Woods');
  const [wishes, setWishes] = useState('Warm golden sunset, glowing lanterns, playful bounces');
  // One free-form prompt box: the user types or speaks it, and the
  // brain reads it and understands it by itself.
  const DEFAULT_ANIM_PROMPT = 'Kindness and sharing in the Whispering Woods';
  const [prompt, setPrompt] = useState(DEFAULT_ANIM_PROMPT);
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
  // What characters the user wants, typed or spoken. After a template
  // is picked the flow asks for this, with the mic open to speak it.
  const [characterDescription, setCharacterDescription] = useState('');
  const charDescRef = useRef<HTMLDivElement | null>(null);
  const voiceCharacter = useVoiceInput((spoken) => {
    setCharacterDescription((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });
  const [selectedSampleId, setSelectedSampleId] = useState(HERO_VIDEO_OPTIONS[0].id);
  const [charUploadUrl, setCharUploadUrl] = useState<string | undefined>(undefined);
  const [artStyle, setArtStyle] = useState<ArtStyle>('3D Cartoon');
  const [motion, setMotion] = useState<AnimationMotion>('Talk & smile');
  const [scenesCount, setScenesCount] = useState(6);
  const [oneMinFilm, setOneMinFilm] = useState(true);
  const [durationLabel, setDurationLabel] = useState('1 min');
  const [ratio, setRatio] = useState<AspectRatio>('16:9');
  const [quality, setQuality] = useState<VideoQuality>('720p');
  const [dlFormat, setDlFormat] = useState<'webm' | 'mp4'>('webm');

  const [scenes, setScenes] = useState<AnimationScene[]>(() =>
    generateAnimationStoryboard({
      idea: 'Kindness and sharing in the Whispering Woods',
      scenesCount: 6,
      totalDurationSec: 60,
      motion: 'Talk & smile',
      characterName: 'Max',
      style: '3D Cartoon',
    })
  );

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
    ? `Keep the exact same face, likeness, age and identity of the person in the uploaded picture. Dress that same person as ${activeSample.name}, wearing ${activeSample.costume}. Do not change their face. No logo, no watermark, no text anywhere in the video.`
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
        if (found.characterDescription) setCharacterDescription(found.characterDescription);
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
    if (oneMinFilm) return 60;
    if (durationLabel === '15s') return 15;
    if (durationLabel === '30s') return 30;
    if (durationLabel === '1.5 min') return 90;
    if (durationLabel === '2 min') return 120;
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
    const count = oneMinFilm ? 6 : scenesCount;
    const totalSec = parseDurationSec();
    const perScene = Math.max(4, Math.round(totalSec / count));
    const ideaText = prompt.trim() || 'A kind adventure in the Whispering Woods';
    // The final video is built from all three together: the user's
    // own story (prompt), their creativity (character description)
    // and the selected template's theme.
    const templateLine = selectedTemplate ? ` Follow the ${selectedTemplate} theme and style.` : '';
    const charactersLine = ` ${heroPromptLine}${characterDescription.trim() ? ` Characters the user wants: ${characterDescription.trim()}.` : ''}`;
    const combinedIdea = `${ideaText}${templateLine}${charactersLine}`;
    setUnderstanding(true);
    const remote = await fetchRemoteStory({
      idea: pictureNotes
        ? `${combinedIdea} The picture shows: ${pictureNotes.description} Character in the picture: ${pictureNotes.character} Apply the instruction to that character and picture.`
        : combinedIdea,
      ageGroup: '4-6',
      storyType: 'Adventure',
      pages: count,
      language: 'English',
      hero: activeCharName,
      character: `${heroPromptLine}${pictureNotes?.character ? ` ${pictureNotes.character}` : ''}`,
      picture: pictureNotes?.description || '',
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
        visualPrompt: `${artStyle}, ${heroPromptLine} Same character throughout. ${p.imagePrompt} ${p.videoPrompt}`.trim(),
        durationSec: perScene,
        motion,
        seed: (idx + 1) * 131 + activeCharName.length * 17,
      }));
      setScenes(nextScenes);
      setActiveSceneIdx(0);
      setRenderedVideoUrl(null);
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
  // box, the choice is kept for the project, and the flow moves to
  // the characters — the user describes them by speaking or typing.
  const handleTemplatePick = (tpl: (typeof STORY_GENRES)[number]) => {
    setPrompt(tpl.starterIdea);
    setSelectedTemplate(tpl.genre);
    setPlan(null);
    pushToast({
      type: 'success',
      title: `${tpl.genre} template chosen`,
      description: 'Prompt filled in — now describe your characters below, then tap Generate Storyboard.',
    });
    charDescRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      characterDescription: characterDescription.trim() || existing?.characterDescription,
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

  const handleRealVideo = async () => {
    if (rvBusy || scenes.length === 0) return;
    const clipScenes = charUploadUrl ? scenes.slice(0, 1) : scenes.slice(0, 8);
    rvCancelRef.current = false;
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

          {/* 1 — One free-form prompt box (type or speak). The brain
              works out the title, topic and wish-list details. */}
          <div className="field-group">
            <div className="field-label">
              <span>Video prompt — type or speak</span>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title="Random idea — tap again for another one"
                  aria-label="Random idea"
                  onClick={() => setPrompt(pickRandomIdea(prompt))}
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
              placeholder="Describe your video — e.g. Max and Pip find a singing waterfall, or turn this picture into Superman"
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
                Tap Generate Storyboard — the brain will work out the video title and topic from your prompt.
              </p>
            )}
          </div>

          {/* 2 — Characters: picture + name at a glance, plus your own */}
          <div className="field-group">
            <PictureIdeaDropZone
              label="1. Upload your photo — your face is kept"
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
                    description: 'Now choose one hero below — your face will be kept and dressed as that hero.',
                  });
                  return;
                }
                setPictureNotes(notes);
                // Fill the prompt from the picture only when the user
                // has not typed their own instruction yet — a typed
                // instruction ("turn this into Superman") must win.
                setPrompt((prev) =>
                  prev.trim() === '' || prev.trim() === DEFAULT_ANIM_PROMPT ? notes.idea : prev
                );
                setAnimPictureStatus('ready');
                pushToast({
                  type: 'success',
                  title: 'Picture understood',
                  description: 'Now choose one hero below, then tap Generate Storyboard.',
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
            <div className="field-label">
              <span>2. Choose your hero — only 4 options</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
              {HERO_VIDEO_OPTIONS.map((sc) => {
                const selected = selectedSampleId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSampleId(sc.id)}
                    style={{
                      padding: '0.45rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: selected ? 'var(--color-primary-soft)' : 'var(--color-surface)',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                      alignItems: 'center',
                    }}
                  >
                    <img
                      src={generateIllustrationSvg({
                        prompt: `${sc.name}, wearing ${sc.costume}`,
                        style: artStyle,
                        seed: sc.id.length * 37 + sc.name.length * 11,
                        label: sc.name,
                      })}
                      alt={sc.name}
                      style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>{sc.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{sc.role}</div>
                  </button>
                );
              })}
            </div>
            <div ref={charDescRef} style={{ marginTop: '0.6rem' }}>
              <div className="field-label">
                <span>Describe your characters</span>
                {voiceCharacter.supported && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title={voiceCharacter.listening ? 'Stop listening' : 'Speak your characters'}
                    aria-label={voiceCharacter.listening ? 'Stop listening' : 'Speak your characters'}
                    onClick={voiceCharacter.toggle}
                  >
                    {voiceCharacter.listening ? <Square size={13} /> : <Mic size={13} />}
                    {voiceCharacter.listening ? 'Stop' : 'Mic'}
                  </button>
                )}
              </div>
              <textarea
                className="textarea"
                style={{ minHeight: 56 }}
                value={characterDescription}
                onChange={(e) => setCharacterDescription(e.target.value)}
                placeholder="e.g. Max is a brave little fox with a red scarf; Pip is a tiny blue bird who loves jokes"
              />
              {voiceCharacter.listening && (
                <p style={{ fontSize: '0.85rem', margin: 0 }}>Listening… describe your characters, then tap Stop.</p>
              )}
              {selectedTemplate && (
                <p style={{ fontSize: '0.85rem', margin: 0 }}>
                  Template: <strong>{selectedTemplate}</strong> — the video will follow this theme, your story and
                  these characters together.
                </p>
              )}
            </div>
          </div>

          {/* 3 — Style: dropdown below the picture area */}
          <div className="field-group">
            <label className="field-label" htmlFor="anStyle">
              Style
            </label>
            <select
              id="anStyle"
              className="select"
              value={artStyle}
              onChange={(e) => setArtStyle(e.target.value as ArtStyle)}
            >
              {ART_STYLES.map((st) => (
                <option key={st.style} value={st.style}>
                  {st.style}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.65rem' }}>
            <div className="field-group">
              <label className="field-label" htmlFor="qvAnimSel">
                Animation
              </label>
              <select
                id="qvAnimSel"
                className="select"
                value={motion}
                onChange={(e) => setMotion(e.target.value as AnimationMotion)}
              >
                {ANIMATION_MOTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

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
                onChange={(e) => {
                  setDurationLabel(e.target.value);
                  setOneMinFilm(e.target.value === '1 min');
                }}
              >
                {['15s', '30s', '1 min', '1.5 min', '2 min'].map((d) => (
                  <option key={d} value={d}>
                    {d}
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

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.86rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={oneMinFilm}
              onChange={(e) => {
                setOneMinFilm(e.target.checked);
                if (e.target.checked) setScenesCount(6);
              }}
            />
            🎬 1-Minute Film — 6 scenes × 10 seconds each
          </label>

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
              <canvas
                ref={canvasRef}
                style={{
                  width: ratio === '9:16' ? 'min(100%, 300px)' : '100%',
                  maxHeight: 420,
                  aspectRatio: ratio.replace(':', ' / '),
                }}
              />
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
              <button type="button" className="btn btn-primary btn-sm" onClick={handleTogglePlay}>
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
              With your photo uploaded, this makes one 8-second video: your face is kept, dressed as the hero
              you chose above. Without a photo, each scene becomes an 8-second clip and they are joined into
              one film. The service needs credits to run.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleRealVideo}
                disabled={rvBusy || scenes.length === 0}
              >
                <Video size={15} />
                {rvBusy ? 'Generating real video…' : charUploadUrl ? `Generate 8-Second ${activeSample.name} Video` : 'Generate Real Video'}
              </button>
              {rvBusy && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { rvCancelRef.current = true; }}>
                  Cancel
                </button>
              )}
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
              Tap a theme — it fills the prompt above, then describe your characters and generate.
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
