// Animated movie spec for the meteor theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/meteor.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const METEOR_FILM: HeroFilmSpec = {
  themeId: "meteor",
  music: "soaring orchestral strings with a twinkling celesta, building to a triumphant brass swell",
  ambience: "distant rumble of meteors, wind on the rooftop, a crowd gasping then cheering",
  ambientMotion: "stars twinkling and thin meteor trails sliding slowly across the sky",
  keyMotions: [
    "camera tilts up from the rooftop crowd as {hero} launches into the sky, gravel kicking up and a ring of air bursting around the shoulders, meteors streaking overhead",
    "camera tracks beside {hero} high above the curved Earth, the hero pushes forward with both hands and a golden ripple turns the glowing meteor into harmless sparkles",
    "slow aerial drift at dawn, gentle stardust falls like warm snow over the cheering city while {hero} hovers calmly, cape moving softly in the breeze",
  ],
};
