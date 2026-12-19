// Giant Storm - The Storm Shield: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const STORM_SPEC: HeroPromptSpec = {
  themeId: "storm",
  label: "Giant Storm",
  heroTitle: "The Storm Shield",
  style: "hyper-realistic cinematic photography, 8K IMAX extreme weather blockbuster still, authentic atmospheric supercell physics, rain streaks, natural film grain",
  suitWear: "violently drenched with horizontal rain sheets, sleek dark gleaming wet reflections across armor trims",
  negative: "cartoon, anime, neon glowing bubble sphere, plastic CGI lightning, dry calm hair in gale, extra limbs, distorted fingers, text, watermark, logo, blurry face",
  beats: [
    {
      title: "Darkness in the Corridor",
      stage: "Inciting Crisis & Arrival",
      scene: "Terrifying authentic midwestern severe-weather wide photograph slicing straight down a busy metropolitan skyscraper canyon beneath ominous rotating bruised greenish-black supercell clouds. A colossal violent dusty wedge tornado funnel drops completely onto the downtown boulevard, tearing metallic billboards, shattered glass panes, swirling office papers, and uprooted streetlights violently into roaring air. Suspended steadily dead-center ahead of the advancing funnel, the hero in the rain-soaked red-and-gold suit squares shoulders fearlessly against horizontal blasting rain.",
      camera: "ultra-wide urban disaster shot, 24mm anamorphic, low central street canyon view drawing vertical lines straight into swirling monster funnel, deep stormy focus across flying debris particles, gleaming wet asphalt, and hovering hero",
      lighting: "unnatural brooding tornado-green daytime gloom interrupted by dim flickering car headlights and distant yellow streetlamp flashes across pouring slanted sheets of rain",
      palette: "supercell bruise green, dark asphalt charcoal, dusty swirling grey, muted skyscraper glass, sharp red and gold",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "Under huge swirling green-grey storm clouds at the edge of a modern city, a tall spinning wind column moves across empty fields toward the outskirts. {hero} hovers steadily in front of it, cape snapping in the rain, shoulders squared, the city lights calm behind.", camera: "ultra-wide shot, 24mm anamorphic, low angle, hero centred between the city and the distant storm", lighting: "moody storm light with soft streetlamp glows and slanting rain" },
    },
    {
      title: "Inside the Vortex",
      stage: "Peak Action & Climax",
      scene: "Dizzying high-octane aerial action shot directly inside the roaring chaotic outer wall of the tornado vortex above fragile glass high-rise roofs. Hovering steadfastly with fierce grimace, the hero thrusts both arms high outward generating a crisp hyper-realistic translucent air-pressure compression dome—subtle shimmering heat-distortion optics cleanly parting heavy blowing rain ribbons and pushing airborne twisted metal sheets harmlessly outward around gleaming protected skyscrapers. A massive jagged pure-white fork of lightning blasts dramatically down behind swirling black storm walls.",
      camera: "dramatic low-tilted medium action shot, 35mm cinema wide, steep Dutch upward tilt emphasizing vertical violent storm funnel spiraling around hero, razor-sharp windblown droplets on brow, deflected debris swirling dynamically around soft foreground rim",
      lighting: "blinding split-second jagged white lightning flash backlighting swirling debris wall in intense crisp high contrast against shimmering golden pressure ripples",
      palette: "storm cloud obsidian, blinding lightning white, refracted amber shimmer, drenched crimson, wet gleaming gold",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "High above the city rooftops, {hero} holds both arms up, creating a calm shimmering dome of still air over the towers; rain bends gently around it and the swirling storm clouds slide away; a distant flash of lightning lights the clouds.", camera: "dramatic low-angle medium shot, 35mm, hero sharp against the swirling sky", lighting: "bright lightning flash in the distance and golden shimmer from the dome" },
    },
    {
      title: "Breaking the Clouds",
      stage: "Heroic Resolution & Aftermath",
      scene: "Awe-inspiring cinematic downtown wide photograph capturing magnificent soaring golden crepuscular sunbeams slicing dramatically downward through giant parting slate-grey storm clouds right across glistening rain-soaked boulevards. Safe undamaged glass office towers reflect brilliant warm patches of clean pale sky while amazed tiny figures slowly step out onto shining reflective puddles below. Floating calmly downward out of dispersing storm haze, the hero pauses mid-air bathed completely in glorious vertical shafts of golden sunlight igniting weathered wet red-and-gold armor.",
      camera: "epic wide aerial downward portrait, 50mm prime, slightly below hero height showcasing magnificent towering sunlit skyscraper canyon beneath, sharp luminous suit edges set nicely against soft sparkling atmospheric sunbeams",
      lighting: "intense glorious golden god-rays pouring vertically through dissolving dark wet cloud cover, calm fresh post-storm air glittering cleanly",
      palette: "slate receding storm blue, brilliant crepuscular sun gold, sparkling clear puddles, rich crimson and gold",
    },
  ],
  writerNote: "Show the storm as huge swirling clouds and wind over the edge of the city; no flying debris, broken glass or people in danger in view. The hero shields the city with a calm shimmering bubble of still air.",
};
