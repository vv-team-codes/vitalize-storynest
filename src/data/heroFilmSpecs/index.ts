// Superhero animated movie specs (19 Dec 2026). The JSON video prompt specs
// live in json/video-prompts.json: 14 scenes (shot size, lens, angle,
// movement, motion, expression, lighting, music cue) and, for each of the
// 12 themes, its setting, background motion, music, sounds, colour grade
// and three big moments. Used by src/engines/heroThemeFilm.ts.
import raw from './json/video-prompts.json';
import type { FilmPromptSpecs, FilmThemeSpec } from './types';

export * from './types';
export { HERO_FILM_CONFIG } from './config';

export const FILM_PROMPTS = raw as unknown as FilmPromptSpecs;
export const FILM_NEGATIVE = FILM_PROMPTS.Negative;
export const heroFilmSpecFor = (themeId: string): FilmThemeSpec | undefined => FILM_PROMPTS.themes[themeId];
