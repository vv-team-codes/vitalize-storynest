import React, { useState } from 'react';
import { BookOpen, Film, GraduationCap, Medal, Scissors, Shield, Stethoscope, Wand2 } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { AGE_GROUPS } from '../../data/presets';
import { HERO_IMAGES } from '../../data/heroImages';
import { HERO_STYLES, type HeroStyle } from '../../data/heroStories';
import { CAREER_TEMPLATES, type CareerId, type CareerTemplate } from '../../data/careerTemplates';

const CAREER_ICONS: Record<CareerTemplate['icon'], typeof BookOpen> = {
  stethoscope: Stethoscope,
  shield: Shield,
  medal: Medal,
  'graduation-cap': GraduationCap,
  scissors: Scissors,
};
import type { PictureDescription } from '../../engines/storyBrain';
import type { AgeGroup } from '../../types/ekiddy';
import { PictureIdeaDropZone, type DroppedPicture, type PictureIdeaStatus } from '../common/PictureIdeaDropZone';

// The one place to start: the child's photo, one line of idea, and
// Storybook or Animation. One tap makes the whole thing — no further
// steps — with the child looking as close to the photo as possible.

type Mode = 'book' | 'animation';

const IDEA_CHIPS: { label: string; idea: string }[] = [
  { label: 'Fire rescue hero', idea: 'The little superhero flies to a school where smoke is rising, helps the firefighters and carries every child safely out.' },
  { label: 'Bedtime adventure', idea: 'A cosy bedtime adventure where the child follows a friendly star across the night sky and comes home sleepy and happy.' },
  { label: 'First day of school', idea: 'The child’s brave first day at a new school, making a kind new friend by lunchtime.' },
  { label: 'Family memory', idea: 'A warm family day out at the park, with a picnic, a kite and lots of laughter.' },
  { label: 'Birthday surprise', idea: 'The child plans a surprise birthday party for someone they love.' },
  { label: 'Under the sea', idea: 'The child explores a gentle underwater world and helps a little lost fish find its family.' },
  { label: 'Surprise me', idea: '' },
];

