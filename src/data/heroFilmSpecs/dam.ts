// Animated movie spec for the dam theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/dam.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const DAM_FILM: HeroFilmSpec = {
  themeId: "dam",
  music: "thunderous drums and strings like rushing water, settling into a peaceful valley theme",
  ambience: "heavy rain, roaring water, cracking concrete in the distance, birds after the storm",
  ambientMotion: "rain falling and mist rising from the river",
  keyMotions: [
    "wide valley shot in the rain: {hero} streaks low toward the cracking dam while the little town glows far below",
    "low camera on the river rocks: {hero} pushes the boulders together and a golden wave of energy turns the water into a side channel",
    "after the storm: sunbeams and a faint rainbow over the valley as {hero} wipes the rain away and smiles at the safe town",
  ],
};
