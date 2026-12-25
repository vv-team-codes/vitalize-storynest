// Face-accuracy fix (user, 16 Dec 2026, Thor book): photo face
// totally changed every page. Causes: age progression + cartoonify
// instructions contradicting FACE_LOCK, cheapest lite model first,
// no face crop, page text embedded in prompt (burned-in text),
// short paragraph dropping the power-origin sentence.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SUPERHEROES, bookCostEstimate, heroBackCoverPrompt, heroBookTitle,
  heroChapters, heroCoverPrompt, heroCoverSafePrompt, heroDisplayName,
  heroPowerOrigins, heroSafePrompt, heroShortParagraph, heroStagePrompt,
} from '../src/data/superheroes';
import {
  DREAM_JOBS, DREAM_STAGES, dreamBackCoverPrompt, dreamChapterPrompt,
  dreamChapters, dreamCoverPrompt, dreamPathOptions, dreamStagePrompt,
} from '../src/data/dreamJobs';
import { IMAGE_PRICE_USD_ESTIMATE } from '../src/data/storybookImages';
import { FACE_FIRST, orderedExtraReferences } from '../src/data/storybookEngine';
import { isSmallPhotoSize } from '../src/engines/faceCrop';

const AGE_DRIFT = /age about \d|age progression|grown to age|natural ageing|\d+-year-old|older than earlier|younger than later/i;

describe('face accuracy: no age progression anywhere', () => {
  it('every hero prompt: same age as photo, no age drift, no page text', () => {
    for (const hero of SUPERHEROES) {
      for (const origin of heroPowerOrigins(hero)) {
        for (const story of [5, 10, 15]) {
          const chapters = heroChapters(hero, origin.id, story);
          chapters.forEach((chapter, i) => {
            for (const gender of ['boy', 'girl'] as const) {
              for (const p of [heroStagePrompt(hero, chapter, gender, i, story, 'Thor'),
                               heroSafePrompt(hero, chapter, gender, i, story, 'Thor')]) {
                expect(p).not.toMatch(AGE_DRIFT);
                expect(p).toContain('same age as the photo');
                expect(p).toContain('Scene, happening now:');
                expect(p).toContain(chapter.scene);
                expect(p).not.toContain(heroShortParagraph(chapter, 'Thor', heroDisplayName(hero, gender), gender));
                expect(p.length).toBeLessThan(6000);
              }
            }
          });
        }
      }
      for (const gender of ['boy', 'girl'] as const) {
        for (const p of [heroCoverPrompt(hero, gender), heroBackCoverPrompt(hero, gender),
                         heroCoverSafePrompt(hero, gender, 'cover'), heroCoverSafePrompt(hero, gender, 'back')]) {
          expect(p).not.toMatch(AGE_DRIFT);
          expect(p).toContain(FACE_FIRST);
        }
      }
    }
  });

  it('every occupations prompt: same age, scene present, no page text', () => {
    for (const job of DREAM_JOBS) {
      for (const gender of ['boy', 'girl'] as const) {
        DREAM_STAGES.forEach((_, i) => {
          const p = dreamStagePrompt(job, i, gender, 'Diya');
          expect(p).not.toMatch(AGE_DRIFT);
          expect(p).toContain('Scene, happening now:');
          expect(p).not.toContain('the text printed on this page says');
        });
        for (const opt of dreamPathOptions(job)) {
          for (const pages of [5, 10, 15]) {
            dreamChapters(job, opt.id, pages).forEach((chapter, i) => {
              const p = dreamChapterPrompt(job, chapter, i, pages, gender, 'Diya');
              expect(p).not.toMatch(AGE_DRIFT);
              expect(p).toContain(chapter.scene(gender));
              expect(p).not.toContain(chapter.paragraph('Diya', gender));
              expect(p.length).toBeLessThan(6000);
            });
          }
        }
        for (const p of [dreamCoverPrompt(job, gender), dreamBackCoverPrompt(job, gender)]) {
          expect(p).not.toMatch(AGE_DRIFT);
          expect(p).toContain(FACE_FIRST);
        }
      }
    }
  });

  it('FACE_FIRST describes only references actually sent, face first', () => {
    expect(FACE_FIRST).toContain('reference 1 (original photo)');
    expect(FACE_FIRST).toContain('2 (face close-up)');
    expect(FACE_FIRST).toContain('reference 3 (approved cover)');
    expect(FACE_FIRST).toContain('never older or younger');
    expect(FACE_FIRST.length).toBeLessThan(700);
  });

  it('face crop reference goes first, capped at 3 extra', () => {
    expect(orderedExtraReferences({ photo: 'photo', faceCrop: 'crop', coverAnchor: 'cover', sameOutfitPage: 'outfit' })).toEqual(['crop', 'cover', 'outfit']);
    expect(orderedExtraReferences({ photo: 'photo', coverAnchor: 'cover' })).toEqual(['cover']);
    expect(orderedExtraReferences({ photo: 'photo', faceCrop: 'photo', coverAnchor: 'cover' })).toEqual(['cover']);
    for (const page of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(page, 'utf8');
      expect(src).toContain('extraReferences: faceCrop ? [faceCrop] : undefined'); // photo primary + face crop, one storyboard
    }
    expect(isSmallPhotoSize(390, 280)).toBe(true);
    expect(isSmallPhotoSize(1200, 900)).toBe(false);
  });
});

