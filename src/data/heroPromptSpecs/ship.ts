// Sinking Ship - The Tide Guardian: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const SHIP_SPEC: HeroPromptSpec = {
  themeId: "ship",
  label: "Sinking Ship",
  heroTitle: "The Tide Guardian",
  style: "hyper-realistic cinematic photography, 8K IMAX maritime thriller still, physical ocean spray realism, authentic submerged lighting, subtle film grain",
  suitWear: "heavily soaked with glistening dark ocean water droplets, foam clinging to joints and gauntlets",
  negative: "cartoon, anime, plastic fake water, CGI dry hero underwater, warped ship windows, distorted hands, extra limbs, text, cruise line logos, watermark, blurry face",
  beats: [
    {
      title: "Flares in Black Water",
      stage: "Inciting Crisis & Arrival",
      scene: "Terrifying realistic stormy night wide shot in violent rolling North Atlantic waves. A colossal illuminated luxury cruise ship lists heavily to port in churning dark ocean swells, red distress flares bursting high across black rainclouds bathing towering wet decks and crowded lifeboat davits in eerie crimson light. Diving cleanly from the dark storm sky, the hero in the red-and-gold suit plunges headfirst toward explosive white foaming surf directly alongside the sinking bow.",
      camera: "sweeping maritime wide shot, 24mm anamorphic, low wave-crest perspective emphasizing colossal towering cruise ship tilt, deep stormy focus across crashing wave spray, diving hero, and listing decks",
      lighting: "moody moonlight fighting dense storm clouds, intense glowing red sky flares contrasting warm yellow interior ship portholes across black tossing water",
      palette: "abyssal ocean black, flare crimson, flickering amber cabin glow, storm foam white, gold armor glint",
    },
    {
      title: "Below the Waterline",
      stage: "Peak Action & Climax",
      scene: "Extraordinary hyper-realistic underwater action photograph lit by fierce amber floodlights slicing downward from ship hull railings above and silver moonlight rippling through violent churning white surface foam overhead. Suspended deep underwater amid swirling bubbles and floating debris, the hero in the drenched red-and-gold suit wedges shoulders and hands flat against jagged torn dark steel hull plating, powerfully bending and pressing shattered plates back shut with tense focused determination visible through churning clear bubbles.",
      camera: "medium dynamic underwater shot, 16mm waterproof dome port, tilted looking upward past rushing hull seams toward shimmering storm surface, sharp detail on glistening suit armor, air bubbles, and torn steel rivets falling rapidly into dark murky depth",
      lighting: "refracted flickering underwater yellow floodlight shafts piercing murky teal sea water, swirling silvery air bubbles, subtle caustic reflections across wet gold armor",
      palette: "murky abyssal teal, electric caustic silver, cold iron grey, subdued crimson, glowing wet gold",
    },
    {
      title: "Calm at First Light",
      stage: "Heroic Resolution & Aftermath",
      scene: "Inspiring cinematic wide photograph as soft peach-and-silver dawn breaks across gradually calming ocean swells. The massive cruise liner rests steadied slightly upright in the distance, flanked by orange coast guard tugboats and a hovering rescue helicopter sending gentle circular ripples across wet surface mist. Closer to frame beside a safely floating full lifeboat, the drenched hero rises chest-deep out of glittering morning surf, seawater streaming down jaw and gleaming metallic red-and-gold armor under tranquil golden sunrise.",
      camera: "medium-wide ocean horizon shot, 50mm prime, just above water surface level looking slightly upward at hero, crystal-clear water droplets off hero's shoulders, rescue ships and bright dawn softly layered in distance",
      lighting: "soft calm golden dawn backlight sparkling off rippling water spray and fine airborne sea mist",
      palette: "dawn rose-gold, calming indigo sea, coast guard orange, deep glistening red, bright reflective gold",
    },
  ],
};
