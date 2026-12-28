// DORMANT THEME — not wired into the UI. Earth Defender is the only
// live theme. This pack follows the approved Production Structure v2
// format exactly (see Earth-Defender-Production-Structure-v2.md):
// 8 single-shot clips, 90 seconds, one locked real place, the hero
// speaking exactly two lines, two supporting characters with one line
// each, storyteller narration in the other windows, narration and
// title never sent to the video model.

import type { CineClip, CineHero, CineScript } from '../cineScript';

const RULES_BLOCK =
  'Nobody is hurt. No narrator voice inside the clip. Only the character line written for this clip is spoken, and only by that character. No on-screen text, subtitles, logos or watermarks.';

// The drill ship's locked description — repeated verbatim wherever
// the ship appears (clips 1 and 5) so it is the same ship in both.
const DRILL_SHIP = 'a massive deep-sea drill ship with a huge spinning drill and tall orange cranes';

export function buildOceanGuardian(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at Miami Beach and the coral reef below it: pastel Art Deco beachfront, white sand and turquoise water above, and beneath the surface a hidden glass-domed reef city among coral gardens — under bright tropical sunshine. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old ocean superhero with a confident smile and expressive eyes. Sleek teal-and-silver ocean armor, a glowing wave emblem on the chest, pearl-white gauntlets that ripple with water light, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'reef-kingdom', title: 'The Reef Kingdom', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot over Miami Beach, then diving gently beneath the turquoise surface.',
      action: `0–5s: a bright, peaceful morning on Miami Beach — pastel Art Deco buildings, white sand, turquoise waves. 5–10s: the camera slips under the water into a hidden reef kingdom: a great glass-domed city among coral gardens, with turtles and rays gliding past. 10–15s: ${DRILL_SHIP} arrives on the surface above; its huge drill lowers toward the dome and the first fine crack shimmers across the glass; the reef fish scatter.`,
      sound: 'Cheerful tropical strings turning into an adventurous orchestral swell, bubbling water, a deep mechanical hum.',
      narrator: "Beneath the turquoise waves off Miami Beach lay a hidden reef kingdom, a glass-domed city of coral and light. One morning, a giant drill ship arrived, hunting for treasure deep below the reef!",
    },
    {
      id: 'alarm', title: 'The Alarm', durationSec: 8, usePhoto: false,
      camera: 'Low angle skimming the surface alongside the harbour patrol boats.',
      action: 'Harbour patrol boats circle the drill ship on the sparkling surface, crews waving signal flags, while below the glass the reef patrol\'s divers tap warning signals on the dome; the great drill keeps sinking closer.',
      sound: 'Boat horns, splashing waves, the deepening hum of the drill.',
      narrator: "The reef patrol raced to stop it, and the harbour boats sounded the alarm, but the great drill kept sinking closer!",
    },
    {
      id: 'warden', title: 'The Reef Warden', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on the reef warden.',
      action: 'Captain Marina, the reef warden, an adult woman in a white-and-teal harbour uniform, stands in the bright Miami marine station before a glowing sonar screen showing the cracking dome, and speaks into her headset.',
      sound: 'Soft sonar pings, quiet station hum.',
      dialogue: { speaker: 'Reef Warden', line: `We need our Ocean Guardian! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero beneath the water.',
      action: '0–4s: a dazzling teal streak swirls down through the sunlit water toward the reef city. 4–9s: the streak becomes the hero, hovering in the water before the great glass dome, a confident smile, coral gardens behind. 9–15s: the hero raises both hands and a vast shimmering bubble shield of water-light wraps around the dome; the drill\'s tip touches it and stops in harmless silver sparks.',
      sound: 'Triumphant superhero brass theme, rushing bubbles, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Ocean Guardian, arrived in a swirl of silver bubbles!`
        : 'Just when hope seemed lost, the Ocean Guardian arrived in a swirl of silver bubbles!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will protect the reef!", delaySec: 10 },
    },
    {
      id: 'repair', title: 'The Great Repair', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot swimming beside the hero.',
      action: `The hero swims up to ${DRILL_SHIP}'s drill and wraps it in ribbons of golden water-light, gently lifting and turning it away from the dome. The hero then presses both palms to the crack in the glass; glowing coral blooms along the crack and seals it until the dome sparkles like new.`,
      sound: 'Heroic orchestra building to a crescendo, flowing water, sparkling chimes.',
      narrator: "Our hero lifted the mighty drill away with ribbons of shining water, then healed the dome's crack until it sparkled like new!",
    },
    {
      id: 'captain', title: 'The Drill Captain', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the drill captain.',
      action: 'The drill ship\'s captain, a kind, weathered adult man in a navy work jacket, stares through his bridge viewing window at the glowing reef city below, amazed, as his crew cut the drill motor behind him.',
      sound: 'The drill motor winding down, gentle waves against the hull.',
      dialogue: { speaker: 'Drill Captain', line: "Whoa! There's a whole city down there! Stop the drill!", delaySec: 0 },
    },
    {
      id: 'guiding', title: 'Guiding the Ship Away', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following the hero and the ship across the surface.',
      action: 'The hero rides a friendly curling wave at the surface, guiding the great drill ship far out to open deep water where its anchor can harm nothing; dolphins leap alongside and the ship drops anchor with a happy splash.',
      sound: 'Joyful strings, leaping dolphin splashes, seagulls.',
      narrator: 'The Ocean Guardian guided the great ship far from the reef, where its anchor could harm nothing at all!',
    },
    {
      id: 'saved', title: 'The Reef Is Safe', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering beach crowd up to the hero.',
      action: '0–5s: golden sunrise light breaks over Miami Beach; families cheer and wave on the white sand, the pastel beachfront bright behind them. 5–11s: the hero rises from the water standing on a gentle friendly wave, smiling warmly, the wave emblem glowing softly, the reef city sparkling far below. 11–15s: the hero holds the pose under a clear blue sky.',
      sound: 'Uplifting victory fanfare, cheering crowd, gentle waves.',
      dialogue: { speaker: 'Hero', line: 'The ocean is our home, and I will always keep it safe!', delaySec: 1 },
      narrator: 'One young hero. One bright reef. One ocean saved!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'ocean-guardian',
    title: 'The Ocean Guardian',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE OCEAN GUARDIAN',
  };
}
