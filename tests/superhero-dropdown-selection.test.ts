import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Regression test (user bug report, 15 Dec 2026): Marvel heroes showed
// Iron Man auto-selected on arrival. Nothing may be pre-selected, and
// choosing Marvel, DC or an Occupation must clear the other two.
const source = readFileSync(
  new URL('../src/pages/SuperheroStoryBookPage.tsx', import.meta.url),
  'utf8',
);

describe('story book generation dropdown selection', () => {
  it('auto-selects nothing on fresh arrival', () => {
    expect(source).toContain("useState<string>('')");
    expect(source).not.toContain("useState<string>('iron')");
    expect(source).toContain("initialJobId ? 'occupation' : 'none'");
    expect(source).toContain("useState<string>(initialJobId || '')");
    expect(source).not.toContain("initialJobId || 'doctor'");
    expect(source).toContain('Choose a Marvel hero, a DC hero, or an occupation above');
  });

  it('choosing a hero clears occupations, choosing an occupation clears heroes', () => {
    const chooseHero = source.slice(source.indexOf('const chooseHero'), source.indexOf('const chooseOccupation'));
    expect(chooseHero).toContain("setOccupationJobId('')");
    expect(chooseHero).toContain("setMode('hero')");

    const chooseOccupation = source.slice(source.indexOf('const chooseOccupation'), source.indexOf('const makeStage'));
    expect(chooseOccupation).toContain("setHeroId('')");
    expect(chooseOccupation).toContain("setMode('occupation')");
  });

  it('generate cannot run without a chosen hero', () => {
    const generate = source.slice(source.indexOf('const generate'), source.indexOf('const downloadPdf'));
    // Mandatory validation runs first and blocks with clear messages.
    expect(source).toContain('storybookFormErrors');
    expect(generate).toContain('validateForm()');
    expect(generate).toContain('if (errors.length > 0 || !hero)');
    expect(generate.indexOf('if (errors.length > 0 || !hero)')).toBeLessThan(generate.indexOf('setMaking(true)'));
  });

  it('keeps intentional preselects with the other dropdowns clear', () => {
    // Home-page career preselect.
    expect(source).toContain("if (initialJobId) { setHeroId(''); setOccupationJobId(initialJobId);");
    // Saved dream-job reopen.
    expect(source).toContain('setOccupationJobId(saved.dreamJob.jobId)');
    // Saved superhero reopen.
    expect(source).toContain('setHeroId(saved.superhero.heroId)');
  });
});
