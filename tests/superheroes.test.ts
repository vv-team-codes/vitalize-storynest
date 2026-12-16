import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BOOK_PAGE_OPTIONS,
  CUSTOM_POWER_ID,
  MAX_BOOK_PAGES,
  MIN_BOOK_PAGES,
  RANDOM_POWER_ID,
  bookPagesError,
  customPowerOrigin,
  pickRandomPowerOrigin,
  sanitizeCustomPowerIdea,
  storybookFormErrors,
  SUPERHEROES,
  bookCostEstimate,
  heroBookFileName,
  heroBookTitle,
  heroChapters,
  heroDisplayName,
  heroPowerOrigins,
  heroSafePrompt,
  heroStagePrompt,
  heroTitleLine,
  inferGenderFromText,
  normalOutfit,
  resolvePowerOrigin,
  storyChapterCount,
} from '../src/data/superheroes';

const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;

describe('superhero storybook', () => {
  it('has Marvel and DC heroes with boy/girl adaptation', () => {
    expect(SUPERHEROES.some((h) => h.universe === 'Marvel')).toBe(true);
    expect(SUPERHEROES.some((h) => h.universe === 'DC')).toBe(true);
    expect(heroDisplayName(byId('iron'), 'girl')).toBe('Iron Girl');
    expect(heroDisplayName(byId('superman'), 'girl')).toBe('Supergirl');
    expect(heroDisplayName(byId('batman'), 'girl')).toBe('Batgirl');
    expect(heroDisplayName(byId('spider'), 'girl')).toBe('Spider Girl');
  });

  it('power options are character-specific for every hero', () => {
    for (const hero of SUPERHEROES) {
      const origins = heroPowerOrigins(hero);
      expect(origins.length).toBeGreaterThanOrEqual(3);
      expect(new Set(origins.map((o) => o.id)).size).toBe(origins.length);
    }
    const flash = heroPowerOrigins(byId('flash')).map((o) => o.label).join(' ');
    expect(flash).toMatch(/Lightning/);
    expect(flash).toMatch(/Speed Force/);
    expect(flash).not.toMatch(/fruit|forest/i);
    const iron = heroPowerOrigins(byId('iron')).map((o) => o.label).join(' ');
    expect(iron).toMatch(/build the suit/i);
    const spider = heroPowerOrigins(byId('spider')).map((o) => o.label).join(' ');
    expect(spider).toMatch(/spider bite/i);
    // No two heroes share the same option set.
    const sets = SUPERHEROES.map((h) => heroPowerOrigins(h).map((o) => o.id).join(','));
    expect(new Set(sets).size).toBe(SUPERHEROES.length);
  });

  it('legacy generic origin ids fall back to a hero-specific origin', () => {
    for (const legacy of ['research', 'kind-heart', 'forest-fruit', '', undefined]) {
      const origin = resolvePowerOrigin(byId('flash'), legacy);
      expect(heroPowerOrigins(byId('flash'))).toContain(origin);
    }
  });

  it('every hero + origin is a 10-chapter story with strict outfit state', () => {
    for (const hero of SUPERHEROES) {
      for (const origin of heroPowerOrigins(hero)) {
        const chapters = heroChapters(hero, origin.id);
        expect(chapters).toHaveLength(10);
        expect(chapters[0].heading).toBe('My Voice');
        expect(chapters[1].heading).toBe('The Problem');
        // Chapters 1-5 normal dress only; suit first appears chapter 6.
        expect(chapters.slice(0, 5).every((c) => c.outfit === 'normal')).toBe(true);
        expect(chapters[5].heading).toBe('The Suit Is Ready');
        expect(chapters.slice(5).every((c) => c.outfit === 'suit')).toBe(true);
        expect(chapters[9].power).toBe(100);
        // Age never goes backwards.
        const ages = chapters.map((c) => c.age);
        expect(ages).toEqual([...ages].sort((a, b) => a - b));
        for (const chapter of chapters) {
          const paras = chapter.paragraphs('Ram', heroDisplayName(hero, 'boy'), 'boy');
          expect(paras).toHaveLength(3);
          for (const para of paras) expect(para.length).toBeGreaterThan(80);
        }
      }
    }
  });

  it('origin drives chapters 4-6 (Flash lightning, not forest fruit)', () => {
    const chapters = heroChapters(byId('flash'), 'flash-lightning');
    expect(chapters[3].heading).toBe('The Lightning Strike');
    expect(chapters[3].paragraphs('Ram', 'The Flash', 'boy')[0]).toMatch(/lightning/);
    expect(chapters[3].scene).toMatch(/lightning/);
    expect(chapters[3].outfit).toBe('normal');
    const iron = heroChapters(byId('iron'), 'iron-research');
    expect(iron[3].heading).toBe('I Started Researching');
    expect(iron[5].paragraphs('Ram', 'Iron Man', 'boy')[0]).toMatch(/armour/);
  });

  it('image prompts lock the outfit per chapter', () => {
    const hero = byId('flash');
    const chapters = heroChapters(hero, 'flash-lightning');
    chapters.forEach((chapter, i) => {
      const prompt = heroStagePrompt(hero, chapter, 'boy', i);
      expect(prompt).toContain('STRICT CONTINUITY');
      expect(prompt).toContain('clear open sky');
      if (i < 5) {
        expect(prompt).toContain(normalOutfit('boy'));
        expect(prompt).toContain('NO superhero suit');
        expect(prompt).toContain('suit does not exist yet');
        expect(prompt).not.toContain(hero.costume);
      } else {
        expect(prompt).toContain('exact same superhero suit');
        expect(prompt).toContain(hero.costume);
        if (i === 5) expect(prompt).toContain('FIRST time the suit is worn');
        if (i > 5) expect(prompt).toContain('identical to the previous suit page');
      }
      // Safe retry prompt keeps the same outfit state.
      const safe = heroSafePrompt(hero, chapter, 'boy', i);
      if (i < 5) {
        expect(safe).toContain('NO superhero suit');
        expect(safe).not.toContain(hero.costume);
      } else {
        expect(safe).toContain(hero.costume);
      }
    });
  });

  it('title never repeats "the" (Ram the Flash, not Ram the the Flash)', () => {
    expect(heroBookTitle('Ram', 'The Flash')).toBe('Ram the Flash');
    expect(heroBookTitle('Ram', 'the Flash')).toBe('Ram the Flash');
    expect(heroBookTitle('Diya', 'Iron Girl')).toBe('Diya the Iron Girl');
    expect(heroTitleLine('The Flash')).toBe('The Flash');
    expect(heroTitleLine('Iron Girl')).toBe('The Iron Girl');
  });

  it('page-count option: chapters = total - 4, cost scales with images', () => {
    expect([...BOOK_PAGE_OPTIONS]).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(MIN_BOOK_PAGES).toBe(5);
    expect(MAX_BOOK_PAGES).toBe(15);
    for (const total of BOOK_PAGE_OPTIONS) {
      expect(storyChapterCount(total)).toBe(total - 4);
      const est = bookCostEstimate(total);
      expect(est.images).toBe(total - 4);
      expect(est.costUsd).toBeCloseTo((total - 4) * 0.039, 10);
      expect(est.label).toContain('Estimated cost: ~$');
      expect(est.label).toContain(`${total - 4} image`);
    }
    expect(bookCostEstimate(14).label).toBe('Estimated cost: ~$0.39 (10 images)');
    expect(bookCostEstimate(6).label).toBe('Estimated cost: ~$0.08 (2 images)');
    expect(bookCostEstimate(15).label).toBe('Estimated cost: ~$0.43 (11 images)');
    expect(bookCostEstimate(5).label).toBe('Estimated cost: ~$0.04 (1 image)');
    // Invalid totals fall back to the default 14-page book.
    expect(storyChapterCount(4)).toBe(10);
    expect(storyChapterCount(16)).toBe(10);
    expect(bookCostEstimate(99).totalPages).toBe(14);
    // Typed number box validation messages.
    expect(bookPagesError(15)).toBeNull();
    expect(bookPagesError(5)).toBeNull();
    expect(bookPagesError(16)).toMatch(/Maximum 15/);
    expect(bookPagesError(4)).toMatch(/Minimum 5/);
    expect(bookPagesError(NaN)).toMatch(/5 to 15/);
  });

  it('outfit state scales with page count, 14 pages unchanged', () => {
    const hero = byId('flash');
    const seq = (total: number) =>
      heroChapters(hero, 'flash-lightning', total).map((c) => (c.outfit === 'normal' ? 'N' : 'S')).join('');
    expect(seq(5)).toBe('S');         // one story page: suit + rescue
    expect(seq(6)).toBe('NS');        // problem/normal -> suit+rescue
    expect(seq(7)).toBe('NSS');       // problem -> suit -> rescue
    expect(seq(8)).toBe('NNSS');
    expect(seq(9)).toBe('NNNSS');
    expect(seq(10)).toBe('NNNSSS');
    expect(seq(11)).toBe('NNNNSSS');
    expect(seq(12)).toBe('NNNNSSSS');
    expect(seq(13)).toBe('NNNNNSSSS');
    expect(seq(14)).toBe('NNNNNSSSSS'); // exactly ch.1-5 normal, ch.6 suit
    expect(seq(15)).toBe('NNNNNSSSSSS'); // 11 chapters, suit-ready ch.6
    for (const total of BOOK_PAGE_OPTIONS) {
      const chapters = heroChapters(hero, 'flash-lightning', total);
      expect(chapters).toHaveLength(total - 4);
      // Suit-ready chapter is the first suit page, exactly once.
      const firstSuit = chapters.findIndex((c) => c.outfit === 'suit');
      expect(chapters[firstSuit].suitStatus).toMatch(/^Suit ready/);
      expect(chapters.slice(firstSuit).every((c) => c.outfit === 'suit')).toBe(true);
      const ages = chapters.map((c) => c.age);
      expect(ages).toEqual([...ages].sort((a, b) => a - b));
      // Prompts carry the real chapter total and outfit lock.
      chapters.forEach((chapter, i) => {
        const prompt = heroStagePrompt(hero, chapter, 'boy', i, chapters.length);
        expect(prompt).toContain(`chapter ${i + 1} of ${chapters.length}`);
        if (chapter.outfit === 'normal') expect(prompt).toContain('NO superhero suit');
        else expect(prompt).toContain(hero.costume);
        if (i === firstSuit) expect(prompt).toContain('FIRST time the suit is worn');
      });
    }
    // Short-book mini-arc headings.
    expect(heroChapters(hero, 'flash-lightning', 6).map((c) => c.heading))
      .toEqual(['The Problem', 'The Suit Is Ready — Everyone Safe']);
    expect(heroChapters(hero, 'flash-lightning', 7).map((c) => c.heading))
      .toEqual(['The Problem', 'The Suit Is Ready', 'Everyone Safe']);
    // Origin still drives short books (8 pages includes lightning).
    expect(heroChapters(hero, 'flash-lightning', 8)[1].heading).toBe('The Lightning Strike');
  });

  it('custom power idea drives origin chapters, sanitized and kid-safe', () => {
    const origin = customPowerOrigin('  a kind rainbow   gives me flying power  ')!;
    expect(origin.id).toBe(CUSTOM_POWER_ID);
    const chapters = heroChapters(byId('flash'), origin, 14);
    const text = chapters.slice(3, 6).map((c) => c.paragraphs('Ram', 'The Flash', 'boy').join(' ')).join(' ');
    expect(text).toMatch(/rainbow gives me flying power/);
    expect(chapters[3].scene).toMatch(/rainbow/);
    expect(chapters[5].paragraphs('Ram', 'The Flash', 'boy')[0]).toMatch(/my own idea/i);
    expect(sanitizeCustomPowerIdea('x'.repeat(300))).toHaveLength(160);
    expect(customPowerOrigin('a gun gives power')).toBeNull();
    expect(customPowerOrigin('   ')).toBeNull();
  });

  it('random idea picks one of the hero origins', () => {
    const flash = byId('flash');
    expect(pickRandomPowerOrigin(flash, () => 0).id).toBe(heroPowerOrigins(flash)[0].id);
    expect(pickRandomPowerOrigin(flash, () => 0.999).id).toBe(heroPowerOrigins(flash).at(-1)!.id);
    for (let i = 0; i < 20; i++) expect(heroPowerOrigins(flash)).toContain(pickRandomPowerOrigin(flash));
  });

  it('mandatory form validation lists every missing item', () => {
    const base = { hasPhoto: true, mode: 'hero' as const, heroChosen: true, occupationChosen: false, powerChoice: 'flash-lightning', customIdea: '', childName: 'Ram', totalPages: 15 };
    expect(storybookFormErrors(base)).toEqual([]);
    expect(storybookFormErrors({ ...base, powerChoice: RANDOM_POWER_ID })).toEqual([]);
    expect(storybookFormErrors({ ...base, powerChoice: CUSTOM_POWER_ID, customIdea: 'rainbow power' })).toEqual([]);
    const missing = storybookFormErrors({ hasPhoto: false, mode: 'none', heroChosen: false, occupationChosen: false, powerChoice: '', customIdea: '', childName: ' ', totalPages: 14 });
    expect(missing.join(' ')).toMatch(/photo/);
    expect(missing.join(' ')).toMatch(/Marvel hero, a DC hero, or an occupation/);
    expect(missing.join(' ')).toMatch(/child’s name/);
    expect(storybookFormErrors({ ...base, powerChoice: '' }).join(' ')).toMatch(/Random idea/);
    expect(storybookFormErrors({ ...base, powerChoice: CUSTOM_POWER_ID, customIdea: '' }).join(' ')).toMatch(/your own power idea/);
    expect(storybookFormErrors({ ...base, totalPages: 16 }).join(' ')).toMatch(/Maximum 15/);
    expect(storybookFormErrors({ ...base, mode: 'occupation', heroChosen: false, occupationChosen: true, powerChoice: '' })).toEqual([]);
  });

  it('no standalone Boy/Girl section; Detected + change lives on the preview', () => {
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    const studio = readFileSync('src/pages/BookStudioPage.tsx', 'utf8');
    const drop = readFileSync('src/components/common/PictureIdeaDropZone.tsx', 'utf8');
    expect(hero).not.toContain('Boy or girl');
    expect(dream).not.toContain('Boy or girl');
    expect(studio).toContain('Detected:');
    expect(studio).toContain('Change to');
    expect(drop).toContain('onDetectedChange');
    // Manual page number box + Random/custom in the form.
    expect(hero).toContain('type="number"');
    expect(hero).toContain('Random idea');
    expect(hero).toContain('type your own idea');
  });

  it('website UI text is English only; name example follows detected boy/girl', () => {
    // User, 16 Dec 2026: "Full website full English-la dhaan irukanum"
    // — no Tamil/Tanglish anywhere in the UI.
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    const film = readFileSync('src/components/film/FilmStudioPanel.tsx', 'utf8');
    expect(hero).not.toContain('eppadi venumo');
    expect(hero).toContain('Or type your own idea, exactly how you imagine it…');
    expect(film).toContain('<option value="ta">Tamil</option>');
    expect(film).not.toMatch(/[஀-௿]/);
    // Helper line grammar + 1-chapter special case.
    expect(hero).toContain('one of the ${heroName} options will be picked');
    expect(hero).toContain('One story page: the suit is ready and everyone is safe.');
    // Child name example: girl -> Diya, boy -> Ram, both flows.
    expect(hero).toContain("placeholder={gender === 'girl' ? 'e.g. Diya' : 'e.g. Ram'}");
    expect(dream).toContain("placeholder={gender === 'girl' ? 'e.g. Diya' : 'e.g. Ram'}");
  });

  it('filename and gender inference', () => {
    expect(heroBookFileName('Diya')).toBe('Diya story book.pdf');
    expect(inferGenderFromText('a young girl smiling')).toBe('girl');
    expect(inferGenderFromText('a young boy smiling')).toBe('boy');
    expect(inferGenderFromText('a child smiling')).toBeNull();
  });
});
