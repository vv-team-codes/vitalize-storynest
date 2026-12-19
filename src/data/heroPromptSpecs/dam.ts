// Dam Burst - The River Keeper: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const DAM_SPEC: HeroPromptSpec = {
  themeId: "dam",
  label: "Dam Burst",
  heroTitle: "The River Keeper",
  style: "hyper-realistic cinematic photography, 8K IMAX natural disaster blockbuster still, authentic turbulent hydrology, heavy rain realism, natural grain",
  suitWear: "soaked dark with heavy rain, splashed wet mud and silt grit along knees, forearms, and gold chest trims",
  negative: "cartoon, anime, fake smooth gel water, plastic CGI rocks, dry suit in rain, extra limbs, distorted hands, text, watermark, logo, blurry face",
  beats: [
    {
      title: "Concrete Giving Way",
      stage: "Inciting Crisis & Arrival",
      scene: "Dramatic wide establishing shot in a steep pine-covered mountain gorge during torrential storm rain. A monumental concrete arch hydroelectric dam cracks violently down its towering wall as pressurized whitewater cannons erupt dramatically from splitting concrete fractures. Far down the misty valley, a peaceful small town glows with faint warm streetlamps unaware of the imminent surge. Streaking low through horizontal grey sheets of rain, the hero in the red-and-gold suit charges swiftly toward the churning gorge floor.",
      camera: "panoramic landscape disaster shot, 24mm anamorphic, high canyon cliffside overlooking both dam wall and distant town, expansive sharp detail across wet evergreens, exploding concrete wall, and diving hero",
      lighting: "brooding gunmetal storm sky, thick mist rising off roaring water spray, warm pinpoint house lights contrasting icy wet canyon shadows",
      palette: "storm slate grey, deep wet evergreen, muddy white foam, distant warm yellow, crimson and gold",
    },
    {
      title: "Diverting the Torrent",
      stage: "Peak Action & Climax",
      scene: "Earth-shaking low-angle action photograph on the flooded rocky canyon floor. A colossal roaring 60-foot wall of frothy brown floodwater, snapping pine logs, and crashing boulders surges straight toward the camera. Standing planted immovably on slick river granite, the hero in the mud-splattered red-and-gold suit drives massive shattered cliff boulders together with fierce outstretched gauntlets, triggering a sharp kinetic golden shockwave arc deflecting the main fury of water cleanly into a rocky side spillway gorge.",
      camera: "ground-level action wide shot, 28mm cinema wide, dramatic three-quarter front angle capturing towering surging crest behind hero, frozen crystalline water droplets sharp across foreground lens, swirling spray framing hero powerfully",
      lighting: "diffuse rainy daylight pierced by bright fierce amber refraction glow from impact deflection wave, violent blowing mist filling canyon walls",
      palette: "turbulent slate brown, churning foam ivory, wet granite charcoal, kinetic amber glow, crimson and gold",
    },
    {
      title: "Safe Valley",
      stage: "Heroic Resolution & Aftermath",
      scene: "Peaceful breathtaking wide cinematic photograph as bright afternoon sunlight breaks through parting silver rain clouds over the wet valley. Roaring torrent water channels harmlessly far down the rocky bypass gorge behind, sending fine white mist carrying a subtle realistic faint rainbow across dark green cliffs. In the calm foreground standing on a wet mossy boulder, the hero wipes muddy rain from a tired smiling face while looking down over the dry untouched town twinkling softly along the quiet valley floor.",
      camera: "wide heroic landscape shot, 50mm prime, slightly behind and beside hero looking over sweeping restored valley, sharp textures on wet mud-streaked gold suit and damp mossy rock, delicate hazy sunlight layering valley background",
      lighting: "rich post-storm golden sunbeams illuminating glistening wet trees, gentle lingering valley mist, subtle prism rainbow gleam",
      palette: "wet pine emerald, sparkling silver river, clearing storm blue, warm sun gold, weathered crimson",
    },
  ],
};
