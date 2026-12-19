// Animated movie spec for the storm theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/storm.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const STORM_FILM: HeroFilmSpec = {
  themeId: "storm",
  music: "rumbling timpani and swirling strings, opening into a radiant choir as the sun breaks through",
  ambience: "howling wind, rain, a far thunderclap, then calm dripping water",
  ambientMotion: "clouds swirling slowly and rain blowing sideways",
  keyMotions: [
    "at the edge of the city a huge swirling storm moves over the fields as {hero} hovers in front of it, cape snapping in the rain",
    "camera tilts up at {hero} holding a shimmering dome of calm air over the towers, lightning flashing far behind",
    "golden sunbeams pour through the parting clouds as {hero} floats down over the shining wet streets",
  ],
};
