import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  PICTURE_FRACTIONS, STORYBOARD_COST_USD_ESTIMATE, cleanParagraph, panelCropRects,
  pdfButtonEnabled, pdfButtonHint, pictureCropRects, savedStoryboardPanelsUsable, shortComplete, storyboardPdfPageCount,
  storyboardButtonLabel, storyboardPlan, storyboardPrompt, type StoryboardPanel,
} from '../src/data/storyboardFlow';

describe('storyboard-first grid', () => {
  it('grid geometry N=5..15, examples exact', () => {
    expect(storyboardPlan(5)).toMatchObject({ cols: 3, rows: 2, panels: 6, hasBackPanel: false });
    expect(storyboardPlan(10)).toMatchObject({ cols: 4, rows: 3, panels: 12, hasBackPanel: true });
    expect(storyboardPlan(15)).toMatchObject({ cols: 4, rows: 4, panels: 16, hasBackPanel: false });
    for (let n = 5; n <= 15; n++) {
      const plan = storyboardPlan(n);
      expect(plan.panels).toBe(plan.cols * plan.rows);
      expect(plan.panels).toBeGreaterThanOrEqual(n + 1);
      expect(plan.panels).toBeLessThanOrEqual(n + 2);
      expect(plan.hasBackPanel).toBe(plan.panels === n + 2);
    }
  });

  it('panel crop order left-to-right top-to-bottom', () => {
    const rects = panelCropRects(3000, 2000, 3, 2, 6);
    expect(rects).toHaveLength(6);
    expect(rects[0].x).toBeLessThan(rects[1].x);
    expect(rects[1].x).toBeLessThan(rects[2].x);
    expect(rects[3].y).toBeGreaterThan(rects[0].y);
    expect(rects[3].x).toBe(rects[0].x);
    expect(rects[5].x).toBeGreaterThan(rects[3].x);
  });

  it('prompt is IMAGE-ONLY: no baked banner/title/paragraph/footer (user 18:08 IST)', () => {
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', title: 'RAM THE FLASH', paragraph: 'How Ram helped', scene: 'hero pose', outfit: 'suit', footer: 'A storybook starring Ram' },
      ...Array.from({ length: 5 }, (_, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1} - POWER ${i * 25}% - STAGE`,
        title: `Title ${i + 1}`, paragraph: `Paragraph ${i + 1} text.`,
        scene: `scene ${i + 1}`, outfit: i < 3 ? 'normal clothes' : 'suit',
        footer: `Ram the Flash - Story page ${i + 1} of 5 - Book page ${i + 2} of 6`,
      })),
    ];
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels });
    expect(prompt).toContain('3 columns x 2 rows grid of 6 equal panels');
    expect(prompt).toContain('IMAGE ONLY');
    expect(prompt).toContain('NO banner, NO title, NO paragraph, NO footer');
    expect(prompt).toContain('full-bleed photorealistic picture filling the WHOLE panel');
    // Realistic style, no illustration (18 Dec 2026): expressive feeling,
    // hero/job-world backgrounds + props, face growing age by age.
    expect(prompt).toContain('photorealistic cinematic real-life photography');
    expect(prompt).toContain('NOT illustration, NOT illustrated comic art');
    expect(prompt).toContain('COMIC PANEL COMPOSITION');
    expect(prompt).toContain('real skin texture');
    expect(prompt).toContain('BACKGROUND + MATERIALS/PROPS');
    expect(prompt).toContain('match this hero/job world');
    expect(prompt).toContain('grows up VISIBLY chapter by chapter');
    expect(prompt).not.toContain('normal comic book illustration');
    // Story contents live in the PDF, never in the generated image.
    expect(prompt).not.toContain('RAM THE FLASH');
    for (let i = 1; i <= 5; i++) {
      expect(prompt).not.toContain(`Title ${i}`);
      expect(prompt).not.toContain(`Paragraph ${i} text`);
      expect(prompt).not.toContain(`Story page ${i} of 5`);
      expect(prompt).toContain(`scene ${i}`);
    }
    expect(prompt).toContain('same facial features');
    expect(() => storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels.slice(0, 5) })).toThrow();
  });

  it('buttons: PDF disabled before storyboard, credits in storyboard label', () => {
    expect(pdfButtonEnabled(false, false)).toBe(false);
    expect(pdfButtonEnabled(true, false)).toBe(true);
    expect(pdfButtonEnabled(true, true)).toBe(false);
    // Saved storyboard reopened (18 Dec 2026): photo present =>
    // Create PDF enabled; photo missing => disabled + clear hint;
    // HD already complete => free re-download without photo.
    expect(pdfButtonEnabled(true, false, true)).toBe(true);
    expect(pdfButtonEnabled(true, false, false)).toBe(false);
    expect(pdfButtonEnabled(true, false, false, true)).toBe(true);
    expect(pdfButtonHint(true, false)).toContain('Add the reference photo');
    expect(pdfButtonHint(true, true)).toBe('');
    const plan5 = storyboardPlan(5);
    const panels5: StoryboardPanel[] = [
      { kind: 'cover', banner: '', title: '', paragraph: '', scene: '', outfit: '', footer: '' },
      ...Array.from({ length: 5 }, () => ({ kind: 'chapter' as const, banner: '', title: '', paragraph: '', scene: '', outfit: '', footer: '' })),
    ];
    expect(savedStoryboardPanelsUsable(panels5, plan5)).toBe(true);
    expect(savedStoryboardPanelsUsable(undefined, plan5)).toBe(false);
    expect(savedStoryboardPanelsUsable(panels5.slice(0, 3), plan5)).toBe(false);
    // Photo re-add to a reopened saved book must not reset it.
    for (const f of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('if (loadedProjectRef.current) { if (externalPhoto) setPhoto(externalPhoto); return; }');
      expect(src).toContain('savedStoryboardPanelsUsable');
      expect(src).toContain('pdfButtonHint');
    }
    expect(storyboardButtonLabel(false, false)).toBe('Create storyboard (1 storyboard image)');
    expect(storyboardButtonLabel(false, true)).toContain('Regenerate storyboard');
    expect(STORYBOARD_COST_USD_ESTIMATE).toBe(0.07);
  });

  it('UI wiring: two buttons both flows, OpenAI pin, no-text suffix on storyboard too', () => {
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    for (const src of [hero, dream]) {
      expect(src).toContain('storyboardButtonLabel');
      expect(src).toContain('Create PDF');
      expect(src).toContain('storyboard: true');
      expect(src).toContain('buildStoryboardPdf');
      expect(src).not.toContain('Continue my storybook');
    }
    expect(api).toContain('api.openai.com/v1/images/edits');
    expect(api).toContain('openai-key-missing-on-server');
    expect(api).toContain('prompt: prompt + NO_TEXT_SUFFIX');
  });
});

describe('storyboard PDF: native text top, picture-only crop below (17 Dec 2026)', () => {
  it('picture crop is the WHOLE panel (image-only storyboard)', () => {
    const plan = storyboardPlan(5); // 3x2
    const kinds = ['cover', 'chapter', 'chapter', 'chapter', 'chapter', 'chapter'] as const;
    const rects = pictureCropRects(3000, 2000, plan, [...kinds]);
    const cells = panelCropRects(3000, 2000, plan.cols, plan.rows, 6);
    rects.forEach((r, i) => {
      const f = PICTURE_FRACTIONS[kinds[i]];
      expect(r.y).toBeGreaterThanOrEqual(Math.floor(cells[i].y + cells[i].h * f.top) - 1);
      expect(r.y + r.h).toBeLessThanOrEqual(Math.ceil(cells[i].y + cells[i].h * f.bottom) + 1);
      expect(r.h).toBeGreaterThan(cells[i].h * 0.95); // whole panel is picture
      expect(r.w).toBe(cells[i].w);
    });
    expect(rects[1].y - cells[1].y).toBeLessThan(cells[1].h * 0.02);
  });

  it('paragraph shortening keeps complete sentences, no double period', () => {
    const long = 'Then the big rain came and the whole road was under brown rushing water. ' +
      'I stood at the edge of the water with my shoes getting wet and my heart beating fast. ' +
      'Everyone looked at the covered bridge and waited for help to arrive soon.';
    const out = shortComplete(long, 34);
    expect(out.endsWith('.')).toBe(true);
    expect(out).not.toContain('..');
    expect(long.startsWith(out)).toBe(true); // whole sentences only
    expect(cleanParagraph('Everyone safe..  Yes...')).toBe('Everyone safe. Yes.');
  });

  it('PDF always cover + dedication + N story + about + back cover (reference format)', () => {
    for (const n of [5, 10, 15]) expect(storyboardPdfPageCount(n)).toBe(n + 4);
    const pdf = readFileSync('src/engines/storyboardPdf.ts', 'utf8');
    expect(pdf).toContain('comicPage(');
    expect(pdf).toContain('COMIC_PAGE');
    expect(pdf).toContain("kind: 'back'");
    expect(pdf).toContain('detectedPictureCropRects');
    expect(pdf).not.toContain('PAGE_H - h) / 2'); // no letterboxed panel page
  });

  it('cover title dedupes hero name (never THOR THE THOR)', async () => {
    const { heroBookTitle } = await import('../src/data/superheroes');
    expect(heroBookTitle('Thor', 'Thor')).toBe('Thor the Hero');
    expect(heroBookTitle('Ram', 'The Flash')).toBe('Ram the Flash');
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(hero).toContain('title: title.toUpperCase()');
    expect(hero).not.toContain('${child} ${heroTitleLine(heroName)}');
  });
});

describe('HD photo + storyboard-only preview (17 Dec 2026)', () => {
  it('portrait grid aspect: crop ratio matches PDF picture box, no cover-zoom', () => {
    expect(storyboardPlan(5).aspectRatio).toBe('3:4');
    expect(storyboardPlan(10).aspectRatio).toBe('2:3');
    expect(storyboardPlan(15).aspectRatio).toBe('1:2');
    const ratio: Record<string, number> = { '3:4': 3 / 4, '2:3': 2 / 3, '1:2': 1 / 2, '1:1': 1, '4:3': 4 / 3, '3:2': 3 / 2, '16:9': 16 / 9 };
    for (let n = 5; n <= 15; n++) {
      const plan = storyboardPlan(n);
      const gridH = 2400;
      const gridW = Math.round(gridH * ratio[plan.aspectRatio]);
      const kinds = Array.from({ length: plan.panels }, (_, i) => (i === 0 ? 'cover' : 'chapter') as const);
      const rects = pictureCropRects(gridW, gridH, plan, [...kinds]);
      const cropRatio = rects[1].w / rects[1].h;
      // Whole image-only panel is a tall portrait (~0.5); the PDF
      // frames it contain-fit, so no zoom and no face cut.
      expect(cropRatio).toBeGreaterThan(0.42);
      expect(cropRatio).toBeLessThan(0.6);
    }
  });

  it('HD embed is 2x, single q0.98 encode, model jpeg compression 100', async () => {
    const { hdEmbedSize } = await import('../src/engines/storyboardPdf');
    expect(hdEmbedSize(571, 663)).toEqual({ width: 1142, height: 1326 });
    const pdf = readFileSync('src/engines/storyboardPdf.ts', 'utf8');
    expect(pdf).toContain("toDataURL('image/jpeg', 0.98)");
    expect(pdf).not.toContain('toJpeg(crop');
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    expect(api).toContain('api.openai.com/v1/images/edits');
  });

  it('PDF picture is balanced, not oversized (user 17 Dec 2026: too big in PDF)', async () => {
    const { PDF_PICTURE_BOX_MM, fitContain, MM, storyPage } = await import('../src/engines/dreamJobPdf');
    // Noticeably smaller than old 184mm story / 210mm cover-back width.
    expect(PDF_PICTURE_BOX_MM.story.w).toBeLessThanOrEqual(154);
    expect(PDF_PICTURE_BOX_MM.cover.w).toBeLessThanOrEqual(168);
    expect(PDF_PICTURE_BOX_MM.back.w).toBeLessThanOrEqual(164);
    // Contain: whole crop visible, aspect kept, never zoomed/cropped.
    const fit = fitContain(571, 663, PDF_PICTURE_BOX_MM.story.w * MM, PDF_PICTURE_BOX_MM.story.h * MM);
    expect(fit.w / MM).toBeLessThan(150);
    expect(fit.h / MM).toBeLessThanOrEqual(168);
    expect(fit.w / fit.h).toBeCloseTo(571 / 663, 5);
    // Storyboard PDF uses compact picture on every page kind.
    const pdf = readFileSync('src/engines/storyboardPdf.ts', 'utf8');
    expect(pdf).toContain('comicPage'); expect(pdf).toContain('A Special Dedication'); expect(pdf).toContain('About the Author');
    const content = storyPage(['Im1'], 0, { bytes: new Uint8Array(), width: 571, height: 663 },
      { kicker: 'CHAPTER 1', heading: 'The Problem', paragraph: 'A complete sentence here.' }, 'footer', true);
    expect(content).toContain('/Im1 Do');
    expect(content).not.toContain(' re W n'); // no cover-clip zoom
  });

  it('PDF page composition: cover + chapters + back', async () => {
    const { storyboardPdfPages } = await import('../src/engines/storyboardPdf');
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', title: 'THOR THE HERO', paragraph: 'How a kind heart helped', scene: 'pose', outfit: 'suit', footer: 'A storybook starring Thor' },
      ...Array.from({ length: 5 }, (_, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1}`, title: `Title ${i + 1}`,
        paragraph: `Paragraph ${i + 1} complete sentence.`, scene: 's', outfit: 'suit', footer: 'f',
      })),
    ];
    const meta = {
      coverTitleLines: ['THOR', 'THE HERO'], backHeadingLines: ['READY?', 'THOR?'],
      backBlurb: 'Blurb.', backTaglines: ['Be kind.'],
    };
    const pages = storyboardPdfPages(plan, 'Thor the Hero', panels, meta);
    expect(pages).toHaveLength(9); // story 5 + cover/dedication/about/back
    expect(pages.map((p) => p.kind)).toEqual(['cover', 'dedication', 'chapter', 'chapter', 'chapter', 'chapter', 'chapter', 'about', 'back']);
    expect(pages[2].paragraph).toContain('Paragraph 1 complete sentence.');
    expect(pages[2].paragraph.match(/[^.!?]+[.!?]+/g)!.length).toBeGreaterThanOrEqual(6);
    expect(pages[2].milestone).toContain('Milestone'.slice(0, 0) + 'age');
    expect(pages[2].quote!.length).toBeGreaterThan(10);
    expect(pages[2].stageLine).toContain('Chapter 1 of 5');
    expect(pages[8].imageIndex).toBe(5); // last chapter picture, no back panel at 5
    // User reversed the preview choice (17 Dec 2026 11:16 IST):
    // NO story PDF preview — storyboard image only, then Create PDF.
    for (const f of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).not.toContain('StoryboardPdfPreview');
      expect(src).not.toContain('PDF preview');
      expect(src).toContain('Storyboard — check every panel');
      expect(src).toContain('alt="Storyboard"');
      expect(src).toContain('Create PDF');
    }
  });
});

