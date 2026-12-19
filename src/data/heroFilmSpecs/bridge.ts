// Animated movie spec for the bridge theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/bridge.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const BRIDGE_FILM: HeroFilmSpec = {
  themeId: "bridge",
  music: "deep cellos and steady drums, tension rising then resolving into a bright brass theme",
  ambience: "fog horn, creaking steel, sea waves below, car horns fading",
  ambientMotion: "fog rolling slowly between the steel cables",
  keyMotions: [
    "camera sweeps out of the fog under the big steel bridge as {hero} flies up toward the tilting road",
    "camera looks up past {hero} holding the bent steel beams steady with glowing hands, dust drifting down in shafts of light",
    "sunlight breaks the fog: {hero} stands on a high girder looking down at the safe traffic, mist clearing around the suit",
  ],
};
