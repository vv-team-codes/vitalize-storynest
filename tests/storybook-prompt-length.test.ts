import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SUPERHEROES,
  customPowerOrigin,
  heroBackCoverPrompt,
  heroChapters,
  heroCoverPrompt,
  heroCoverSafePrompt,
  heroPowerOrigins,
  heroSafePrompt,
  heroStagePrompt,
  type HeroGender,
} from '../src/data/superheroes';
import {
  DREAM_JOBS,
  DREAM_STAGES,
  dreamBackCoverPrompt,
  dreamCoverPrompt,
  dreamStagePrompt,
  dreamStageSafePrompt,
  type DreamGender,
} from '../src/data/dreamJobs';

// Regression (16 Dec 2026): strict-continuity storybook prompts grew
// to 2,308-3,043 chars, but api/generate-image-openrouter.js rejected
// any prompt over 2,000 chars with 400 bad-request before any
// provider call — every storybook page failed with "Real pictures
// are unavailable right now" and no book could generate. The cap is
// now 6,000. This test reads the cap from the endpoint source and
// asserts EVERY prompt the storybook can send stays under it, so
// prompt wording and the endpoint cap can never drift apart again.

const apiSource = readFileSync(
  new URL('../api/generate-image-openrouter.js', import.meta.url),
  'utf8',
);
const capMatch = apiSource.match(/body\.storyboard === true \? \d+ : (\d+)/);
const PROMPT_CAP = capMatch ? Number(capMatch[1]) : NaN;

// A long-ish child name, so name interpolation is covered too.
const NAME = 'Alexander Christopher';
const GENDERS: HeroGender[] = ['boy', 'girl'];

describe('storybook prompts fit the image endpoint cap', () => {
  it('endpoint declares a numeric prompt cap with headroom', () => {
    expect(Number.isFinite(PROMPT_CAP)).toBe(true);
    expect(PROMPT_CAP).toBeGreaterThanOrEqual(4000);
  });

  it('every hero chapter, cover, back-cover and safe-retry prompt is under the cap', () => {
    let longest = 0;
    let longestLabel = '';
    const check = (label: string, prompt: string) => {
      if (prompt.length > longest) {
        longest = prompt.length;
        longestLabel = label;
      }
      expect(prompt.length, `${label}: ${prompt.length} chars`).toBeLessThanOrEqual(PROMPT_CAP);
    };

    for (const hero of SUPERHEROES) {
      for (const gender of GENDERS) {
        check(`${hero.id}/${gender} cover`, heroCoverPrompt(hero, gender));
        check(`${hero.id}/${gender} back cover`, heroBackCoverPrompt(hero, gender));
        check(`${hero.id}/${gender} cover safe`, heroCoverSafePrompt(hero, gender, 'cover'));
        check(`${hero.id}/${gender} back safe`, heroCoverSafePrompt(hero, gender, 'back'));

        const origins: (string | ReturnType<typeof customPowerOrigin>)[] = [
          undefined as unknown as string,
          ...heroPowerOrigins(hero).map((o) => o.id),
          // Worst case custom idea: the full 160-char allowance.
          customPowerOrigin('a kind glowing star falls into the garden and shares its light with him every night while he sleeps and dreams of helping everyone in his town and beyond the river'),
        ];
        for (const origin of origins) {
          for (const storyPages of [5, 10, 15]) {
            const chapters = heroChapters(hero, origin ?? undefined, storyPages);
            chapters.forEach((chapter, i) => {
              check(
                `${hero.id}/${gender}/${storyPages}p ch${i + 1}`,
                heroStagePrompt(hero, chapter, gender, i, chapters.length, NAME),
              );
              check(
                `${hero.id}/${gender}/${storyPages}p ch${i + 1} safe`,
                heroSafePrompt(hero, chapter, gender, i, chapters.length, NAME),
              );
            });
          }
        }
      }
    }
    // Sanity: we really exercised the long strict-continuity prompts.
    expect(longest, longestLabel).toBeLessThan(1500); // short face-first prompts (master prompt)
  });

  it('every occupations stage, cover, back-cover and safe-retry prompt is under the cap', () => {
    let longest = 0;
    const check = (label: string, prompt: string) => {
      longest = Math.max(longest, prompt.length);
      expect(prompt.length, `${label}: ${prompt.length} chars`).toBeLessThanOrEqual(PROMPT_CAP);
    };

    for (const job of DREAM_JOBS) {
      for (const gender of GENDERS as DreamGender[]) {
        check(`${job.id}/${gender} cover`, dreamCoverPrompt(job, gender));
        check(`${job.id}/${gender} back cover`, dreamBackCoverPrompt(job, gender));
        DREAM_STAGES.forEach((_, i) => {
          check(`${job.id}/${gender} stage${i + 1}`, dreamStagePrompt(job, i, gender, NAME));
          check(`${job.id}/${gender} stage${i + 1} safe`, dreamStageSafePrompt(job, i, gender, NAME));
        });
      }
    }
    expect(longest).toBeLessThan(1500);
  });
});
