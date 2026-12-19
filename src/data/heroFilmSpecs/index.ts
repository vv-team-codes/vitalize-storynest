// Superhero animated movie specs (19 Dec 2026): one file per theme, the
// same 12 themes and big moments as the storybook (src/data/heroPromptSpecs),
// rephrased for moving pictures. Used by src/engines/heroThemeFilm.ts.
import type { HeroFilmSpec } from './types';
import { METEOR_FILM } from './meteor';
import { TRAIN_FILM } from './train';
import { PLANE_FILM } from './plane';
import { BRIDGE_FILM } from './bridge';
import { SHIP_FILM } from './ship';
import { DAM_FILM } from './dam';
import { BLACKOUT_FILM } from './blackout';
import { WILDFIRE_FILM } from './wildfire';
import { TSUNAMI_FILM } from './tsunami';
import { STORM_FILM } from './storm';
import { VOLCANO_FILM } from './volcano';
import { EARTHQUAKE_FILM } from './earthquake';

export * from './types';
export * from './shots';
export { HERO_FILM_CONFIG } from './config';

export const HERO_FILM_SPECS: Record<string, HeroFilmSpec> = {
  meteor: METEOR_FILM,
  train: TRAIN_FILM,
  plane: PLANE_FILM,
  bridge: BRIDGE_FILM,
  ship: SHIP_FILM,
  dam: DAM_FILM,
  blackout: BLACKOUT_FILM,
  wildfire: WILDFIRE_FILM,
  tsunami: TSUNAMI_FILM,
  storm: STORM_FILM,
  volcano: VOLCANO_FILM,
  earthquake: EARTHQUAKE_FILM,
};

export const heroFilmSpecFor = (themeId: string): HeroFilmSpec | undefined => HERO_FILM_SPECS[themeId];
