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

// The lantern road's locked description — repeated verbatim wherever
// it appears (clips 1, 2 and 5) so it is the same road throughout.
const LANTERN_ROAD = 'the lantern road, a line of tall golden lanterns marking the safe path through the dunes';

export function buildDesertFalcon(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location in the Sahara at an Egyptian pyramid oasis: endless golden dunes, a great golden pyramid, and a palm oasis with a blue spring pool — under a vast desert sky. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old desert superhero with a confident smile and expressive eyes. Light sand-gold falcon armor with bronze trim, a glowing feather emblem on the chest, wing-like shoulder fins, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'oasis', title: 'The Pyramid Oasis', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot sweeping over the dunes toward the oasis.',
      action: `0–5s: golden dawn over the endless Sahara dunes; a great golden pyramid rises behind a palm oasis and its blue spring pool, and ${LANTERN_ROAD} shines away toward the horizon. 5–10s: far off, a wall of swirling sand — a giant sandstorm — rises and rolls closer. 10–15s: the first golden gusts reach the oasis, palms bending, lanterns swaying and flickering as the storm wall towers nearer.`,
      sound: 'Gentle desert strings and a soft flute turning into rising wind and rushing sand.',
      narrator: 'At the edge of the great Sahara stood a golden pyramid and a palm oasis, where a road of lanterns guided travellers safely home. Then the biggest sandstorm in years came rolling over the dunes!',
    },
    {
      id: 'buried-road', title: 'The Buried Road', durationSec: 8, usePhoto: false,
      camera: 'Low tracking shot racing along the lantern road.',
      action: `The sandstorm sweeps over ${LANTERN_ROAD}; drift by drift, the tall golden lanterns vanish under the sand. Far away in the swirling gold, a friendly little caravan shelters safely behind its camels under bright cloth canopies.`,
      sound: 'Roaring wind, hissing sand, a camel bell muffled by the storm.',
      narrator: 'The storm buried the lantern road under mountains of sand, and the friendly caravan was lost in the swirling gold!',
    },
    {
      id: 'omar', title: 'Omar the Oasis Keeper', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Omar.',
      action: 'Omar, the oasis keeper, a kind adult man in a white desert robe and headscarf, stands in the oasis watchtower holding a signal lantern, shutters rattling in the storm wind, and speaks urgently into the storm.',
      sound: 'Rattling shutters, howling wind, the lantern creaking.',
      dialogue: { speaker: 'Oasis Keeper', line: `We need our Desert Falcon! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero above the oasis.',
      action: '0–4s: a dazzling golden streak dives from the clear sky at the edge of the storm. 4–9s: the streak becomes the hero, hovering above the palm oasis, a pet falcon circling beside, a confident smile. 9–15s: the hero spreads both arms wide and a dome of calm, clear air opens over the oasis; the sandstorm curls away from it like a golden curtain.',
      sound: 'Triumphant superhero brass theme, a falcon\'s cry, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Desert Falcon, came diving out of the morning sky!`
        : 'Just when hope seemed lost, the Desert Falcon came diving out of the morning sky!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will light the way!", delaySec: 10 },
    },
    {
      id: 'parting', title: 'Parting the Storm', durationSec: 15, usePhoto: true,
      camera: 'Smooth high tracking shot flying with the hero over the dunes.',
      action: `The hero flies low over the dunes in one great arc, trailing golden light; the sandstorm parts behind like curtains, and below, the buried lanterns of ${LANTERN_ROAD} pop free of the sand and relight one by one until the whole road shines again.`,
      sound: 'Heroic orchestra building to a crescendo, the storm fading, sparkling chimes.',
      narrator: 'Our hero flew a shining arc over the dunes, parting the storm like curtains, and every buried lantern sprang free and lit the road again!',
    },
    {
      id: 'zahra', title: 'Mistress Zahra', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Mistress Zahra.',
      action: `Mistress Zahra, the caravan leader, a joyful adult woman in bright caravan robes, stands among her camels as the last sand settles, staring in wonder at the relit line of ${LANTERN_ROAD} shining across the dunes.`,
      sound: 'The wind dying away, camel bells, happy caravan voices.',
      dialogue: { speaker: 'Caravan Leader', line: 'The lanterns! I can see the lantern road!', delaySec: 0 },
    },
    {
      id: 'guiding', title: 'Guiding the Caravan', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following the caravan along the lantern road.',
      action: `The hero flies ahead of the little caravan along ${LANTERN_ROAD}, the pet falcon soaring above, while the camels amble happily between the glowing lanterns and the palm oasis grows closer.`,
      sound: 'Warm triumphant strings, camel bells, a falcon\'s cry.',
      narrator: 'The Desert Falcon guided the caravan down the lantern road, all the way home to the palms and the spring!',
    },
    {
      id: 'festival', title: 'The Oasis at Sunset', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the celebrating oasis up to the hero.',
      action: '0–5s: golden sunset at the oasis; families share dates and cool spring water, camels rest in the shade, the great pyramid glowing behind the palms. 5–11s: the hero stands proudly on a dune crest above the spring, smiling warmly, the feather emblem glowing gently, the pet falcon perched on the hero\'s gauntlet. 11–15s: the hero holds the pose under a clear evening sky.',
      sound: 'Uplifting victory fanfare, happy voices, gentle spring water.',
      dialogue: { speaker: 'Hero', line: 'The desert is our home, and I will always guide it kindly!', delaySec: 1 },
      narrator: 'One young hero. One lost caravan. One desert, shining with light!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'desert-falcon',
    title: 'The Desert Falcon',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE DESERT FALCON',
  };
}
