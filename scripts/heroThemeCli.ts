// Themed hero storybook CLI (backend / code only, 18 Dec 2026).
//   node scripts/hero-storybook.mjs --theme blackout --photo kid.jpg --name Aarav --gender boy --age 7
//        [--colours "red and gold"] [--out ./book] [--scale 2]
// Output: photo.jpg, book.json, prompts.json, pages/*.jpg, hd/*.jpg, <title>.pdf
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { THEME_STORIES, type ThemeStory } from '../src/data/heroThemeStories';
import { findHeroTheme } from '../src/data/heroThemes';
import { generateThemeBookImages, outlineThemeStory, prepareThemeBook, themeImageJobs, writeThemeStory } from '../src/engines/heroThemeBook';
import { buildThemeBookPdf } from '../src/engines/heroThemePdf';
import { jpegFromBytes } from '../src/engines/heroStorybookPdf';
import { imageServiceGenerator } from '../src/engines/heroStorybookPipeline';

const args = process.argv.slice(2);
const arg = (k: string, d = '') => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const flag = (k: string) => args.includes(`--${k}`);
const API = arg('api', process.env.EKIDDY_API_BASE || 'https://vitalize-storynest.vercel.app');
const OUT = path.resolve(arg('out', 'hero-theme-book'));
const HELPER = path.join(process.env.HERO_SCRIPTS_DIR || path.dirname(process.argv[1]), 'hero_hd.py');
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const py = (...a: string[]) => execFileSync(PY, [HELPER, ...a], { stdio: 'inherit' });

async function main() {
  const theme = findHeroTheme(arg('theme'));
  if (!theme) throw new Error('unknown --theme (see src/data/heroThemes.ts)');
  const photoPath = arg('photo');
  if (!photoPath) throw new Error('--photo is required');
  fs.mkdirSync(OUT, { recursive: true });
  const gender = arg('gender', 'boy') === 'girl' ? 'girl' : 'boy';
  const age = Number(arg('age', '7'));
  // Story: hand-written, else saved from an earlier run, else the writer service, else the outline backup.
  const storyFile = path.join(OUT, 'story.json');
  let story: ThemeStory | undefined = THEME_STORIES[theme.id];
  if (!story && fs.existsSync(storyFile)) story = JSON.parse(fs.readFileSync(storyFile, 'utf8'));
  if (!story) {
    console.log('Writing the story with the story writer (2-3 minutes)...');
    try { story = await writeThemeStory(API, theme, { gender, age }); } catch (e) { console.error(String(e), '- using the outline backup story'); story = outlineThemeStory(theme); }
    fs.writeFileSync(storyFile, JSON.stringify(story, null, 2));
  }
  const book = prepareThemeBook(story, {
    childName: arg('name', 'Our Hero'), gender, age, suitColours: arg('colours') || undefined,
  });
  for (const d of ['pages', 'hd']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const photoJpg = path.join(OUT, 'photo.jpg');
  py('prep-photo', path.resolve(photoPath), photoJpg);
  const photoUrl = 'data:image/jpeg;base64,' + fs.readFileSync(photoJpg).toString('base64');
  fs.writeFileSync(path.join(OUT, 'book.json'), JSON.stringify(book, null, 2));
  fs.writeFileSync(path.join(OUT, 'prompts.json'), JSON.stringify(themeImageJobs(book), null, 2));
  console.log(`Book: "${book.title}" - ${book.story.pages.length} pages, ${themeImageJobs(book).length} pictures`);
  if (flag('plan-only')) return;

  const pageFile = (slot: string) => path.join(OUT, 'pages', `${slot}.jpg`);
  const service = imageServiceGenerator(API);
  const t0 = Date.now();
  const { failures } = await generateThemeBookImages({
    book, photo: photoUrl, concurrency: Number(arg('concurrency', '3')),
    generate: async (req) => {
      const file = pageFile(req.slot);
      if (fs.existsSync(file)) return 'data:image/jpeg;base64,' + fs.readFileSync(file).toString('base64');
      const url = await service(req);
      const bytes = Buffer.from(url.split(',')[1], 'base64');
      if (bytes[0] === 0xff && bytes[1] === 0xd8) fs.writeFileSync(file, bytes);
      else { const tmp = file + '.png'; fs.writeFileSync(tmp, bytes); py('prep-photo', tmp, file); fs.unlinkSync(tmp); }
      return 'data:image/jpeg;base64,' + fs.readFileSync(file).toString('base64');
    },
    onProgress: (slot, ok, err) => console.log(`${ok ? 'OK  ' : 'FAIL'} ${slot} ${err || ''} (${Math.round((Date.now() - t0) / 1000)} s)`),
  });
  if (failures.length) { console.error(`${failures.length} picture(s) failed; re-run to fill the gaps.`); process.exitCode = 1; return; }

  const scale = arg('scale', '2');
  const hd = (slot: string) => {
    const out = path.join(OUT, 'hd', `${slot}.jpg`);
    if (!fs.existsSync(out)) py('hd', pageFile(slot), out, scale);
    return jpegFromBytes(new Uint8Array(fs.readFileSync(out)));
  };
  const pdf = buildThemeBookPdf(book, {
    photo: jpegFromBytes(new Uint8Array(fs.readFileSync(photoJpg))),
    cover: hd('cover'), back: hd('back'),
    pages: book.story.pages.map((_, i) => { const n = String(i + 1).padStart(2, '0'); return { wide: hd(`p${n}-wide`), close: hd(`p${n}-close`) }; }),
  });
  const pdfPath = path.join(OUT, `${book.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`);
  fs.writeFileSync(pdfPath, Buffer.from(await pdf.arrayBuffer()));
  console.log(`PDF: ${pdfPath} (${Math.round(fs.statSync(pdfPath).size / 1048576)} MB)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
