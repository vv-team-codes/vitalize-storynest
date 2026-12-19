// Runaway Train - The Rail Runner: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const TRAIN_SPEC: HeroPromptSpec = {
  themeId: "train",
  label: "Runaway Train",
  heroTitle: "The Rail Runner",
  style: "hyper-realistic cinematic photography, 8K IMAX film still, practical stunts aesthetic, raw gritty film grain, realistic metallic textures",
  suitWear: "metallic abrasion marks, dust and scorched spark grime along boots and forearms",
  negative: "cartoon, anime, 3D render, smooth plastic skin, floating unnatural pose, warped rail tracks, distorted fingers, extra limbs, text, logo, watermark, blurry face",
  beats: [
    {
      title: "No Brakes at Dusk",
      stage: "Inciting Crisis & Descent",
      scene: "High-speed photorealistic tracking shot alongside a sleek stainless-steel commuter express train roaring across a tall stone canyon viaduct at deep dusk. Violent orange sparks erupt continuously beneath locked steel wheels as terrified commuters press against softly illuminated interior windows. Overhead against moody dusk mountain peaks, the hero in the red-and-gold suit plunges sharply downward through rushing wind, zeroing in on the front locomotive cab.",
      camera: "wide aerial tracking shot, 28mm anamorphic, three-quarter side angle panning fast with the moving train, crisp subject focus with directional motion blur streaking canyon rock and steel bridge girders",
      lighting: "fading sunset glow over jagged mountains, bright harsh white train headlight beam piercing canyon mist, blazing orange wheel spark arcs",
      palette: "steel silver, slate canyon grey, deep twilight blue, fiery spark orange, crimson and gold",
    },
    {
      title: "Steel Against Rails",
      stage: "Peak Action & Climax",
      scene: "Visceral extreme low-angle front shot set inches off gravel ballast railway ties. The hero in the red-and-gold suit is braced directly in front of the massive rushing dented locomotive nose, hands pressed flat onto buckled front steel panels, back muscles coiled, face locked in grit and ferocious concentration. Armored boots gouge deep white-hot smoking grooves along iron rails, throwing roaring twin sheets of flying orange sparks and choking brake smoke toward the camera lens. Unfinished sheer canyon drop-off barely visible in background glare.",
      camera: "low-angle dynamic hero action shot, 24mm cinema wide, ground-level worm's eye looking directly past sparking boots, razor-sharp focus on hero's face and strained forearms, violent motion blur on exploding spark ribbons",
      lighting: "harsh backlight from shattered dual train headlights illuminating thick billowing smoke, bright flickering orange spark reflections across scarred gold gauntlets",
      palette: "gunmetal iron, fiery molten orange, smoky charcoal, soot-stained red, gleaming gold",
    },
    {
      title: "Inches from the Edge",
      stage: "Heroic Resolution & Aftermath",
      scene: "Calm atmospheric cinematic photograph in cool early blue hour light. The colossal express train sits completely halted, front coupler dangling literally two feet past the snapped edge of the unfinished concrete viaduct over a misty deep canyon river. Wisps of hot cooling steam curl off blackened brakes. On the gravel shoulder beside opened train doors, the dusty red-and-gold hero gently guides a relieved mother carrying a small child down the metal boarding steps, warm amber car lights reflecting off metallic armor.",
      camera: "medium-wide narrative shot, 40mm prime, eye-level slightly angled to reveal cliff drop in background, balanced depth capturing hero, rescued passengers, and sheer canyon edge cleanly",
      lighting: "cool dusk ambient blue contrasting softly with warm tungsten passenger car glows and fading wisps of glowing brake vapor",
      palette: "dusk cobalt, soft tungsten gold, cool steel, dusty crimson, muted canyon pine",
    },
  ],
};
