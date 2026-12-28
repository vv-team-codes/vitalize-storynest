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

// The nursery floe's locked description — repeated verbatim wherever
// it appears (clips 1, 5 and 7) so it is the same floe throughout.
const FLOE = "the nursery's round ice floe, ringed with little coloured flags";

export function buildArcticRescuer(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at an Arctic ice village under the northern lights: colourful wooden houses on the snow, a frozen bay of blue-white ice, and green and violet aurora rippling across the dusk sky. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old arctic superhero with a confident smile and expressive eyes. Warm white-and-ice-blue polar armor with silver trim, a glowing snowflake emblem on the chest, cosy fur-lined gauntlets, the hood down so the face is uncovered, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'ice-village', title: 'The Ice Village', durationSec: 15, usePhoto: false,
      camera: 'Slow sweeping shot across the frozen bay toward the village.',
      action: `0–5s: a peaceful Arctic village at dusk — colourful wooden houses on the snow, the northern lights rippling green and violet overhead, and out on the bay ${FLOE}, where polar bear cubs, seal pups and arctic fox kits play under their keepers' care. 5–10s: a deep, gentle crack runs slowly across the bay ice with a soft rumble. 10–15s: the floe breaks free and begins to drift away from the shore, the little flags fluttering, the baby animals huddling together.`,
      sound: 'Gentle Arctic wind and soft chimes turning into a deep ice crack and quiet rumble.',
      narrator: "Far in the Arctic, under dancing northern lights, a village cared for baby polar animals on the ice. One spring evening, the ice cracked — and the nursery floe began to drift away!",
    },
    {
      id: 'drifting', title: 'The Drifting Floe', durationSec: 8, usePhoto: false,
      camera: 'Low angle skimming the broken channel toward the floe.',
      action: `Villagers paddle boats from the shore toward ${FLOE} as it drifts further into the dusk, but the widening channel is choked with loose chunks of broken ice and the boats can go no further; the cubs huddle in the middle of the floe.`,
      sound: 'Paddles splashing, ice chunks knocking together, wind.',
      narrator: 'The little ones were drifting into the dark, and the boats could not push through the broken ice!',
    },
    {
      id: 'elder-siku', title: 'Elder Siku', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Elder Siku.',
      action: 'Elder Siku, a kind adult woman in a warm red parka with fur trim, stands by the radio in the village hall, the northern lights blazing through the window behind her, and speaks with calm urgency.',
      sound: 'Radio crackle, a kettle humming, wind at the door.',
      dialogue: { speaker: 'Elder Siku', line: `We need our Arctic Rescuer! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth tracking shot gliding over the snow with the hero.',
      action: '0–4s: a dazzling ice-blue streak skims across the snow toward the bay. 4–9s: the streak becomes the hero, standing at the edge of the crack with the aurora rippling overhead, a confident smile. 9–15s: the hero kneels and presses both palms to the ice; a shining bridge of clear blue ice grows sparkling across the channel, all the way to the drifting floe.',
      sound: 'Triumphant superhero brass theme, sparkling ice chimes, a magical shimmer.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Arctic Rescuer, came gliding over the snow!`
        : 'Just when hope seemed lost, the Arctic Rescuer came gliding over the snow!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will bring them home!", delaySec: 10 },
    },
    {
      id: 'bridge', title: 'The Ice Bridge', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot walking beside the hero on the bridge.',
      action: `The hero crosses the shining ice bridge first, tapping each step with light, then guides the baby animals over from ${FLOE}: a polar bear cub riding proudly on a little ice sled the hero pulls, seal pups sliding happily behind, and fox kits trotting in a line, the aurora reflecting in the ice.`,
      sound: 'Heroic orchestra building to a crescendo, happy cub sounds, sparkling ice.',
      narrator: 'Our hero built a bridge of shining ice and led every baby animal across, one careful, happy step at a time!',
    },
    {
      id: 'warden', title: 'Kallik the Ice Warden', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Kallik.',
      action: 'Kallik, the ice warden, a cheerful adult man in an orange snow parka, stands beside his snowmobile at the village end of the bridge, amazed, as the last cubs toddle past him onto the shore.',
      sound: 'The snowmobile idling down, happy animal sounds, cheering starting.',
      dialogue: { speaker: 'Ice Warden', line: 'The ice is holding! The little ones are safe!', delaySec: 0 },
    },
    {
      id: 'new-home', title: 'A New Home on the Shore', durationSec: 10, usePhoto: true,
      camera: 'Wide shot of the shore nursery taking shape.',
      action: `On the safe shore ice, the hero shapes a brand-new nursery: smooth little ice slides and a glowing snow den, and the cubs tumble in happily. With one sweep of light the hero seals the old crack in the bay shut, leaving the ice smooth and whole; ${FLOE} rests empty and harmless far out on the water.`,
      sound: 'Warm strings, playful cub sounds, sparkling chimes.',
      narrator: 'The Arctic Rescuer built the little ones a brand-new nursery on the shore, safe and snug under the lights!',
    },
    {
      id: 'lights', title: 'Under the Northern Lights', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering village crowd up to the hero.',
      action: '0–5s: night over the ice village; the whole village cheers on the snow, waving mittened hands, the baby animals playing on their new ice slides. 5–11s: the hero stands proudly above the nursery, smiling warmly, the snowflake emblem glowing gently, a baby fox kit sitting at the hero\'s feet, the northern lights blazing green and violet across the whole sky. 11–15s: the hero holds the pose under the dancing lights.',
      sound: 'Uplifting victory fanfare, cheering crowd, gentle Arctic wind.',
      dialogue: { speaker: 'Hero', line: 'The ice is our home, and I will always keep it safe!', delaySec: 1 },
      narrator: 'One young hero. One cracking floe. One nursery, safe under the lights!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'arctic-rescuer',
    title: 'The Arctic Rescuer',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE ARCTIC RESCUER',
  };
}
