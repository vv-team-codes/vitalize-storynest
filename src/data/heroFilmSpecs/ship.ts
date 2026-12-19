// Animated movie spec for the ship theme (19 Dec 2026): rephrased from the
// person's book prompt spec (src/data/heroPromptSpecs/ship.ts) for moving
// pictures. "{hero}" = the child in the chosen hero suit.
import type { HeroFilmSpec } from './types';

export const SHIP_FILM: HeroFilmSpec = {
  themeId: "ship",
  music: "rolling ocean strings with a brave horn melody, calming into soft piano at dawn",
  ambience: "storm waves, rain on the deck, a distant ship horn, bubbling water",
  ambientMotion: "waves rolling and rain sweeping across the water",
  keyMotions: [
    "stormy night: camera rides the waves as {hero} dives from the sky beside the tilted, brightly lit ship",
    "underwater shot: bubbles swirl as {hero} presses the hull plates back together with steady glowing hands, light rays shimmering from above",
    "calm dawn sea: {hero} rises from the water beside a full lifeboat, rescue boats and a helicopter waiting in the soft morning light",
  ],
};
