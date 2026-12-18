import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SUPERHEROES,
  heroAction,
  heroBackCoverPrompt,
  heroBackHeading,
  heroBookTitle,
  heroChapters,
  heroCostume,
  heroCoverPrompt,
  heroCoverSafePrompt,
  heroCoverSubtitle,
  heroDisplayName,
  heroPower,
  heroPowerOrigins,
  heroSafePrompt,
  heroStagePrompt,
} from '../src/data/superheroes';
import {
  DREAM_JOBS,
  DREAM_STAGES,
  dreamBackCoverPrompt,
  dreamCoverPrompt,
  dreamStagePrompt,
  dreamStageSafePrompt,
} from '../src/data/dreamJobs';
import { FACE_FIRST } from '../src/data/storybookEngine';
import { FACE_RULE, buildClipPrompt, buildStillPrompt, PROMPT_LIMIT } from '../src/engines/film/promptAssembler';
import { continuityLock, createProfile } from '../src/engines/film/characterProfile';
import { buildPagePrompt } from '../src/engines/likenessPrompt';
import { VIDEO_CONCEPTS, conceptPrompt } from '../src/data/videoConcepts';

const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;

// King / Black Panther live book, 16 Dec 2026: boy named "Black
// Panther Hero" got Black Widow's suit (red hourglass), "learned
// to climb", face changed on suit pages/back, blank box in ch.4,
// and at 5 story pages the rescue scene was missing.
describe('King book fixes', () => {
  it('Black Panther and Black Widow are separate, matching heroes', () => {
    const panther = byId('panther');
    expect(heroDisplayName(panther, 'boy')).toBe('Black Panther');
    expect(heroBookTitle('King', heroDisplayName(panther, 'boy'))).toBe('King the Black Panther');
    for (const gender of ['boy', 'girl'] as const) {
      expect(heroCostume(panther, gender)).toMatch(/black panther suit/);
      expect(heroCostume(panther, gender)).toMatch(/silver claw necklace/);
      expect(heroCostume(panther, gender)).not.toMatch(/hourglass|red belt/);
      expect(heroAction(panther, gender)).not.toBe('climb');
      expect(heroPower(panther, gender)).not.toMatch(/gadgets/);
    }
    expect(heroCoverSubtitle(panther, 'boy')).not.toMatch(/climb/);
    expect(heroBackHeading(panther, 'boy')).not.toMatch(/CLIMB/);
    const origins = heroPowerOrigins(panther).map((o) => o.label).join(' ');
    expect(origins).toMatch(/herb/i);
    expect(origins).not.toMatch(/spy|gadget|climbing champion/i);

    const widow = byId('widow');
    expect(heroDisplayName(widow, 'girl')).toBe('Black Widow');
    expect(heroDisplayName(widow, 'boy')).not.toMatch(/Panther/);
    expect(heroCostume(widow, 'girl')).toMatch(/hourglass/);
  });

  it('every hero: name, costume, power, action match per gender', () => {
    for (const hero of SUPERHEROES) {
      for (const gender of ['boy', 'girl'] as const) {
        const name = heroDisplayName(hero, gender);
        const costume = heroCostume(hero, gender);
        // No other hero's signature symbol in this hero's costume.
        if (!/Panther/.test(name)) expect(costume).not.toMatch(/panther suit|claw necklace/);
        if (!/Widow/.test(name)) expect(costume).not.toMatch(/hourglass/);
        if (!/Spider/.test(name)) expect(costume).not.toMatch(/spider symbol/);
        if (!/Bat/.test(name)) expect(costume).not.toMatch(/bat symbol/);
        if (!/Flash/.test(name)) expect(costume).not.toMatch(/lightning-bolt symbol/);
        if (gender === 'boy') expect(costume).not.toMatch(/skirt|crown-like headpiece/);
        expect(heroAction(hero, gender)).toBeTruthy();
        expect(heroPower(hero, gender)).toBeTruthy();
      }
    }
    // Captain: boy is Captain America (shield), girl Captain Marvel (fly).
    expect(heroDisplayName(byId('captain'), 'boy')).toBe('Captain America');
    expect(heroCostume(byId('captain'), 'boy')).toMatch(/shield/);
    expect(heroAction(byId('captain'), 'boy')).toBe('protect');
    expect(heroDisplayName(byId('captain'), 'girl')).toBe('Captain Marvel');
    expect(heroAction(byId('captain'), 'girl')).toBe('fly');
    expect(heroCoverSubtitle(byId('captain'), 'girl')).toMatch(/fly/);
    expect(heroCoverSubtitle(byId('captain'), 'boy')).not.toMatch(/fly/);
  });

  it('short FACE_FIRST + no-box rule in every hero and occupations prompt', () => {
    for (const hero of SUPERHEROES) {
      for (const gender of ['boy', 'girl'] as const) {
        const prompts = [
          heroCoverPrompt(hero, gender),
          heroBackCoverPrompt(hero, gender),
          heroCoverSafePrompt(hero, gender, 'cover'),
          heroCoverSafePrompt(hero, gender, 'back'),
          ...heroChapters(hero, heroPowerOrigins(hero)[0].id, 5).flatMap((c, i) => [
            heroStagePrompt(hero, c, gender, i, 5, 'King'),
            heroSafePrompt(hero, c, gender, i, 5, 'King'),
          ]),
        ];
        for (const p of prompts) {
          expect(p).toContain(FACE_FIRST);
          expect(p).toContain('blank box');
          expect(p).toContain('2 (face close-up)');
          expect(p).toContain('never a generic cartoon face');
        }
      }
    }
    for (const job of DREAM_JOBS) {
      for (const gender of ['boy', 'girl'] as const) {
        const prompts = [
          dreamCoverPrompt(job, gender),
          dreamBackCoverPrompt(job, gender),
          ...DREAM_STAGES.flatMap((_, i) => [
            dreamStagePrompt(job, i, gender, 'King'),
            dreamStageSafePrompt(job, i, gender, 'King'),
          ]),
        ];
        for (const p of prompts) {
          expect(p).toContain(FACE_FIRST);
          expect(p).toContain('blank box');
        }
      }
    }
  });

  it('original photo is always the first reference; extra never replaces it', () => {
    for (const page of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(page, 'utf8');
      const refs = src.match(/referenceImage: photo/g) || [];
      expect(refs.length).toBeGreaterThanOrEqual(1); // shared makePicture
      expect(src).not.toMatch(/referenceImage: extra/);
    }
  });

  it('5-page arc: problem -> origin -> suit ready -> rescue action -> safe', () => {
    for (const hero of SUPERHEROES) {
      for (const origin of heroPowerOrigins(hero)) {
        const chapters = heroChapters(hero, origin.id, 5);
        expect(chapters.map((c) => c.heading)).toEqual([
          'The Problem',
          origin.beginHeading,
          'The Suit Is Ready',
          'The Trouble Returns',
          'Everyone Safe',
        ]);
        // Helping chapter shows the helping action, not only aftermath.
        expect(chapters[3].scene).toMatch(/helping neighbours cross/);
        expect(chapters[3].paragraphs('King', heroDisplayName(hero, 'boy'), 'boy').join(' ')).toMatch(/helped our neighbours cross/);
        expect(chapters.map((c) => (c.outfit === 'normal' ? 'N' : 'S')).join('')).toBe('NNSSS');
      }
    }
    // 10 and 15 keep the full arc incl. rescue + safe.
    for (const story of [10, 15]) {
      const headings = heroChapters(byId('panther'), 'panther-herb', story).map((c) => c.heading);
      expect(headings.indexOf('The Trouble Returns')).toBeGreaterThan(headings.indexOf('The Suit Is Ready'));
      expect(headings.indexOf('Everyone Safe')).toBeGreaterThan(headings.indexOf('The Trouble Returns'));
    }
  });

  it('video prompts carry the any-angle face lock within length caps', () => {
    expect(FACE_RULE).toMatch(/ANY angle/);
    expect(FACE_RULE).toMatch(/side profile/);
    const clip = buildClipPrompt({ styleLine: 's', identityLock: 'id', continuity: 'c', scene: 'Hero turns and waves.', shot: 'wide', hasAudio: false });
    expect(clip).toContain('FACE LOCK');
    expect(clip.length).toBeLessThanOrEqual(PROMPT_LIMIT);
    const still = buildStillPrompt({ identity: 'id', continuity: 'c', scene: 'scene', shot: 'wide', hasPrevFrame: true });
    expect(still).toMatch(/only face authority/);
    expect(still.length).toBeLessThanOrEqual(PROMPT_LIMIT);

    const profile = createProfile({ name: 'King', referenceImage: 'data:image/jpeg;base64,x' });
    const lock = continuityLock([profile]);
    expect(lock).toMatch(/ANY angle/);
    expect(lock).toMatch(/only face authority/);

    const page = buildPagePrompt({ style: 'Storybook Illustration', bible: '', scene: 'side profile looking at rain', hasReference: true, name: 'King' });
    expect(page).toMatch(/side profile/);
    expect(page).toMatch(/never a different\/generic face/);

    const concept = conceptPrompt(VIDEO_CONCEPTS[0], { heroLabel: 'Black Panther', costume: 'black panther suit' });
    expect(concept).toMatch(/ANY angle/);
    expect(concept).toMatch(/side profile/);

    const studio = readFileSync('src/pages/AnimationStudioPage.tsx', 'utf8');
    expect(studio).toMatch(/ANY angle \(front, side profile/);
  });
});