describe('dynamic picture-zone detection (user screenshot 17 Dec 2026)', () => {
  // Synthetic panel rows: purple banner, cream paragraph, picture,
  // purple footer — at layout offsets that differ from the prompt.
  const synth = (bannerEnd: number, creamEnd: number, footerStart: number) =>
    Array.from({ length: 200 }, (_, i) => {
      const y = i / 200;
      if (y < bannerEnd) return { purple: 0.9, cream: 0 };
      if (y < creamEnd) return { purple: 0, cream: i % 7 === 0 ? 0.5 : 0.92 }; // text lines
      if (y >= footerStart) return { purple: 0.95, cream: 0 };
      return { purple: 0.05, cream: 0.08 }; // illustration
    });

  it('crop starts below baked banner+paragraph at many offsets', async () => {
    const { detectPictureFractions } = await import('../src/data/storyboardFlow');
    for (const [bannerEnd, creamEnd] of [
      [0.18, 0.33], // as prompted
      [0.22, 0.44], // screenshot case: text block much lower
      [0.14, 0.26], // compact text block
      [0.25, 0.52], // very tall text block
      [0.1, 0.2],
    ]) {
      const f = detectPictureFractions(synth(bannerEnd, creamEnd, 0.92), 'chapter');
      expect(f.detected).toBe(true);
      expect(f.top).toBeGreaterThanOrEqual(creamEnd - 0.01); // baked text excluded
      expect(f.top).toBeLessThan(creamEnd + 0.03); // illustration retained
      expect(f.bottom).toBeGreaterThan(0.88);
      expect(f.bottom).toBeLessThanOrEqual(0.925); // footer excluded
    }
  });

  it('footer band at other heights excluded; no band keeps fallback', async () => {
    const { detectPictureFractions, PICTURE_FRACTIONS } = await import('../src/data/storyboardFlow');
    expect(detectPictureFractions(synth(0.18, 0.33, 0.86), 'chapter').bottom).toBeLessThan(0.87);
    const noFooter = synth(0.18, 0.33, 1.01);
    expect(detectPictureFractions(noFooter, 'chapter').bottom).toBe(PICTURE_FRACTIONS.chapter.bottom);
  });

  it('no banner/cream structure falls back to fixed fractions', async () => {
    const { detectPictureFractions, PICTURE_FRACTIONS } = await import('../src/data/storyboardFlow');
    const plain = Array.from({ length: 200 }, () => ({ purple: 0.05, cream: 0.1 }));
    const f = detectPictureFractions(plain, 'chapter');
    expect(f.top).toBe(PICTURE_FRACTIONS.chapter.top);
    expect(f.detected).toBe(false);
    expect(detectPictureFractions([], 'cover').top).toBe(PICTURE_FRACTIONS.cover.top);
  });

  it('detected rects: preview/PDF/reader all picture-only, both flows', async () => {
    const { detectedPictureCropRects, panelCropRects } = await import('../src/data/storyboardFlow');
    const plan = storyboardPlan(5);
    const kinds = ['cover', 'chapter', 'chapter', 'chapter', 'chapter', 'chapter'] as const;
    const stats = kinds.map(() => synth(0.22, 0.44, 0.92));
    const rects = detectedPictureCropRects(1800, 2400, plan, [...kinds], stats);
    const cells = panelCropRects(1800, 2400, plan.cols, plan.rows, 6);
    rects.forEach((r, i) => {
      expect((r.y - cells[i].y) / cells[i].h).toBeGreaterThan(0.43); // below baked text
      expect((r.y + r.h - cells[i].y) / cells[i].h).toBeLessThan(0.93);
      expect(r.h).toBeGreaterThan(cells[i].h * 0.4); // picture kept
    });
    const pdf = readFileSync('src/engines/storyboardPdf.ts', 'utf8');
    expect(pdf).toContain('scanPanelRowStats');
    expect(pdf).toContain('detectedPictureCropRects');
    for (const f of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(f, 'utf8');
      // Reader preview/save: picture-only crops, never whole panels.
      expect(src).toContain('storyboardPictureCropUrls(result.image, plan, panels)');
      expect(src).not.toContain('storyboardPanels(result.image');
    }
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(hero).toContain('storyboardPictureCropUrlsByKinds'); // saved sheet re-crop
  });
});

