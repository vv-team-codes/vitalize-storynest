// Earthquake - The Quake Keeper: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const EARTHQUAKE_SPEC: HeroPromptSpec = {
  themeId: "earthquake",
  label: "Earthquake",
  heroTitle: "The Quake Keeper",
  style: "hyper-realistic cinematic photography, 8K IMAX gritty urban survival drama still, authentic crumbling masonry physics, choking dust shafts, raw film grain",
  suitWear: "thickly coated in chalky grey pulverized concrete dust, chipped paint edges, scuffed chestplate and gauntlets",
  negative: "cartoon, anime, smooth spotless armor in rubble, floating concrete chunks, clean glossy studio light, extra limbs, distorted fingers, text, watermark, logo, blurry face",
  beats: [
    {
      title: "When the Ground Breaks",
      stage: "Inciting Crisis & Arrival",
      scene: "Shocking gritty mid-morning urban wide photograph of a bustling sunny downtown street tearing open violently along a fresh jagged black-asphalt fissure. Modern tall glass office facades sway noticeably against bright pale blue sky as thick choking grey concrete dust clouds burst outward from falling masonry and spinning glass shards glittering sharply mid-air. Pushing briskly through stunned fleeing pedestrians outside a crumbling tiled metro stair entrance, the hero in the red-and-gold suit plunges straight downward into smoky underground shadows.",
      camera: "chaotic street-level establishing wide shot, 24mm anamorphic, slightly off-kilter Dutch angle accentuating dizzying trembling street fissure, sharp scattered rubble chunks and jagged cracks rushing toward massive dusty skyscraper canyon",
      lighting: "harsh crisp morning sunlight suddenly dimmed and filtered thick through exploding swirling grey pulverized plaster dust clouds and sparkling suspended glass splinters",
      palette: "concrete dust grey, broken asphalt charcoal, pale blue morning sky, flashing taxi yellow, crimson and gold",
    },
    {
      title: "Pillar of Strength",
      stage: "Peak Action & Climax",
      scene: "Claustrophobic gut-wrenching interior photograph inside a fractured underground tiled concrete subway tunnel. A colossal broken ceiling concrete beam heavy with twisted rusted rebar hangs tilted perilously just feet above frightened huddled commuters crouching tightly against cracked white subway wall tiles. Braced immovably beneath the colossal slab, the hero in the chalky dust-coated red-and-gold suit strains upward with trembling coiled arms, sweat cutting raw dark trails through thick grey dust on face, glowing white fluorescent ceiling tube flickering sharply overhead.",
      camera: "tight tense heroic medium shot, 35mm cinema prime, low trembling ground view highlighting massive crushing concrete mass resting squarely on hero hands, razor-sharp gritty cement grit and strained clenched jaw framed by soft flickering background tunnel shadows",
      lighting: "dramatic shafts of crisp dusty morning sun pouring steeply down through fractured ceiling street grates colliding with flickering sickly cool-green emergency tube bulbs",
      palette: "chalky rubble grey, dirty subway tile white, faint emergency green-amber, soot-covered crimson, scratched gold",
    },
    {
      title: "Still Ground",
      stage: "Heroic Resolution & Aftermath",
      scene: "Moving poignant cinematic photograph in calm quiet late-morning sunlight drifting slowly down over an intact dusty sunlit downtown plaza. Settled concrete rubble rests quietly around rescued commuters sitting safely on curbstones warmly wrapped in reflective foil blankets while paramedics tend minor scrapes nearby. Resting calmly crouched on one knee near a quiet cracked stone fountain edge in foreground, the exhausted dusty hero brushes fine chalky grey rubble slowly off a scuffed metallic gold gauntlet, backlit cleanly by golden shafts piercing quiet settling dust haze.",
      camera: "heroic serene medium-wide portrait, 50mm prime, gentle crouched eye-level perspective connecting viewer intimately with fatigued hero, crisp fine dust particles twinkling on red-and-gold gauntlets melting naturally into soft comforting plaza background bokeh",
      lighting: "gentle warm shafts of forgiving morning sun filtering softly through quiet lingering urban haze, calm peaceful grounded stillness",
      palette: "warm haze amber, chalky soft stone, emergency foil silver, dusty matte red, scuffed warm metallic gold",
    },
  ],
};
