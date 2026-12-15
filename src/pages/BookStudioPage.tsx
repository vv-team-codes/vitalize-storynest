import React, { useEffect, useState } from 'react';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import type { PictureDescription } from '../engines/storyBrain';
import { DreamJobStoryBookPage } from './DreamJobStoryBookPage';
import { SuperheroStoryBookPage } from './SuperheroStoryBookPage';

// Storybook page placement (user, 15 Dec 2026): keep the
// drop-your-reference-picture option and the best-photo guide
// (too far / blurry / too dark, inside PictureIdeaDropZone) at the
// top, remove the old "Batman and the Starlight Lantern" studio
// section below it, and put the Dream Job Story Book flow in that
// place. There is no separate Dream Job nav option any more.
// The sample-video-from-photo option was removed from this page
// on 15 Dec 2026 at the user's request — story
// generation only here; video generation stays in Animation Studio.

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
  const [initialJobId, setInitialJobId] = useState<string | undefined>(undefined);
  const [initialChildName, setInitialChildName] = useState<string | undefined>(undefined);
  const [pictureNotesText, setPictureNotesText] = useState<string>('');

  // One-shot start from the home page: photo, child name and career
  // carry into the Dream Job section below. No auto-generation —
  // the user taps Create, so no credits are spent by arriving here.
  useEffect(() => {
    if (templateSeed && templateSeed.route === 'book') {
      if (templateSeed.photo) {
        const notes = templateSeed.photoNotes || null;
        setIdeaImage(templateSeed.photo);
        setIdeaImageStatus(notes ? 'ready' : 'fallback');
      }
      if (templateSeed.childName) setInitialChildName(templateSeed.childName);
      if (templateSeed.careerId && CAREER_TO_DREAM_JOB[templateSeed.careerId]) {
        setInitialJobId(CAREER_TO_DREAM_JOB[templateSeed.careerId]);
      }
      clearTemplateSeed();
    }
  }, [templateSeed, clearTemplateSeed]);

  const handlePictureReading = () => {
    setIdeaImageStatus('reading');
  };

  const handlePictureReady = (pic: { name: string; dataUrl: string }, notes: PictureDescription | null) => {
    setIdeaImage(pic);
    setPictureNotesText(notes ? `${notes.description} ${notes.character}` : '');
    if (!notes) {
      setIdeaImageStatus('fallback');
      pushToast({
        type: 'info',
        title: 'Using your picture as inspiration',
        description: 'Your picture is the face of the dream job storybook below.',
      });
      return;
    }
    setIdeaImageStatus('ready');
    pushToast({
      type: 'success',
      title: 'Picture understood',
      description: 'Now click the dream job below and add the child’s name.',
    });
  };

  const removeIdeaImage = () => {
    setPictureNotesText('');
    setIdeaImage(null);
    setIdeaImageStatus('idle');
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
        </div>
      </div>

      {/* Superhero Adventure Story Book (user, 15 Dec 2026): Marvel,
          DC and Occupations dropdowns; occupations reuse Dream Job. */}
      <SuperheroStoryBookPage
        externalPhoto={ideaImage?.dataUrl}
        pictureNotesText={pictureNotesText}
        initialChildName={initialChildName}
        onOccupation={(jobId) => {
          setInitialJobId(jobId);
          document.getElementById('dream-job-story-book')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Dream Job Story Book — in place of the removed
          Batman/Starlight studio section below */}
      <div id="dream-job-story-book">
      <DreamJobStoryBookPage
        embedded
        externalPhoto={ideaImage?.dataUrl}
        initialJobId={initialJobId}
        initialChildName={initialChildName}
      />
      </div>
    </div>
  );
};
