// Animated movie spec for the wildfire theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/wildfire.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const WILDFIRE_FILM: HeroFilmSpec = {
  themeId: "wildfire",
  music: "warm brass and urgent drums answered by icy shimmering strings, ending in a calm hopeful hymn",
  ambience: "crackling forest, wind, a hiss of steam, quiet birdsong at dawn",
  ambientMotion: "smoke drifting high and embers floating far in the distance",
  keyMotions: [
    "over the smoky ridge at dusk {hero} sweeps down from the clouds, trails of icy white mist streaming from the hands",
    "split shot: {hero} throws both hands open and a frosty wind meets the orange glow, huge clouds of white steam rolling up",
    "cool blue dawn: frost sparkles on the quiet trees as {hero} breathes a little cloud of mist, the safe homes glowing below",
  ],
};
