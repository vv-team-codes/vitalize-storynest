// Applies the person's cinematic prompt specs (src/data/heroPromptSpecs,
// 19 Dec 2026) to the 12-page, 2-pictures-per-page Superhero Storybook:
// - the three key moments (crisis, climax, resolution) land on fixed
//   pages; the story writer stages them there and the wide picture of
//   those pages uses the spec's scene, camera, lighting and palette;
// - every picture gets the theme's style and negative prompt, and suit
//   pictures get the theme's suit wear;
// - the spec's red and gold become the suit colours the parent chose.
import { heroPromptSpecFor, type HeroPromptBeat, type HeroPromptSpec } from '../data/heroPromptSpecs';

/** 1-based pages for the crisis, climax and resolution moments. */
export const DEFAULT_KEY_PAGES: [number, number, number] = [6, 10, 11];

export function keyPagesFor(pageCount: number, override?: [number, number, number]): [number, number, number] {
  const k = override || DEFAULT_KEY_PAGES;
  return k.map((p) => Math.min(pageCount, Math.max(1, p))) as [number, number, number];
}

const HERO_PHRASE = /\b(?:the )?(?:solitary |exhausted |ash-covered |drenched |dusty )?(?:(?:superhero|hero) in the (?:[a-z-]+ )*?red-and-gold(?: armored)? suit|red-and-gold hero|dusty red-and-gold hero)\b/gi;
const SUIT_PART = /\b(?:brushed |metallic |scuffed |scorched |scratched |polished |weathered |gleaming )*gold (visor\/chestplate|chestplate|armor|armour|gauntlets?|suit|chest trims|armor scratches)\b/gi;

/** Replace the spec's hard-coded red-and-gold suit with the chosen colours. */
export function adaptSpecText(text: string, colours: string, hero: string): string {
  return text
    .replace(/\{hero\}/g, hero)
    .replace(HERO_PHRASE, hero)
    .replace(/\b(?:red-and-gold|gold-and-red)\b/gi, colours)
    .replace(SUIT_PART, (_m, part: string) => (part === 'visor/chestplate' ? 'suit chestplate' : `suit ${part}`))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Palette with the chosen suit colours named, other colours kept for light and setting. */
export function adaptPalette(palette: string, colours: string): string {
  const p = adaptSpecText(palette.replace(/\b(?:crimson red, brushed gold|crimson and gold|red and gold|sharp red and gold|metallic crimson and gold|rich crimson and gold|weathered crimson and gold|muted red and gold|crisp crimson and gold|dusted crimson and gold)\b/gi, `${colours} (suit)`), colours, 'the hero');
  return `${p}. The suit is ${colours} exactly; any other red or gold here belongs to the light and the setting, never to the suit`;
}

/** The beat as drawn: the filter-friendly version when there is one. */
export const effectiveBeat = (b: HeroPromptBeat): HeroPromptBeat =>
  b.safe ? { ...b, scene: b.safe.scene, camera: b.safe.camera || b.camera, lighting: b.safe.lighting || b.lighting } : b;

export interface SpecPicture {
  spec: HeroPromptSpec;
  beat: HeroPromptBeat;
  /** This picture IS one of the three key moments. */
  key: boolean;
  /** The theme's suit wear applies (from the crisis onwards). */
  wear: boolean;
}

/**
 * Which part of the spec drives a picture.
 * page: 0-based story page, or 'cover' / 'back'.
 */
export function specForPicture(themeId: string, pageCount: number, page: number | 'cover' | 'back', wide: boolean, keyPages?: [number, number, number]): SpecPicture | null {
  const spec = heroPromptSpecFor(themeId);
  if (!spec) return null;
  const beats = spec.beats.map(effectiveBeat) as [HeroPromptBeat, HeroPromptBeat, HeroPromptBeat];
  if (page === 'cover') return { spec, beat: beats[1], key: false, wear: false };
  if (page === 'back') return { spec, beat: beats[2], key: false, wear: true };
  const [k1, k2, k3] = keyPagesFor(pageCount, keyPages);
  const n = page + 1;
  const idx = n === k1 ? 0 : n === k2 ? 1 : n === k3 ? 2 : -1;
  if (idx >= 0) return { spec, beat: beats[idx as 0 | 1 | 2], key: wide, wear: true };
  const beat = n < k1 ? beats[0] : n < k3 ? beats[1] : beats[2];
  return { spec, beat, key: false, wear: n > k1 };
}

/** Key moments for the story writer, with a neutral hero phrase. */
export function keyMomentsFor(themeId: string, pageCount = 12, keyPages?: [number, number, number]) {
  const spec = heroPromptSpecFor(themeId);
  if (!spec) return [];
  const pages = keyPagesFor(pageCount, keyPages);
  return spec.beats.map(effectiveBeat).map((b, i) => ({
    page: pages[i],
    title: b.title,
    stage: b.stage,
    scene: adaptSpecText(b.scene, 'their chosen colours', '{name} in the hero suit'),
    camera: b.camera,
    lighting: b.lighting,
  }));
}
