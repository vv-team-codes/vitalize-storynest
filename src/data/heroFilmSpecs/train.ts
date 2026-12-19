// Animated movie spec for the train theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/train.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const TRAIN_FILM: HeroFilmSpec = {
  themeId: "train",
  music: "driving percussion and rising strings that race with the train, easing into a warm hopeful theme",
  ambience: "clatter of steel wheels, wind rushing through the canyon, a long brake hiss",
  ambientMotion: "steam drifting and dust swirling along the tracks",
  keyMotions: [
    "camera races alongside the silver train on the canyon bridge at dusk as {hero} dives from the sky toward the front of the train",
    "low camera on the tracks: {hero} stands in front of the slowing train with a glowing hand raised, sparks fading as the train eases to a gentle stop",
    "calm blue-hour shot: steam curls from the stopped train while {hero} helps a smiling mother and child step down onto the gravel",
  ],
};
