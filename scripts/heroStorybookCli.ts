// Cinematic Hero Storybook CLI (backend / code only, 18 Dec 2026).
// Run through scripts/hero-storybook.mjs, e.g.
//   node scripts/hero-storybook.mjs --photo kid.jpg --name Aarav --gender boy --age 7 --mission flood --out ./book
// Output folder: photo.jpg, plan.json, prompts.json, pages/*.jpg
// (generated), hd/*.jpg (print masters) and <title>.pdf.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { planHeroBook, type HeroBookOptions } from '../src/data/heroStorybook';
import type { RescueId } from '../src/data/rescueSquadTemplates';
import {
  generateHeroBookImages, heroImageJobs, imageServiceGenerator, type HeroSlot,
} from '../src/engines/heroStorybookPipeline';
import { buildHeroStorybookPdf, jpegFromBytes } from '../src/engines/heroStorybookPdf';

const args = process.argv.slice(2);
const arg = (k: string, d = '') => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const flag = (k: string) => args.includes(`--${k}`);

const API = arg('api', process.env.EKIDDY_API_BASE || 'https://vitalize-storynest.vercel.app');
const OUT = path.resolve(arg('out', 'hero-book-output'));
const HELPER = path.join(process.env.HERO_SCRIPTS_DIR || path.dirname(process.argv[1]), 'hero_hd.py');
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;
const dataUrlBytes = (u: string) => Buffer.from(u.split(',')[1] || '', 'base64');
const py = (...a: string[]) => execFileSync(PY, [HELPER, ...a], { stdio: 'inherit' });

async function describeChild(photoUrl: string): Promise<string | undefined> {
  try {
    const res = await fetch(`${API}/api/generate-story-openai`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'describe', image: photoUrl }),
    });
    const j = await res.json() as { character?: string; description?: string };
    if (!res.ok || !j.character) return undefined;
    // Keep only physical traits: drop the guessed name, clothes and mood
    // (clothes would fight the hero suit, mood fights per-page acting).
    const keep = j.character.split(';').slice(1).map((x) => x.trim())
      .filter((x) => /^(face|hair|eyes|skin|age|build)\b/i.test(x));
    return keep.length ? keep.join('; ') : undefined;
  } catch { return undefined; }
}

async function main() {
  const photoPath = arg('photo');
  if (!photoPath) throw new Error('--photo is required');
  const opts: HeroBookOptions = {
    childName: arg('name', 'Our Hero'),
    gender: arg('gender', 'boy') === 'girl' ? 'girl' : 'boy',
    age: Number(arg('age', '7')),
    missionId: arg('mission', 'flood') as RescueId,
    suitHeroId: arg('suit') || undefined,
  };
  fs.mkdirSync(path.join(OUT, 'pages'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'hd'), { recursive: true });

  // 1. Reference photo: upright, <=1024 px JPEG (the service takes ~1 MB max).
  const photoJpg = path.join(OUT, 'photo.jpg');
  py('prep-photo', path.resolve(photoPath), photoJpg);
  const photoUrl = 'data:image/jpeg;base64,' + fs.readFileSync(photoJpg).toString('base64');

  // 2. Story plan (+ optional look description from the photo).
  const plan = planHeroBook(opts);
  // Photo-only by default: the test run showed the AI description
  // ("curly hair") pulling the hair away from the real photo.
  const childLook = arg('look') || (flag('describe') ? await describeChild(photoUrl) : undefined);
  fs.writeFileSync(path.join(OUT, 'plan.json'), JSON.stringify({ ...plan, childLook }, null, 2));
  fs.writeFileSync(path.join(OUT, 'prompts.json'), JSON.stringify(heroImageJobs(plan, childLook), null, 2));
  console.log(`Plan: "${plan.title}" - ${plan.pages.length} story pages + covers. Look: ${childLook || '(none)'}`);
  if (flag('plan-only')) return;

  // 3. Pictures (reuse any page already on disk so a re-run only fills gaps).
  const existing: Partial<Record<HeroSlot, string>> = {};
  for (const f of fs.readdirSync(path.join(OUT, 'pages'))) {
    const slot = f.replace(/\.jpg$/, '') as HeroSlot;
    existing[slot] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(OUT, 'pages', f)).toString('base64');
  }
  const service = imageServiceGenerator(API);
  const started = Date.now();
  const result = await generateHeroBookImages({
    plan, photo: photoUrl, childLook, concurrency: Number(arg('concurrency', '3')),
    generate: async (req) => {
      if (existing[req.slot]) return existing[req.slot]!;
      const url = await service(req);
      let bytes = dataUrlBytes(url);
      const file = path.join(OUT, 'pages', `${req.slot}.jpg`);
      if (!isJpeg(bytes)) { // PNG from the service: convert once
        const tmp = file.replace(/\.jpg$/, '.src.png');
        fs.writeFileSync(tmp, bytes); py('prep-photo', tmp, file); fs.unlinkSync(tmp);
        bytes = fs.readFileSync(file);
      } else fs.writeFileSync(file, bytes);
      return 'data:image/jpeg;base64,' + bytes.toString('base64');
    },
    onProgress: (slot, ok, err) => console.log(`${ok ? 'OK  ' : 'FAIL'} ${slot} ${err || ''} (${Math.round((Date.now() - started) / 1000)} s)`),
  });
  if (result.failures.length) {
    console.error(`${result.failures.length} picture(s) failed; re-run the same command to fill the gaps.`);
    process.exitCode = 1;
    return;
  }

  // 4. HD print masters + PDF.
  const scale = arg('scale', '2');
  const hdOf = (slot: string) => {
    const out = path.join(OUT, 'hd', `${slot}.jpg`);
    if (!fs.existsSync(out)) py('hd', path.join(OUT, 'pages', `${slot}.jpg`), out, scale);
    return jpegFromBytes(new Uint8Array(fs.readFileSync(out)));
  };
  const pdf = buildHeroStorybookPdf(plan, {
    photo: jpegFromBytes(new Uint8Array(fs.readFileSync(photoJpg))),
    cover: hdOf('cover'),
    back: hdOf('back'),
    pages: plan.pages.map((p) => hdOf(`page-${p.number}`)),
  });
  const pdfPath = path.join(OUT, `${plan.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`);
  fs.writeFileSync(pdfPath, Buffer.from(await pdf.arrayBuffer()));
  console.log(`PDF: ${pdfPath} (${Math.round(fs.statSync(pdfPath).size / 1048576)} MB)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