export const StartBox: React.FC = () => {
  const { navigate, pushToast } = useEkiddy();
  const [mode, setMode] = useState<Mode>('book');
  const [picture, setPicture] = useState<DroppedPicture | null>(null);
  const [notes, setNotes] = useState<PictureDescription | null>(null);
  const [status, setStatus] = useState<PictureIdeaStatus>('idle');
  const [idea, setIdea] = useState('');
  const [childName, setChildName] = useState('');
  const [heroId, setHeroId] = useState<HeroStyle['id']>('superman');
  // Storybooks are built on a career template (user, 13 Dec 2026).
  const [careerId, setCareerId] = useState<CareerId>('doctor');
  const [age, setAge] = useState<AgeGroup>('4-6');
  const [length, setLength] = useState(30);

  const create = () => {
    if (!picture) {
      pushToast({ type: 'info', title: 'Add a photo first', description: 'Upload one clear photo of the child.' });
      return;
    }
    navigate(mode, {
      route: mode,
      // No idea typed: the chosen hero's own hand-written story is used.
      idea: idea.trim(),
      heroStyleId: heroId,
      ...(mode === 'book' ? { careerId } : {}),
      presetStory: !idea.trim(),
      photo: picture,
      photoNotes: notes,
      childName: childName.trim().slice(0, 30),
      ageGroup: age,
      durationSec: length,
      autoStart: true,
    });
  };

  const tab = (m: Mode, label: string, Icon: typeof BookOpen) => (
    <button
      type="button"
      className={`btn btn-sm ${mode === m ? 'btn-primary' : 'btn-outline'}`}
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
    >
      <Icon size={15} />
      {label}
    </button>
  );

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div>
        <h2 style={{ fontSize: 'clamp(1.25rem, 2vw, 1.7rem)', fontWeight: 800, margin: 0 }}>
          Turn your child’s photo into a story
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0' }}>
          {mode === 'book'
            ? 'One photo, one tap — a realistic career storybook starring your child.'
            : 'One photo, one tap — a superhero short film starring your child.'}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {tab('book', 'Storybook', BookOpen)}
        {tab('animation', 'Animation', Film)}
      </div>

      <PictureIdeaDropZone
        label="1. Your child’s photo"
        picture={picture}
        status={status}
        onReading={() => setStatus('reading')}
        onPictureReady={(pic, n) => {
          setPicture(pic);
          setNotes(n);
          setStatus(n ? 'ready' : 'fallback');
        }}
        onReadFailed={() => setStatus('idle')}
        onInvalid={(title, description) => pushToast({ type: 'error', title, description })}
        onRemove={() => {
          setPicture(null);
          setNotes(null);
          setStatus('idle');
        }}
      />

      {mode === 'book' && (
        <div className="field-group">
          <div className="field-label">2. Pick a career for your child’s storybook</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem' }}>
            {CAREER_TEMPLATES.map((c) => {
              const active = c.id === careerId;
              const Icon = CAREER_ICONS[c.icon];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCareerId(c.id)}
                  aria-pressed={active}
                  className="card card-interactive"
                  style={{
                    padding: '0.6rem 0.45rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    border: active ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                  }}
                >
                  <Icon size={28} color={active ? 'var(--color-primary)' : 'currentColor'} />
                  <div style={{ fontWeight: 800 }}>{c.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{c.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'animation' && (
      <div className="field-group">
        <div className="field-label">2. Pick your child’s hero</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem' }}>
          {HERO_STYLES.map((h) => {
            const active = h.id === heroId;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => setHeroId(h.id)}
                aria-pressed={active}
                className="card card-interactive"
                style={{
                  padding: '0.45rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  border: active ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                }}
              >
                <img
                  src={(HERO_IMAGES as Record<string, string>)[h.imageKey]}
                  alt={h.label}
                  style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 8 }}
                />
                <div style={{ fontWeight: 800, marginTop: 4 }}>{h.label}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{h.styleOf}</div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      <div className="field-group">
        <label className="field-label" htmlFor="startName">
          3. Child’s name (optional)
        </label>
        <input
          id="startName"
          className="input"
          value={childName}
          maxLength={30}
          placeholder="e.g. Rithvik"
          onChange={(e) => setChildName(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="startIdea">
          {mode === 'book'
            ? '4. Add a twist to the story (optional)'
            : '4. Your own story idea (optional — leave empty for the hero’s story)'}
        </label>
        <input
          id="startIdea"
          className="input"
          value={idea}
          placeholder={
            mode === 'book'
              ? 'e.g. It’s the first day on the job, and Grandma comes to visit'
              : notes?.idea || 'e.g. A day at the beach building the biggest sandcastle'
          }
          onChange={(e) => setIdea(e.target.value)}
        />
        {mode === 'animation' && (
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
          {IDEA_CHIPS.map((c) => (
            <button key={c.label} type="button" className="btn btn-ghost btn-sm" onClick={() => setIdea(c.idea)}>
              {c.label}
            </button>
          ))}
        </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="field-group" style={{ minWidth: 140 }}>
          <label className="field-label" htmlFor="startAge">
            Age
          </label>
          <select id="startAge" className="select" value={age} onChange={(e) => setAge(e.target.value as AgeGroup)}>
            {AGE_GROUPS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        {mode === 'animation' && (
          <div className="field-group" style={{ minWidth: 140 }}>
            <label className="field-label" htmlFor="startLen">
              Film length
            </label>
            <select id="startLen" className="select" value={length} onChange={(e) => setLength(Number(e.target.value))}>
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={90}>90 seconds</option>
            </select>
          </div>
        )}
        <button
          type="button"
          className="btn btn-primary"
          onClick={create}
          disabled={status === 'reading'}
          style={{ marginLeft: 'auto' }}
        >
          <Wand2 size={17} />
          {status === 'reading' ? 'Reading the photo…' : mode === 'book' ? 'Create my storybook' : 'Create my animation'}
        </button>
      </div>
    </section>
  );
};
