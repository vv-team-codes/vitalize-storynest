// Animated movie spec for the earthquake theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/earthquake.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const EARTHQUAKE_FILM: HeroFilmSpec = {
  themeId: "earthquake",
  music: "tense low strings and heartbeat drums, resolving into a gentle warm piano theme",
  ambience: "rumbling ground, falling stones, a subway echo, then quiet morning birds",
  ambientMotion: "dust drifting slowly through shafts of light",
  keyMotions: [
    "the street shakes and dust rises as {hero} moves through the crowd toward the subway entrance",
    "inside the subway: {hero} holds the heavy ceiling beam steady above the commuters, dust floating in shafts of sunlight",
    "quiet plaza: rescued families sit wrapped in silver blankets while {hero} kneels by the fountain and brushes dust from the gloves",
  ],
};
