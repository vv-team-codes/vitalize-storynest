// Superhero Storybook cinematic prompt specs (the person, 19 Dec 2026):
// one file per theme, three key moments each (crisis, climax, resolution).
// The story writer stages these moments in the book and the picture
// prompts copy their style, camera, lighting, palette and negatives.
// See src/engines/heroPromptSpec.ts for how they are applied.
import type { HeroPromptSpec } from './types';
import { METEOR_SPEC } from './meteor';
import { TRAIN_SPEC } from './train';
import { PLANE_SPEC } from './plane';
import { BRIDGE_SPEC } from './bridge';
import { SHIP_SPEC } from './ship';
import { DAM_SPEC } from './dam';
import { BLACKOUT_SPEC } from './blackout';
import { WILDFIRE_SPEC } from './wildfire';
import { TSUNAMI_SPEC } from './tsunami';
import { STORM_SPEC } from './storm';
import { VOLCANO_SPEC } from './volcano';
import { EARTHQUAKE_SPEC } from './earthquake';

export * from './types';
export { SPEC_SUIT_BASE, SPEC_CONSISTENCY } from './shared';

export const HERO_PROMPT_SPECS: Record<string, HeroPromptSpec> = {
  meteor: METEOR_SPEC,
  train: TRAIN_SPEC,
  plane: PLANE_SPEC,
  bridge: BRIDGE_SPEC,
  ship: SHIP_SPEC,
  dam: DAM_SPEC,
  blackout: BLACKOUT_SPEC,
  wildfire: WILDFIRE_SPEC,
  tsunami: TSUNAMI_SPEC,
  storm: STORM_SPEC,
  volcano: VOLCANO_SPEC,
  earthquake: EARTHQUAKE_SPEC,
};

export const heroPromptSpecFor = (themeId: string): HeroPromptSpec | undefined => HERO_PROMPT_SPECS[themeId];
