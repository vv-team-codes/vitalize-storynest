import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import type { PictureDescription } from '../engines/storyBrain';
import { submitVideoClip, videoServiceErrorText, waitForVideoClip } from '../engines/videoService';
import { DreamJobStoryBookPage } from './DreamJobStoryBookPage';

// Storybook page placement (user, 15 Dec 2026): keep the
// drop-your-reference-picture option and the best-photo guide
// (too far / blurry / too dark, inside PictureIdeaDropZone) at the
// top, remove the old "Batman and the Starlight Lantern" studio
// section below it, and put the Dream Job Story Book flow in that
// place. There is no separate Dream Job nav option any more.

const CAREER_TO_DREAM_JOB: Record<string, string> = {
  doctor: 'doctor',
  police: 'police-officer',
  'armed-forces': 'armed-forces-officer',
  teacher: 'teacher',
  'fashion-designer': 'fashion-designer',
};

export const BookStudioPage: React.FC = () => {
  const { templateSeed, clearTemplateSeed, pushToast } = useEkiddy();

  const [ideaImage, setIdeaImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [ideaImageStatus, setIdeaImageStatus] = useState<'idle' | 'reading' | 'ready' | 'fallback'>('idle');
  const [pictureNotes, setPictureNotes] = useState<PictureDescription | null>(null);
  const [initialJobId, setInitialJobId] = useState<string | undefined>(undefined);
  const [initialChildName, setInitialChildName] = useState<string | undefined>(undefined);

  // Sample video from the dropped picture (kept with the reference
  // picture card, exactly as before).
  const [sampleVideoStatus, setSampleVideoStatus] = useState<'idle' | 'working' | 'ready' | 'error'>('idle');
  const [sampleVideoUrl, setSampleVideoUrl] = useState<string | null>(null);
  const [sampleVideoPct, setSampleVideoPct] = useState(0);
  const [sampleVideoNote, setSampleVideoNote] = useState<string | null>(null);
  const sampleVideoCancelRef = useRef(false);
  const sampleVideoRunRef = useRef(0);

  // One-shot start from the home page: photo, child name and career
  // carry into the Dream Job section below. No auto-generation —
  // the user taps Create, so no credits are spent by arriving here.
  useEffect(() => {
    if (templateSeed && templateSeed.route === 'book') {
      if (templateSeed.photo) {
        const notes = templateSeed.photoNotes || null;
        setIdeaImage(templateSeed.photo);
        setPictureNotes(notes);
        setIdeaImageStatus(notes ? 'ready' : 'fallback');
      }
      if (templateSeed.childName) setInitialChildName(templateSeed.childName);
      if (templateSeed.careerId && CAREER_TO_DREAM_JOB[templateSeed.careerId]) {
        setInitialJobId(CAREER_TO_DREAM_JOB[templateSeed.careerId]);
      }
      clearTemplateSeed();
    }
  }, [templateSeed, clearTemplateSeed]);

  const resetSampleVideo = () => {
    sampleVideoRunRef.current += 1;
    sampleVideoCancelRef.current = true;
    setSampleVideoStatus('idle');
    setSampleVideoUrl(null);
    setSampleVideoPct(0);
    setSampleVideoNote(null);
  };

  const handlePictureReading = () => {
    resetSampleVideo();
    setIdeaImageStatus('reading');
  };

  const handlePictureReady = (pic: { name: string; dataUrl: string }, notes: PictureDescription | null) => {
    setIdeaImage(pic);
    if (!notes) {
      setPictureNotes(null);
      setIdeaImageStatus('fallback');
      pushToast({
        type: 'info',
        title: 'Using your picture as inspiration',
        description: 'Your picture is the face of the dream job storybook below.',
      });
      return;
    }
    setPictureNotes(notes);
    setIdeaImageStatus('ready');
    pushToast({
      type: 'success',
      title: 'Picture understood',
      description: 'Now click the dream job below and add the child’s name.',
    });
  };

  const removeIdeaImage = () => {
    resetSampleVideo();
    setIdeaImage(null);
    setPictureNotes(null);
    setIdeaImageStatus('idle');
  };

  const handleSampleVideo = async () => {
    if (!ideaImage || sampleVideoStatus === 'working') return;
    const runId = ++sampleVideoRunRef.current;
    sampleVideoCancelRef.current = false;
    setSampleVideoStatus('working');
    setSampleVideoPct(0);
    setSampleVideoNote('Making your sample video…');
    const base =
      pictureNotes?.videoPrompt ||
      (pictureNotes ? `${pictureNotes.description} ${pictureNotes.character}` : '') ||
      "A gentle children's picture-book scene";
    const prompt = `${base} Gentle slow movement, warm light, camera drifts gently closer.`.slice(0, 1150);
    const submitted = await submitVideoClip({
      prompt,
      duration: 8,
      aspectRatio: '16:9',
      withAudio: true,
      firstFrameImage: ideaImage.dataUrl,
      identityLock: true,
    });
    if (runId !== sampleVideoRunRef.current) return;
    if ('error' in submitted) {
      setSampleVideoStatus('error');
      setSampleVideoNote(videoServiceErrorText(submitted.error));
      return;
    }
    const waited = await waitForVideoClip(
      submitted.jobId,
      (pct) => {
        if (runId === sampleVideoRunRef.current) setSampleVideoPct(pct);
      },
      () => sampleVideoCancelRef.current
    );
    if (runId !== sampleVideoRunRef.current) return;
    if ('error' in waited) {
      setSampleVideoStatus('error');
      setSampleVideoNote(videoServiceErrorText(waited.error));
      return;
    }
    setSampleVideoUrl(waited.videoUrl);
    setSampleVideoStatus('ready');
    setSampleVideoNote('Sample video ready — made from your photo.');
    pushToast({ type: 'success', title: 'Sample video ready', description: 'Made from your photo.' });
  };

  const cancelSampleVideo = () => {
    sampleVideoCancelRef.current = true;
    setSampleVideoStatus('idle');
    setSampleVideoNote(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Reference picture — drop zone at the top of the page (kept,
          with the best-photo guide inside it) */}
      <div className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <div className="field-group">
          <PictureIdeaDropZone
            label="Drop a reference picture"
            picture={ideaImage}
            status={ideaImageStatus}
            onReading={handlePictureReading}
            onPictureReady={handlePictureReady}
            onReadFailed={() => setIdeaImageStatus('idle')}
            onInvalid={(t, d) => pushToast({ type: 'error', title: t, description: d })}
            onRemove={removeIdeaImage}
          />
          {ideaImage && (
            <div style={{ marginTop: '0.6rem' }}>
              {sampleVideoStatus === 'ready' && sampleVideoUrl ? (
                <div>
                  <video
                    src={sampleVideoUrl}
                    controls
                    playsInline
                    style={{ width: '100%', borderRadius: 10, display: 'block' }}
                  />
                  <div
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      marginTop: '0.5rem',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', flex: 1 }}>{sampleVideoNote}</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleSampleVideo}>
                      Make again
                    </button>
                  </div>
                </div>
              ) : sampleVideoStatus === 'working' ? (
                <div>
                  <div style={{ fontSize: '0.85rem' }}>
                    {sampleVideoNote}
                    {sampleVideoPct > 0 ? ` ${sampleVideoPct}%` : ''}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={cancelSampleVideo}>
                    Cancel
                  </button>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSampleVideo();
                    }}
                    disabled={ideaImageStatus === 'reading'}
                  >
                    <Clapperboard size={14} /> Make a sample video from this photo
                  </button>
                  {sampleVideoStatus === 'error' && sampleVideoNote && (
                    <div style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}>{sampleVideoNote}</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dream Job Story Book — in place of the removed
          Batman/Starlight studio section below */}
      <DreamJobStoryBookPage
        embedded
        externalPhoto={ideaImage?.dataUrl}
        initialJobId={initialJobId}
        initialChildName={initialChildName}
      />
    </div>
  );
};
