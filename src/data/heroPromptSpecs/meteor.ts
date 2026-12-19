// Meteor Shower - The Star Catcher: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const METEOR_SPEC: HeroPromptSpec = {
  themeId: "meteor",
  label: "Meteor Shower",
  heroTitle: "The Star Catcher",
  style: "hyper-realistic cinematic photography, 8K IMAX film still, live-action blockbuster aesthetic, practical lighting, natural film grain, subtle lens halation",
  suitWear: "subtle glowing amber-gold energy seams, micro-scratches and heat soot",
  negative: "cartoon, anime, 3D CGI render, plastic skin, flat studio lighting, oversaturated colors, distorted hands, extra limbs, duplicate faces, text, subtitles, watermark, logo, blurry face",
  beats: [
    {
      title: "Fire in the Night Sky",
      stage: "Inciting Crisis & Launch",
      scene: "Photorealistic cinematic wide shot from a crowded metropolitan rooftop observatory at deep twilight. Blazing white-orange meteors tear diagonally across the dark indigo sky, trailing thick luminous vapor smoke above gleaming glass skyscrapers. Stunned civilians look upward, faces warmly illuminated by sky streaks. In the sharp foreground, the superhero in the red-and-gold armored suit launches straight upward into the sky, boots kicking up loose rooftop gravel and a crisp translucent supersonic condensation ring around the shoulders.",
      camera: "ultra-wide establishing action shot, 24mm anamorphic prime, low angle tilting up toward the sky, deep focus keeping foreground hero and distant city skyline sharp",
      lighting: "contrasting cool twilight blue city ambient light with fierce warm amber glow from falling meteors, drifting smoke trails, mild atmospheric dust haze",
      palette: "midnight indigo, burnt amber, crimson red, brushed gold, warm white highlights",
    },
    {
      title: "Catching the Star",
      stage: "Peak Action & Climax",
      scene: "Hyper-realistic high-altitude action close-up inside the upper atmosphere, curved blue-black Earth horizon and scattered city lights barely visible far beneath thin clouds. The hero in the scorched red-and-gold suit braces mid-air, bare gauntlets locked tightly against a massive jagged meteoroid burning bright molten white-orange on entry. Intense physical strain on the hero's determined face, subtle rippling translucent gold kinetic shockwave deflecting roaring plasma flames around the torso, flecks of glowing molten rock shooting sharply past the camera with natural motion blur.",
      camera: "medium dynamic tracking action shot, 35mm cinema lens, Dutch angle hovering off the hero's right shoulder, shallow depth of field focusing on hero's face, gauntlets, and cracked fiery rock",
      lighting: "blinding orange-white plasma under-lighting blasting against metallic gold armor scratches, fierce heat distortion shimmer, tiny incandescent ember streaks",
      palette: "space black, electric sapphire horizon, incandescent white-orange, weathered crimson, molten gold",
    },
    {
      title: "Stardust at Dawn",
      stage: "Heroic Resolution & Aftermath",
      scene: "Breathtaking cinematic still at crisp dawn breaking over the intact city skyline below. Tens of thousands of tiny harmless glowing stardust sparks gently fall like glittering warm snow across quiet golden-lit streets and parks filled with relieved cheering silhouettes looking upward. Floating peacefully above low morning clouds, the hero hovers slightly angled away in calm profile, face smeared faintly with soot, gold chestplate gleaming softly in the first horizontal rays of warm sunrise.",
      camera: "heroic medium-wide shot, 50mm prime, slightly low eye-level aerial shot, natural cinematic bokeh softening distant sparkling city horizon",
      lighting: "soft golden hour rim light outlining suit silhouette, crisp layered morning haze, gentle floating embers catching sunlight",
      palette: "pale peach sunrise, slate blue dawn, metallic brushed gold, deep matte red, glittering warm ivory",
    },
  ],
};
