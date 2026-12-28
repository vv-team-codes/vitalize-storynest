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

// The Sunbeam's locked description — repeated verbatim wherever the
// ship appears (clips 1, 2 and 5) so it is the same ship throughout.
const SUNBEAM = 'the friendly tall ship Sunbeam, with cream sails and a golden sun painted on its bow';

export function buildPirateCaptain(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at a Caribbean treasure island: a turquoise lagoon, palm-fringed coves, a wooden dock village and tall ships at anchor — under bright tropical sunshine. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old pirate captain superhero with a confident smile and expressive eyes. Smart navy-and-red captain's coat-armor with gold braid, a glowing anchor emblem on the chest, sturdy sea gauntlets, no hat, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'treasure-island', title: 'Treasure Island', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot gliding over the turquoise lagoon toward the island.',
      action: `0–5s: a jewel-green Caribbean island in a turquoise lagoon, palms swaying, the dock village bright in the sun. 5–10s: ${SUNBEAM} sails in proudly, loaded with treasure chests of fruit, toys and storybooks. 10–15s: at the lagoon's mouth a whirlpool storm spins up out of the calm; the ship tilts gently and comes to rest on the reef, its crew waving calmly from the deck.`,
      sound: 'Cheerful sea shanties and strings turning into swirling wind and splashing water.',
      narrator: "On a jewel-green island in the Caribbean, the friendly ship Sunbeam brought treasure and treats to everyone. Then a whirlpool storm spun up at the lagoon's mouth!",
    },
    {
      id: 'trapped', title: 'Trapped on the Reef', durationSec: 8, usePhoto: false,
      camera: 'Low angle skimming the lagoon alongside the rescue boats.',
      action: `Rescue rowboats from the island circle ${SUNBEAM} where it rests on the reef, but the whirlpool at the lagoon's mouth spins each boat gently away before it can tie on a rope.`,
      sound: 'Swirling water, creaking oars, seagulls crying.',
      narrator: 'The Sunbeam rested on the reef, and the whirlpool spun every rescue boat away! The islanders tried, but the sea was too swirly!',
    },
    {
      id: 'harbour-master', title: 'The Harbour Master', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on the harbour master.',
      action: 'Harbour Master Lucia, an adult woman in a white harbour uniform with gold braid, stands in the lighthouse signal room, the storm light flashing beyond the window and the trapped ship visible far below, and speaks into her signal radio.',
      sound: 'Radio crackle, the lighthouse lamp turning, distant swirling wind.',
      dialogue: { speaker: 'Harbour Master', line: `We need our Pirate Captain! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth tracking shot racing across the waves with the hero.',
      action: `0–4s: a dazzling gold-and-teal streak races across the lagoon waves. 4–9s: the streak becomes the hero, standing proudly on the prow of a small swift ship, a confident smile, the island bright behind. 9–15s: the hero raises both hands and a ring of golden light spreads across the water around ${SUNBEAM}, calming it into a smooth shining circle.`,
      sound: 'Triumphant superhero brass theme, rushing waves, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the youngest Pirate Captain, came racing over the waves!`
        : 'Just when hope seemed lost, the youngest Pirate Captain came racing over the waves!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will calm the sea!", delaySec: 10 },
    },
    {
      id: 'calming', title: 'Calming the Whirlpool', durationSec: 15, usePhoto: true,
      camera: 'Smooth circling shot following the hero around the whirlpool.',
      action: `The hero's little ship sails in a spiral around the whirlpool, trailing ribbons of golden light; the whirlpool slows, unwinds and dissolves into harmless sparkles. The hero presses the anchor emblem, and one great friendly wave rolls under ${SUNBEAM} and lifts it gently off the reef until it floats free.`,
      sound: 'Heroic orchestra building to a crescendo, swirling water settling, sparkling chimes.',
      narrator: 'Our hero sailed rings of golden light around the whirlpool until it unwound into sparkles, and one great kind wave lifted the Sunbeam free!',
    },
    {
      id: 'captain-rosa', title: 'Captain Rosa', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Captain Rosa.',
      action: `Captain Rosa, a joyful adult woman in a red sea coat, stands on the deck of ${SUNBEAM}, laughing with relief as her crew cheers and the ship rides free on the calm water.`,
      sound: 'Cheering crew, gentle waves, the ship\'s bell ringing.',
      dialogue: { speaker: 'Captain Rosa', line: "We're floating free! The Captain saved us!", delaySec: 0 },
    },
    {
      id: 'guiding', title: 'Guiding Her Home', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following both ships through the reef channel.',
      action: `The hero's little ship leads ${SUNBEAM} through the winding reef channel into the calm lagoon, dolphins leaping alongside and islanders waving from the wooden dock ahead.`,
      sound: 'Warm triumphant strings, dolphin splashes, distant cheering.',
      narrator: 'The Pirate Captain guided the Sunbeam safely through the reef, into the calm blue lagoon!',
    },
    {
      id: 'shared', title: 'The Treasure Is Shared', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering dock crowd up to the hero.',
      action: `0–5s: golden evening light on the island dock; families cheer as the Sunbeam's treasure chests are opened and shared — fruit, toys and storybooks for everyone. 5–11s: the hero stands proudly on a dock post above the crowd, smiling warmly, the anchor emblem glowing gently, ${SUNBEAM} at anchor behind. 11–15s: the hero holds the pose under a clear evening sky.`,
      sound: 'Uplifting victory fanfare, cheering crowd, gentle harbour waves.',
      dialogue: { speaker: 'Hero', line: 'The sea is our home, and I will always sail it kindly!', delaySec: 1 },
      narrator: 'One young hero. One wild whirlpool. One island, laughing again!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'pirate-captain',
    title: 'The Pirate Captain',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE PIRATE CAPTAIN',
  };
}
