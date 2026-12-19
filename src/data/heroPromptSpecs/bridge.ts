// Collapsing Bridge - The Iron Heart: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const BRIDGE_SPEC: HeroPromptSpec = {
  themeId: "bridge",
  label: "Collapsing Bridge",
  heroTitle: "The Iron Heart",
  style: "hyper-realistic cinematic photography, 8K IMAX disaster drama still, grounded structural realism, practical wet weather textures, fine grain",
  suitWear: "wet metallic sheen, streaks of orange rust dust and grey concrete debris across gauntlets and shoulders",
  negative: "cartoon, anime, 3D CGI look, floating cars, rubbery steel cables, smooth dry textures, extra limbs, distorted hands, text, watermark, logo, blurry face",
  beats: [
    {
      title: "Snapping Steel",
      stage: "Inciting Crisis & Arrival",
      scene: "Moody overcast morning photograph of a towering red-orange steel suspension bridge disappearing into rolling bay fog. Thick vertical hanger cables snap violently mid-frame, hurling shards of wet asphalt as the concrete deck tilts sharply downward above churning grey ocean water. Stranded headlights shine through dust around a tilted yellow commuter bus near the cracked gap. Breaking swiftly out of low drifting marine fog, the hero in the red-and-gold suit rockets down beneath the crumbling roadway.",
      camera: "epic establishing disaster wide shot, 24mm anamorphic, sweeping aerial angle positioned slightly below tilted bridge deck, expansive deep depth showing fog-wrapped towers, tilting cars, and incoming hero",
      lighting: "diffuse cold overcast daylight filtered through heavy coastal fog, warm amber hazard blinkers and headlights piercing drifting dust clouds",
      palette: "cold fog slate, choppy sea grey, oxidized bridge rust, school-bus yellow, crimson and gold",
    },
    {
      title: "Shoulder Against the Span",
      stage: "Peak Action & Climax",
      scene: "Raw visceral upward action close-up tucked right underneath the dark trembling steel truss girders. The hero in the red-and-gold suit stands planted firmly across cracked concrete pilings, massive straining arms hoisted overhead gripping buckled rusted I-beams while locking two snapped iron tension cables together across shoulder armor. Rainwater, orange rust flakes, and gritty grey concrete dust cascade straight onto the hero's gritted jaw and brow while blinding yellow headlights shine dramatically down through narrow jagged cracks above.",
      camera: "tight low-angle dramatic action shot, 35mm cinema prime, steep upward look straight past hero's bracing torso into cracked deck, hero face, straining gauntlets, and dripping rust dust sharp, distant lower truss falling into murky fog",
      lighting: "stark cold shafts of overcast daylight slicing downward between crumbling slabs, dense airborne concrete powder illuminated clearly by glowing traffic headlights",
      palette: "dark iron charcoal, rust ochre, chalky concrete grey, crimson armor, scratched metallic gold",
    },
    {
      title: "Held Fast",
      stage: "Heroic Resolution & Aftermath",
      scene: "Stirring midday cinematic photograph as soft coastal sunlight pierces dispersing silver fog across the wide sparkling bay. The massive bridge deck hangs temporarily reinforced and stabilized with heavy locked beams as emergency paramedics and pedestrians safely clear off to solid shoreline far below. Standing silently perched atop an upper weathered steel girder crossbeam, the hero looks calmly down over the saved bay traffic, mist clearing softly around rust-dusted red-and-gold armor catching crisp silver-gold sunbeams.",
      camera: "heroic elevated wide portrait, 50mm prime, slightly below hero height framing sweeping sunlit bay and shoreline behind, clean hero silhouette and girder sharp, shimmering bay and distant city softly atmospheric",
      lighting: "crisp pale sunlight breaking cleanly through parting sea fog, soft golden highlights shimmering across wet metallic bridge paint and hero shoulders",
      palette: "misty silver-blue, sparkling bay cyan, weathered steel rust, brushed gold, deep matte red",
    },
  ],
};
