// Animated movie spec for the volcano theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/volcano.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const VOLCANO_FILM: HeroFilmSpec = {
  themeId: "volcano",
  music: "deep drums and fiery brass, easing into a warm sunset theme",
  ambience: "rumbling mountain, falling ash hiss, crackling cooling rock, village bells at the end",
  ambientMotion: "ash drifting down like grey snow and a warm glow pulsing far away",
  keyMotions: [
    "ash falls like grey snow as families walk down the village lane and {hero} runs uphill toward the glowing mountain",
    "low camera at the glowing river of rock: {hero} presses both hands down and the glow cools into a dark stone wall that turns the river away",
    "crimson sunset: {hero} stands on the cooled ridge watching the lantern-lit village, little sparks rising and fading",
  ],
};