describe('origin sentence, title, model order, credits', () => {
  it('short paragraph keeps power-origin and suit-how sentences (Thor)', () => {
    const thor = SUPERHEROES.find((h) => h.id === 'thor')!;
    for (const origin of heroPowerOrigins(thor)) {
      const chapters = heroChapters(thor, origin.id, 5);
      const originChapter = chapters[1];
      const suitChapter = chapters[2];
      expect(heroShortParagraph(originChapter, 'Thor', 'Thor', 'boy')).toContain(origin.begin.split('. ')[1]?.trim().slice(0, 30) || origin.begin.slice(0, 30));
      expect(heroShortParagraph(suitChapter, 'Thor', 'Thor', 'boy')).toContain(origin.suitHow.slice(0, 30));
    }
  });

  it('title never duplicates when child name = hero name', () => {
    expect(heroBookTitle('Thor', 'Thor')).toBe('Thor the Hero');
    expect(heroBookTitle('Ram', 'The Flash')).toBe('Ram the Flash');
    expect(heroBookTitle('King', 'Black Panther')).toBe('King the Black Panther');
  });

  it('stronger model first in the image service, extra refs cap 3', () => {
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    const models = api.slice(api.indexOf('REFERENCE_MODELS'));
    expect(models.indexOf('gemini-3.1-flash-image')).toBeLessThan(models.indexOf('gemini-3.1-flash-lite-image'));
    expect(api).toContain('slice(0, 3)');
    const client = readFileSync('src/engines/realImage.ts', 'utf8');
    expect(client).toContain('slice(0, 3)');
  });

  it('credits Meta ~$0.01/image: 5 story ≈ $0.06, 10 ≈ $0.12, 15 ≈ $0.17', () => {
    expect(IMAGE_PRICE_USD_ESTIMATE).toBe(0.01);
    expect(bookCostEstimate(5).costUsd.toFixed(2)).toBe('0.06');
    expect(bookCostEstimate(10).costUsd.toFixed(2)).toBe('0.12');
    expect(bookCostEstimate(15).costUsd.toFixed(2)).toBe('0.17');
    for (const page of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      expect(readFileSync(page, 'utf8')).not.toContain('0.039');
    }
  });

  it('AGE banners occupation only; Marvel same age (18:51 IST)', () => {
    expect(readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8')).toContain('AGE ${ages[i]}');
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(hero).not.toContain('AGE ${ages[i]}');
    expect(hero).not.toContain('age: 30');
  });
});
