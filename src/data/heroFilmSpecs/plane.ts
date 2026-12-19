// Animated movie spec for the plane theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/plane.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const PLANE_FILM: HeroFilmSpec = {
  themeId: "plane",
  music: "wide airy strings and a gentle choir, warm and hopeful with a soaring final chord",
  ambience: "steady jet hum, wind past the hero, soft radio chatter from the pilots",
  ambientMotion: "clouds drifting past and soft contrails streaming",
  keyMotions: [
    "camera flies alongside {hero} beside the gliding plane at golden hour, the hero waves to the pilots through the cockpit window, cape streaming",
    "camera glides with {hero} over the sparkling harbor, arms spread, a ribbon of golden light trailing toward the runway as the plane flies calmly behind",
    "evening runway: the plane rests safely, passengers walk to the buses while {hero} takes a slow proud breath, lights reflecting on wet tarmac",
  ],
};