describe('scene variety prompt (user, 17 Dec 2026 11:16 IST)', () => {
  it('every panel different scene/framing, world-specific, same face', () => {
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', title: 'THOR THE HERO', paragraph: 'sub', scene: 'hero pose', outfit: 'suit', footer: 'f' },
      ...Array.from({ length: 5 }, (_, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1}`, title: `T${i + 1}`,
        paragraph: `Paragraph ${i + 1}.`, scene: `scene ${i + 1}`, outfit: 'suit', footer: 'f',
      })),
    ];
    const prompt = storyboardPrompt({
      plan, childName: 'Thor', gender: 'boy', panels,
      world: "Thor — thunder, hammer; places from Thor's own world",
    });
    expect(prompt).toContain('SCENE VARIETY');
    expect(prompt).toContain('different place/background');
    expect(prompt).toContain('Never repeat the same background');
    expect(prompt).not.toContain('Thor');
    expect(prompt).toContain("thunder helper hero's own world");
    expect(prompt).toContain('exact moment its paragraph describes');
    expect(prompt).toContain('facial features stay the same');
    // distinct framing instruction per panel
    const framings = [...prompt.matchAll(/Framing: ([^.]+)\./g)].map((m) => m[1]);
    expect(framings).toHaveLength(6);
    expect(new Set(framings).size).toBe(6);
    // both pages pass their world
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    expect(hero).toContain('world: `${heroName}');
    expect(dream).toContain('world: `${genTitle}');
  });
});

describe('age-progression realistic style (no illustration, 18 Dec 2026)', () => {
  it('chapter ages mature child -> adult 30, monotonic for N=5..15', async () => {
    const { chapterAges, expressionForChapter } = await import('../src/data/storyboardFlow');
    expect(chapterAges(5)).toEqual([8, 12, 18, 24, 30]);
    for (let n = 5; n <= 15; n++) {
      const ages = chapterAges(n);
      expect(ages).toHaveLength(n);
      expect(ages[0]).toBe(8);
      expect(ages[n - 1]).toBe(30);
      for (let i = 1; i < n; i++) expect(ages[i]).toBeGreaterThan(ages[i - 1]);
      expect(expressionForChapter(0, n)).toContain('not a big smile');
      expect(expressionForChapter(n - 1, n)).toContain('warm confident smile');
    }
  });

  it('prompt: realistic, age per panel, expression rule, no country, no same-age', async () => {
    const { chapterAges, expressionForChapter } = await import('../src/data/storyboardFlow');
    const plan = storyboardPlan(5);
    const ages = chapterAges(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', age: 30, expression: 'warm confident smile', banner: 'A DREAM JOB ADVENTURE', title: 'RAM THE DOCTOR', paragraph: 'sub', scene: 'adult doctor', outfit: 'white coat', footer: 'starring Ram' },
      ...ages.map((age, i) => ({
        kind: 'chapter' as const, age, expression: expressionForChapter(i, 5),
        banner: `CHAPTER ${i + 1} - AGE ${age}`, title: `T${i + 1}`,
        paragraph: `Paragraph ${i + 1}.`, scene: `scene ${i + 1}`,
        outfit: i < 3 ? 'age-appropriate everyday clothes' : 'white coat',
        footer: `page ${i + 1}`,
      })),
    ];
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels });
    expect(prompt).toContain('photorealistic cinematic real-life photography');
    expect(prompt).toContain('NOT cartoon, NOT anime');
    expect(prompt).not.toContain('normal comic book illustration');
    expect(prompt).not.toMatch(/cartoon style|animated body/i);
    expect(prompt).toContain('grows up VISIBLY chapter by chapter');
    expect(prompt).not.toContain('same age in every panel');
    expect(prompt).toContain('do NOT make the person smile in every panel');
    expect(prompt).toContain('NO COUNTRY');
    expect(prompt).not.toMatch(/at age \d+/);
    expect(prompt).toContain('young child story character');
    expect(prompt).toContain('adult story character in their thirties');
  });

  it('occupation generation text has no country wording', async () => {
    const { DREAM_JOBS, dreamJobGenerationTitle, genericGenerationText, dreamChapters } =
      await import('../src/data/dreamJobs');
    for (const job of DREAM_JOBS) {
      const text = genericGenerationText(
        `${dreamJobGenerationTitle(job)} ${job.spark} ${job.study} ${job.exam} ${job.training} ${job.outfit} ${job.place} ${job.help}`);
      expect(text).not.toMatch(/Indian|Tamil Nadu|\bUPSC\b|\bNEET\b|\bIPS\b|\bIAS\b|Mussoorie/i);
      for (const c of dreamChapters(job, 'study-hard', 10)) {
        expect(genericGenerationText(c.paragraph('Ram', 'boy')))
          .not.toMatch(/Indian|Tamil Nadu|UPSC|NEET|IPS Officer|IAS Officer/i);
        expect(genericGenerationText(c.scene('boy')))
          .not.toMatch(/Indian|flag/i);
      }
    }
  });
});

