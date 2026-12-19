// Animated movie spec for the blackout theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/blackout.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const BLACKOUT_FILM: HeroFilmSpec = {
  themeId: "blackout",
  music: "pulsing electronic beat with heroic strings, sparkling synth chords when the lights return",
  ambience: "rain on the rooftop, electric crackles, a city hum coming back to life",
  ambientMotion: "rain falling through the dark and city lights flickering far away",
  keyMotions: [
    "night rooftop: rain falls as {hero} crouches at the edge, watching sparks pop at the distant power station",
    "inside the power station: {hero} holds the two glowing cables together, bright light ripples across the suit and freezes the falling raindrops",
    "the whole city lights up window by window while {hero} stands on the rooftop smiling, steam drifting from the vents",
  ],
};
