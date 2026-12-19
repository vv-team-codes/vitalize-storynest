// Falling Plane - The Sky Shield: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const PLANE_SPEC: HeroPromptSpec = {
  themeId: "plane",
  label: "Falling Plane",
  heroTitle: "The Sky Shield",
  style: "hyper-realistic cinematic photography, 8K IMAX live-action film still, authentic aviation aerodynamics, natural lens flare, realistic film grain",
  suitWear: "high-altitude frost and vapor trails, metallic sheen",
  negative: "cartoon, CGI plastic aircraft, anime, extra wings, warped airplane windows, malformed hands, extra limbs, text, airline brand logos, watermark, blurry face",
  beats: [
    {
      title: "Mayday Above the Clouds",
      stage: "Inciting Crisis & Interception",
      scene: "Dramatic high-altitude golden-hour photograph of a twin-engine commercial passenger jet plunging at a steep nose-down bank through bruised amber thunderclouds, dark gray oily smoke pouring from its disabled left turbine. Just meters from the cockpit glass, the hero in the red-and-gold suit plunges straight downward in a tight aerodynamic dive, fierce wind whipping across cheekbones and intense sunset sun reflecting vividly off the polished gold visor/chestplate.",
      camera: "wide aerial chase shot, 35mm anamorphic, slightly tilted tracking angle alongside cockpit fuselage, crisp focus on falling aircraft nose and diving hero against smeared golden cloud banks",
      lighting: "intense blazing horizontal golden-hour sun flaring off brushed aluminum fuselage, heavy dark engine smoke trail cutting sunlit clouds",
      palette: "burnished sunset amber, charcoal smoke, crisp aluminum white, deep crimson, radiant gold",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "At golden hour above glowing amber clouds, a big twin-engine passenger jet glides steadily and level, one engine quiet. {hero} flies alongside a short distance from the cockpit window, waving reassuringly to the pilots, cape streaming in the wind, sunset light reflecting off the suit.", camera: "wide aerial shot, 35mm anamorphic, hero in the foreground with the plane gliding behind, crisp focus on the hero's face", lighting: "warm horizontal golden-hour sun flaring softly off the plane and the suit" },
    },
    {
      title: "Holding the Belly",
      stage: "Peak Action & Climax",
      scene: "Epic upward action shot positioned right underneath the massive descending aircraft belly as distant waterfront city skyscrapers rush dangerously below the wings. The hero in the red-and-gold suit flies flat-backed right below the titanium fuselage near the open landing bay, both gauntlets braced hard against cold riveted metal plates. A realistic subtle shimmering heat-wave-like golden kinetic field ripples smoothly across the underside, catching fine condensation vapor streaming off the flexing jet wings.",
      camera: "dynamic medium-wide underbelly shot, 24mm cinema wide, low upward aerial tilt emphasizing colossal aircraft scale versus human hero, hero and rivets razor-sharp, city skyline sweeping past with realistic velocity blur",
      lighting: "dramatic underside bounce light from bright hazy horizon mixed with glowing amber energy ripples across wet metallic belly skin and thick wingtip contrails",
      palette: "twilight steel blue, golden amber refraction, brushed aircraft silver, vibrant red, warm metallic gold",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "Above sunlit clouds over a sparkling harbor, {hero} flies in the foreground, arms spread wide, guiding the way with a soft ribbon of golden light; far behind, a big passenger plane flies calmly and level toward a distant airport runway.", camera: "dynamic medium-wide aerial shot, 24mm, slightly low angle, the hero large and sharp in the foreground with the plane flying calmly far behind", lighting: "warm sunset light with a gentle golden shimmer from the ribbon of light and soft wingtip contrails" },
    },
    {
      title: "Safe Touchdown",
      stage: "Heroic Resolution & Aftermath",
      scene: "Gritty atmospheric evening photograph on a rain-slicked international airport runway tarmac. The intact commercial airliner rests safely on foam-sprayed concrete with glowing yellow inflatable evacuation slides deployed and flashing red-and-blue fire engine lights reflecting vividly off wet asphalt puddles. Standing slightly off-center in the foreground, the hero catches a steady breath, scuffed gold armor glistening softly under mist and flashing emergency strobes as relieved passengers hurry safely toward rescue buses.",
      camera: "wide narrative composition, 50mm prime, low human eye-level standing behind wet runway reflections, sharp focus on hero profile with softly blurred evacuation scene and glowing bokeh strobe lights",
      lighting: "misty blue evening air punctured by bright alternating red and cyan emergency truck strobes reflecting across shimmering rain-damp tarmac",
      palette: "wet asphalt charcoal, emergency crimson and cyan, cool twilight mist, muted red and gold",
    },
  ],
  writerNote: "Tell the danger in words (a storm, a quiet engine, the pilots' calm voices); never show the plane falling, smoking or tilting steeply, and the hero never touches or holds the plane in flight. The hero flies a short distance beside or ahead of the plane and guides it with a soft glowing cushion of air, while the plane glides steadily and level.",
};