describe('FB reference-video PDF design (user 17 Dec 2026 19:33 IST)', () => {
  it('story layout: wide picture fills page, no empty cream', async () => {
    const { refStoryLayout, REF_PICTURE_MM } = await import('../src/engines/dreamJobPdf');
    for (const lines of [2, 3, 4, 5, 6]) {
      const L = refStoryLayout(lines);
      expect(L.pictureW).toBe(178);
      expect(L.pictureH).toBeGreaterThanOrEqual(150);
      expect(L.contentBottom).toBeGreaterThanOrEqual(L.pageH * 0.9);
      expect(L.contentBottom).toBeLessThanOrEqual(L.pageH);
    }
    expect(REF_PICTURE_MM.w).toBe(178);
    // Fuller contents: ~11 paragraph lines + milestone/quote.
    const full = refStoryLayout(11, 5, true);
    expect(full.pictureH).toBeGreaterThanOrEqual(115);
    expect(full.contentBottom).toBeGreaterThanOrEqual(full.pageH * 0.9);
    expect(full.contentBottom).toBeLessThanOrEqual(full.pageH);
  });

  it('story page: pill title only, paragraph, picture, page circle, no side cards', async () => {
    const { refStoryPage, refDedicationPage, refAboutPage, refBackCoverPage, refCoverPage } =
      await import('../src/engines/dreamJobPdf');
    const img = { bytes: new Uint8Array(), width: 571, height: 900 };
    const page = refStoryPage(['Im1'], 0, img, 'The Dream',
      'Ram loved learning how the body works. He dreamed of helping sick people one day.', 3, {
        footer: 'Ram the Doctor - Story page 1 of 5 - Book page 3 of 9 - ekiddy.com',
        milestone: 'At age 8, Ram first held the big dream in the heart.',
        quote: 'Every big journey begins with one small dream.',
        stageLine: 'Chapter 1 of 5 - Age 8 - The Dream Begins',
      });
    for (const text of ['THE DREAM', 'loved learning', 'ekiddy.com', '/Im1 Do',
      'Milestone:', 'big journey begins', 'AGE 8']) {
      expect(page).toContain(text);
    }
    for (const gone of ['REMEMBER', 'THE JOURNEY']) {
      expect(page).not.toContain(gone);
    }
    const ded = refDedicationPage(['Im1'], 0, img, 'Ram');
    expect(ded).toContain('A SPECIAL DEDICATION');
    expect(ded).toContain('dedicated to Ram');
    expect(ded).toContain('never give up');
    const about = refAboutPage(['Im1'], 0, img, 'Ram');
    expect(about).toContain('ABOUT THE AUTHOR');
    expect(about).toContain('hero of their own story');
    const back = refBackCoverPage(['Im1'], 0, img, ['READY?'], 'Blurb text here.', ['Be kind.']);
    expect(back).toContain('Blurb text here.');
    expect(back).toContain('ekiddy.com');
    const cover = refCoverPage(['Im1'], 0, img, 'A DOCTOR JOURNEY', ['RAM', 'THE DOCTOR'],
      'How a kind heart became a doctor.', 'A storybook starring Ram');
    expect(cover).toContain('THE DOCTOR');
    expect(cover).toContain('/Im1 Do');
  });

  it('chapter pages carry fuller contents: long paragraph, milestone, quote, stage line', async () => {
    const { storyboardPdfPages } = await import('../src/engines/storyboardPdf');
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'K', title: 'T', paragraph: 'Sub.', scene: 's', outfit: 'o', footer: 'f', age: 30 },
      ...[8, 12, 18, 24, 30].map((age, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1}`, title: `Title ${i + 1}`,
        paragraph: `Paragraph ${i + 1} complete sentence.`, scene: 's', outfit: 'o', footer: 'f', age,
      })),
    ];
    const pages = storyboardPdfPages(plan, 'Ram the Doctor', panels, {
      coverTitleLines: ['RAM', 'THE DOCTOR'], backHeadingLines: ['READY?'],
      backBlurb: 'Blurb.', backTaglines: [], childName: 'Ram',
    });
    expect(pages).toHaveLength(9);
    expect(pages.map((p) => p.kind)).toEqual(
      ['cover', 'dedication', 'chapter', 'chapter', 'chapter', 'chapter', 'chapter', 'about', 'back']);
    const chapterPages = pages.filter((p) => p.kind === 'chapter');
    for (const c of chapterPages) {
      expect(c.footer).toContain('ekiddy.com');
      const sentences = c.paragraph.match(/[^.!?]+[.!?]+/g) || [];
      expect(sentences.length).toBeGreaterThanOrEqual(6);
      expect(sentences.length).toBeLessThanOrEqual(8);
      expect(c.paragraph).not.toContain('..');
      expect(c.milestone!.length).toBeGreaterThan(15);
      expect(c.quote!.length).toBeGreaterThan(10);
      expect(c.stageLine).toMatch(/Chapter \d+ of 5 - Age \d+/);
    }
    // Varied per chapter, not repeated text.
    expect(new Set(chapterPages.map((c) => c.milestone)).size).toBe(5);
    expect(new Set(chapterPages.map((c) => c.quote)).size).toBe(5);
    expect(new Set(chapterPages.map((c) => c.paragraph)).size).toBe(5);
    // Cover tagline + fuller back cover.
    expect(pages[0].paragraph).toContain('never giving up');
    expect(pages[8].paragraph.match(/[^.!?]+[.!?]+/g)!.length).toBeGreaterThanOrEqual(3);
    expect(pages[8].taglines!.join(' ')).toContain('The journey:');
  });
});

describe('emotion arc: surprised close-up + joy of victory (sir, 18 Dec 2026)', () => {
  it('every book N=5..15: surprised close-up, joy of victory, variety, no repeats', async () => {
    const { emotionArcForBook } = await import('../src/data/storyboardFlow');
    for (let n = 5; n <= 15; n++) {
      const arc = emotionArcForBook(n);
      expect(arc).toHaveLength(n);
      const surprised = arc.filter((e) => e.key === 'surprised' || e.key === 'shocked');
      expect(surprised.length).toBeGreaterThanOrEqual(1);
      expect(surprised[0].framing).toContain('CLOSE-UP');
      expect(surprised[0].expression).toContain('SURPRISED');
      const joy = arc[n - 2];
      expect(joy.key).toBe('joy-of-victory');
      expect(joy.expression).toContain('JOY OF VICTORY');
      expect(joy.framing).toMatch(/CLOSE-UP|medium/);
      expect(arc[n - 1].key).toBe('giving-back');
      // 1-2+ close-up face panels per book.
      const closeUps = arc.filter((e) => e.framing.includes('CLOSE-UP'));
      expect(closeUps.length).toBeGreaterThanOrEqual(2);
      // Camera variety: mostly distinct framings, never same twice in a row.
      expect(new Set(arc.map((e) => e.framing)).size).toBeGreaterThanOrEqual(Math.min(n, 5));
      for (let i = 1; i < n; i++) {
        expect(arc[i].key).not.toBe(arc[i - 1].key);
        expect(arc[i].expression).not.toBe(arc[i - 1].expression);
        expect(arc[i].framing).not.toBe(arc[i - 1].framing);
      }
      // Not smiling every panel.
      const smiles = arc.filter((e) => /smile/i.test(e.expression) && !/not a big smile/i.test(e.expression));
      expect(smiles.length).toBeLessThan(n);
    }
  });

  it('prompt carries EMOTION per panel, realism cues, no country, length safe', async () => {
    const { chapterAges } = await import('../src/data/storyboardFlow');
    for (const n of [5, 10, 15]) {
      const plan = storyboardPlan(n);
      const ages = chapterAges(n);
      const panels: StoryboardPanel[] = [
        { kind: 'cover', age: 30, banner: 'K', title: 'T', paragraph: 'sub', scene: 'hero pose', outfit: 'suit', footer: 'f' },
        ...ages.map((age, i) => ({
          kind: 'chapter' as const, age, banner: `CHAPTER ${i + 1}`, title: `T${i + 1}`,
          paragraph: `Paragraph ${i + 1}.`, scene: `scene ${i + 1}`, outfit: 'clothes', footer: 'f',
        })),
        ...(plan.hasBackPanel ? [{ kind: 'back' as const, age: 30, banner: 'THE END', title: 'T', paragraph: 'p', scene: 'wave', outfit: 'suit', footer: 'f' }] : []),
      ];
      const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels, world: 'Doctor world' });
      expect(prompt).toContain('EMOTION RULE');
      expect(prompt).toContain('EMOTION: Surprised');
      expect(prompt).toContain('EMOTION: Joy of Victory');
      expect(prompt).toContain('medium close framing, head and shoulders clearly visible');
      expect(prompt).toContain('EXPRESSIVE FEELING: candid real-life story moment, never a posed portrait');
      expect(prompt).toContain('realistic emotion, activity and posture');
      expect(prompt).toContain('not always at the camera');
      expect(prompt).toContain('NO COUNTRY');
      expect(prompt).not.toMatch(/\bIndia\b|\bIndian\b|flag of/i);
      expect(prompt.length).toBeLessThanOrEqual(30000); // backend storyboard cap
      const framings = [...prompt.matchAll(/Framing: ([^.]+)\./g)].map((m) => m[1]);
      expect(framings).toHaveLength(plan.panels);
      for (let i = 1; i < framings.length; i++) expect(framings[i]).not.toBe(framings[i - 1]);
    }
    // Both flows wire the emotion label into panels.
    for (const f of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      expect(readFileSync(f, 'utf8')).toContain('emotion: emotionForChapter(i,');
    }
  });

  it('PDF contents reflect chapter emotion (surprise, joy of victory)', async () => {
    const { storyboardPdfPages } = await import('../src/engines/storyboardPdf');
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'K', title: 'T', paragraph: 'Sub.', scene: 's', outfit: 'o', footer: 'f', age: 30 },
      ...[8, 12, 18, 24, 30].map((age, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1}`, title: `Title ${i + 1}`,
        paragraph: `Paragraph ${i + 1} complete sentence.`, scene: 's', outfit: 'o', footer: 'f', age,
      })),
    ];
    const pages = storyboardPdfPages(plan, 'Ram the Doctor', panels, {
      coverTitleLines: ['RAM', 'THE DOCTOR'], backHeadingLines: ['READY?'],
      backBlurb: 'Blurb.', backTaglines: [], childName: 'Ram',
    });
    const chapters = pages.filter((p) => p.kind === 'chapter');
    const all = chapters.map((c) => `${c.paragraph} ${c.milestone} ${c.quote} ${c.stageLine}`).join(' ');
    expect(all.toLowerCase()).toContain('surprise');
    expect(all).toContain('joy of victory');
    expect(chapters.some((c) => c.stageLine!.includes('Joy of Victory'))).toBe(true);
    expect(chapters.some((c) => /Surprised/.test(c.stageLine!))).toBe(true);
    for (const c of chapters) {
      const sentences = c.paragraph.match(/[^.!?]+[.!?]+/g) || [];
      expect(sentences.length).toBeGreaterThanOrEqual(6);
      expect(sentences.length).toBeLessThanOrEqual(8);
    }
  });
});
