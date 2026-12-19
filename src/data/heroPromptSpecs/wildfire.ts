// Wildfire - The Frost Wind: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const WILDFIRE_SPEC: HeroPromptSpec = {
  themeId: "wildfire",
  label: "Wildfire",
  heroTitle: "The Frost Wind",
  style: "hyper-realistic cinematic photography, 8K IMAX dramatic environmental blockbuster still, realistic fire physics, smoke scattering, frost condensation, natural grain",
  suitWear: "edges dusted with dark soot and delicate crystalline white hoarfrost creeping outward from gauntlets",
  negative: "cartoon, anime, fake glowing blue magic lasers, CGI cartoon flames, smooth unsooted armor, extra limbs, distorted fingers, text, watermark, logo, blurry face",
  beats: [
    {
      title: "Wall of Embers",
      stage: "Inciting Crisis & Arrival",
      scene: "Apocalyptic realistic wide photograph over a steep arid pine ridge beneath choking blood-orange wildfire sky. Colossal towering 100-foot curtains of roaring orange flames consume burning pine crowns while thick black smoke billows upward, swarming sparks raining down toward desperate yellow fire engines guarding a dark suburban neighborhood downhill. Dropping sharply out of heavy overhead ash clouds, the hero in the red-and-gold suit sweeps downward with sharp trails of icy white freezing condensation streaming briskly from bare gauntlets.",
      camera: "sweeping aerial action wide shot, 24mm anamorphic, dramatic canyon ridge vantage overlooking both fireline and homes, crisp detail across glowing sparks, roaring flame tongues, and incoming hero",
      lighting: "suffocating orange smoke sky casting intense harsh crimson shadows across hillside, heavy airborne ash and bright fiery embers drifting past camera",
      palette: "charred black, apocalyptic orange, ember crimson, smoky ochre, crisp icy white contrail",
    },
    {
      title: "Fire Meets Frost",
      stage: "Peak Action & Climax",
      scene: "Jaw-dropping mid-air cinematic action shot framed sharply along the dividing edge of roaring wildfire. Suspended inches over blazing treetops, the hero in the red-and-gold suit leans powerfully forward throwing both hands wide open, generating a monumental howling natural gale of sub-zero vapor, jagged shimmering ice crystals, and frost-heavy air colliding head-on against towering orange flames. The brutal clash detonates massive billowing turbulent clouds of blinding white hissing steam catching both fierce red firelight and crisp pale arctic chill.",
      camera: "dynamic medium-wide horizontal split composition, 35mm cinema prime, three-quarter tracking side view splitting blazing fire right versus freezing mist left, sharp airborne frost specks and roaring ember curls meeting along glowing center clash wall",
      lighting: "iconic stark warm-cool battle lighting: blazing fire orange blazing across hero's left side, crisp frosty cyan vapor reflecting sharply off right metallic shoulder plate",
      palette: "molten flame orange, glacial frost cyan, exploding steam white, soot charcoal, crimson and gold",
    },
    {
      title: "Silent Snow on Ash",
      stage: "Heroic Resolution & Aftermath",
      scene: "Poignant serene cinematic photograph in crisp cool blue dawn light. Silent blackened charred pine trunks stand softly blanketed in unexpected delicate realistic white hoarfrost and drifting cool misty ground vapor while intact cozy suburban homes shine quietly down the hill below, exhausted firefighters looking silently upward in quiet awe. Perched calmly on a damp frost-rimmed granite outcrop, the hero breathes a visible thin cloud of white vapor as tiny glistening frost crystals melt gently off soot-streaked gold-and-red armor.",
      camera: "wide peaceful narrative shot, 50mm prime, low serene eye-level angle capturing misty forest slope rising past hero, sharp focus on visible hero breath vapor and delicate melting frost textures fading into misty dawn ridge",
      lighting: "gentle silver-blue dawn ambient light catching pale pink morning clouds, crisp lingering frost haze hugging charred silent forest floor",
      palette: "pale dawn blue, frost crystal white, charred ash charcoal, warm cozy home amber, weathered crimson and gold",
    },
  ],
};
