// Animated movie spec for the tsunami theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/tsunami.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const TSUNAMI_FILM: HeroFilmSpec = {
  themeId: "tsunami",
  music: "deep ocean drums and rising strings, bursting into a bright joyful theme with the rainbow",
  ambience: "sea drawing back, gulls, the roar of a wave far away, gentle surf at the end",
  ambientMotion: "sea spray drifting and gulls gliding over the water",
  keyMotions: [
    "sunny beach: families walk uphill as {hero} rises into the air above the empty sand, facing the far-off wave",
    "camera skims beside {hero} along the glassy green wave, a golden ripple curling the crest back out to sea in a rainbow spray",
    "late afternoon: gentle surf around {hero}'s ankles, townspeople waving from the safe pier, warm sunlight on the water",
  ],
};
