import React, { useEffect, useState } from 'react';
import { PictureIdeaDropZone } from '../components/common/PictureIdeaDropZone';
import { useEkiddy } from '../context/EkiddyContext';
import type { PictureDescription } from '../engines/storyBrain';
import { SuperheroStoryBookPage } from './SuperheroStoryBookPage';
import { inferGenderFromText, type HeroGender } from '../data/superheroes';

// Storybook page placement (user, 15 Dec 2026): keep the
// drop-your-reference-picture option and the best-photo guide
// (too far / blurry / too dark, inside PictureIdeaDropZone) at the
// top, remove the old "Batman and the Starlight Lantern" studio
// section below it, and put the story book generation flow in that
// place. There is no separate Dream Job option any more.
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
  // Boy/girl auto-recognised from the uploaded photo during the
  // processing step (existing picture-description vision call — no
  // extra call/cost). Shown as "Detected: Boy/Girl" on the photo
  // preview with a small change option right there (user,
  // 16 Dec 2026) — no separate Boy/Girl section in the form.
  const [detectedGender, setDetectedGender] = useState<HeroGender | null>(null);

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
    setDetectedGender(null);
  };

  const handlePictureReady = (pic: { name: string; dataUrl: string }, notes: PictureDescription | null) => {
    setIdeaImage(pic);
    setPictureNotesText(notes ? `${notes.description} ${notes.character}` : '');
    setDetectedGender(notes ? inferGenderFromText(`${notes.description} ${notes.character}`) : null);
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
    setDetectedGender(null);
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
            detectedLabel={ideaImage ? (detectedGender ? `Detected: ${detectedGender === 'girl' ? 'Girl' : 'Boy'}` : 'Boy/Girl not detected') : undefined}
            detectedChangeLabel={ideaImage ? (detectedGender ? `Change to ${detectedGender === 'girl' ? 'Boy' : 'Girl'}` : 'Choose Girl') : undefined}
            onDetectedChange={() => setDetectedGender((g) => (g === 'girl' ? 'boy' : 'girl'))}
          />
        </div>
      </div>

      {/* ONE storybook generation option (user, 15 Dec 2026): Marvel,
          DC and Occupations dropdowns in a single section; selecting
          an occupation runs the dream-job flow inside it. No separate
          Dream Job Story Book option. */}
      <SuperheroStoryBookPage
        externalPhoto={ideaImage?.dataUrl}
        photoProcessing={ideaImageStatus === 'reading'}
        detectedGender={detectedGender}
        pictureNotesText={pictureNotesText}
        initialChildName={initialChildName}
        initialJobId={initialJobId}
      />
    </div>
  );
};
