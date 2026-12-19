// City Blackout - The Spark Guardian: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const BLACKOUT_SPEC: HeroPromptSpec = {
  themeId: "blackout",
  label: "City Blackout",
  heroTitle: "The Spark Guardian",
  style: "hyper-realistic cinematic photography, 8K IMAX cyberpunk-grounded night thriller still, dramatic practical electrical lighting, rain reflections, natural film grain",
  suitWear: "slick dark wet surfaces reflecting vibrant electric blue-gold arcs across carbon armor plates",
  negative: "cartoon, neon vaporwave aesthetic, anime, plastic CGI lightning, dry glossy flat skin, extra limbs, distorted fingers, text, watermark, logo, blurry face",
  beats: [
    {
      title: "City Gone Dark",
      stage: "Inciting Crisis & Arrival",
      scene: "Stark moody high-altitude night photograph of a massive sprawling rain-drenched metropolis plunged entirely into sudden blackness. Glass skyscraper silhouettes stand pitch dark against low glowing purple-black clouds, only thin eerie ribbons of red car brake lights visible far below on flooded boulevards while a solitary hospital red cross flickers weakly. Perched crouched atop a wet rooftop parapet, the hero gazes intensely across the dark skyline toward sharp erratic white sparks popping from the distant central power substation.",
      camera: "wide moody rooftop establishing shot, 24mm anamorphic, over-the-shoulder perspective framing hero profile against vast darkened city, crisp rain ripples on suit and ledge, sweeping shadowy skyscrapers layered in night rain mist",
      lighting: "near-total darkness punctuated by dim emergency car taillights, soft cold moonlight reflections on dark skyscraper glass, light steady night rain",
      palette: "void obsidian black, muted storm slate, faint emergency crimson, cold silver rain, dim brushed gold",
    },
    {
      title: "The Living Circuit",
      stage: "Peak Action & Climax",
      scene: "Electrifying gritty medium action shot inside a rain-lashed industrial high-voltage electrical substation yard surrounded by towering dark ceramic insulators. Center frame, the hero in the red-and-gold suit stands braced in intense agony and resolve gripping two massive severed smoking copper transformer cables tightly in both gauntlets. Blinding crackling realistic jagged white-and-gold plasma arcs erupt across the chestplate, instantaneously freezing hundreds of falling raindrops sharp like floating bright jewels across dark steel equipment.",
      camera: "dynamic medium hero shot, 35mm cinema prime, low straight-on framing emphasizing radiating electric arc symmetry, razor-sharp focus on tense face, gripping hands, and suspended illuminated raindrops, soft background glow",
      lighting: "blinding high-contrast electric white-gold core flare scorching surrounding shadows, crisp sizzling white steam drifting off hot wet armored chest seams",
      palette: "blazing arc white, electric gold, soot steel black, drenched crimson, crisp cyan reflections",
    },
    {
      title: "Power Restored",
      stage: "Heroic Resolution & Aftermath",
      scene: "Triumphant crisp post-rain midnight panorama from the elevated rooftop edge overlooking the vast modern city roaring completely back to vibrant life. Hundreds of glowing warm golden office windows, shimmering downtown neon streets, and bright lit transit rail lines paint crisp reflections across glistening wet streets below. Standing relaxed beside steaming iron transformer vents, the hero watches silently as gentle residual smoke trails drift off scuffed red-and-gold armor warmly backlit by the glittering awakened skyline.",
      camera: "epic wide rear-three-quarter portrait, 50mm prime, slightly low hero angle centering glowing city expanse across horizon, sharp damp armor details fading smoothly into rich sparkling cinematic bokeh of city lights",
      lighting: "warm expansive multi-source city bounce lighting bathing hero profile, clearing night air mist catching vibrant shimmering street reflections",
      palette: "deep velvet navy, warm window amber, vibrant emerald and cyan bokeh, metallic crimson and gold",
    },
  ],
};
