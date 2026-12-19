// Volcano - The Ember Guard: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const VOLCANO_SPEC: HeroPromptSpec = {
  themeId: "volcano",
  label: "Volcano",
  heroTitle: "The Ember Guard",
  style: "hyper-realistic cinematic photography, 8K IMAX dramatic geological disaster still, authentic magma texture, incandescent heat shimmer, gritty ash atmosphere, film grain",
  suitWear: "heavily coated with coarse pale grey volcanic ash, dark soot streaks, faint glowing heat reflection across scorched metal seams",
  negative: "cartoon, anime, neon red fake painted lava, clean shiny dry suit in ash cloud, extra limbs, distorted fingers, text, watermark, logo, blurry face",
  beats: [
    {
      title: "The Mountain Wakes",
      stage: "Inciting Crisis & Arrival",
      scene: "Dramatic gloomy afternoon wide shot of a picturesque coastal island hillside village under falling pale grey volcanic ash drifting gently like heavy dry snow. Behind the terracotta rooftops looms a towering jagged stratovolcano erupting violently with blinding fountains of orange lava shooting high into billowing dark pyroclastic ash plumes cracked internally by stark violet volcanic lightning. Terrified families hurry quickly downhill along cobblestone lanes as the hero in the ash-dusted red-and-gold suit sprints purposefully uphill straight toward the burning ridge.",
      camera: "sweeping village-to-peak wide shot, 24mm anamorphic, low cobblestone street angle tracing fleeing villagers opposite climbing hero, deep focus capturing ash particles on lens, narrow village roofs, and erupting fiery mountain peak",
      lighting: "murky smothered daylight dimmed by falling ash dust, vivid distant orange magma glow contrasting sudden purple static bolts piercing billowing eruption plumes",
      palette: "ash stone grey, terracotta roof brown, eruption incandescent orange, static violet, dusted crimson and gold",
    },
    {
      title: "Wall of Obsidian",
      stage: "Peak Action & Climax",
      scene: "Searing intense low-angle action close-up positioned directly along the encroaching edge of a roaring slow-moving river of viscous cracking orange-red molten lava creeping inches from stone vineyard walls. Braced hard feet-wide against blackened cracking dirt, the hero slams both gauntlets forcefully into glowing viscous rock crust, intense shimmering heat haze distorting swirling falling embers as raw molten lava cracks rapidly solidify outward into thick cooling jagged black basalt obsidian barrier plates deflecting the fiery river safely away.",
      camera: "visceral tight low-angle action shot, 35mm cinema prime, dramatic crouching perspective looking upward straight past glowing magma cracks onto strained hero face, razor-sharp detail on glowing black rock crust, flying orange embers, and soot-streaked sweating jaw",
      lighting: "scorching fierce orange-red under-lighting shining dramatically across dark carbon armor undersides, thick billowing sulfur heat haze, bright floating incandescent ash flakes",
      palette: "incandescent lava orange, crusted basalt black, deep ash soot, fiery crimson glow, scorched metallic gold",
    },
    {
      title: "Crimson Watch",
      stage: "Heroic Resolution & Aftermath",
      scene: "Breathtaking atmospheric wide photograph at dramatic fading volcanic sunset as drifting dark soot clouds thin into radiant magenta-crimson skies. Massive freshly solidified jagged dark obsidian barrier walls cleanly cradle the quiet dying glow of thin lava rivulets redirected far away off barren cliffs crashing softly into booming clouds of white coastal ocean steam. Standing silently in calm vigilant profile atop the dark cooled ridge above the intact safe town, the ash-covered hero overlooks quiet twinkling village lanterns glowing safely below.",
      camera: "heroic sweeping ridge silhouette shot, 50mm prime, low rocky ridge angle framing hero against towering sunset smoke and gleaming sea mist, sharp cooled jagged obsidian textures transitioning calmly toward soft hazy glowing coastal steam horizon",
      lighting: "dramatic vivid crimson sunset backlight outlining strong soot-streaked hero armor contours, tiny faint harmless dying sparks rising cleanly through cooling twilight air",
      palette: "twilight volcanic crimson, cooled obsidian black, glowing distant steam white, quiet lantern amber, deep red and bronze-gold",
    },
  ],
};
