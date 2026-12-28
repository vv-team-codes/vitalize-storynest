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

// The dragon float's locked description — repeated verbatim wherever
// it appears (clips 1, 2 and 5) so it is the same float throughout.
const FLOAT = 'the giant smiling green dragon parade float with golden horns and a long ribbon tail';

export function buildFirefighterHero(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at a Chicago-style city fairground: a downtown skyline of tall towers behind a riverwalk fair, a great Ferris wheel, parade route and rows of stalls strung with lights — at golden dusk. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old firefighter superhero with a confident smile and expressive eyes. Bold red-and-yellow firefighter armor with silver reflective stripes, a glowing flame emblem on the chest, sturdy gauntlets, no helmet, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'city-fair', title: 'The City Fair', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot sweeping over the fairground toward the parade.',
      action: `0–5s: golden dusk over the riverwalk fair — the great Ferris wheel turning, stalls strung with lights, the downtown towers behind, and the evening parade winding in, led by ${FLOAT}. 5–10s: with a comic 'sproing', the float's little brake spring pops off and bounces away; the driver hops down safely to fetch it. 10–15s: the float begins to roll slowly down the empty parade route on its own, and at the same moment the fair's strings of lights flicker once, twice.`,
      sound: 'Cheerful parade brass and fairground music, a comic spring boing, lights buzzing and flickering.',
      narrator: "In a great city of towers and rivers, the summer fair was the happiest night of the year. But that evening, the dragon float's brake went 'sproing!' — and the lights began to flicker!",
    },
    {
      id: 'rolling', title: 'The Rolling Float', durationSec: 8, usePhoto: false,
      camera: 'Low tracking shot moving alongside the rolling float.',
      action: `${FLOAT} rolls slowly and driverless down the empty parade route, crowds watching safely behind the barriers and pointing; across the fairground a blackout rolls stall by stall, and the great Ferris wheel slows to a stop in the dark.`,
      sound: 'The float\'s wheels rumbling softly, the fair falling quiet, distant city hum.',
      narrator: 'The float rolled on alone, the fair went dark, and the great wheel stopped. The crews tried, but they needed a hero!',
    },
    {
      id: 'chief', title: 'Chief Daniels', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Chief Daniels.',
      action: 'Chief Daniels, the fire chief, a kind adult woman in a dark fire-service jacket, stands in the fairground command tent before a map of the fair, lit by a lantern, a radio at her ear, and speaks with calm command.',
      sound: 'Radio crackle, lantern hum, the quiet dark fair outside.',
      dialogue: { speaker: 'Chief Daniels', line: `We need our Firefighter Hero! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth tracking shot following the hero over the rooftops.',
      action: `0–4s: a dazzling red-and-gold streak arcs over the downtown skyline toward the fair. 4–9s: the streak becomes the hero, landing lightly on the parade route ahead of ${FLOAT}, a confident smile. 9–15s: the hero raises both hands and a wide, soft cushion of golden light glows across the road ahead of the float, like a giant airy pillow.`,
      sound: 'Triumphant superhero brass theme, rushing air, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Firefighter Hero, came flashing over the rooftops!`
        : 'Just when hope seemed lost, the Firefighter Hero came flashing over the rooftops!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will keep the fair shining!", delaySec: 10 },
    },
    {
      id: 'stopping', title: 'Stopping the Float', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot gliding beside the float as it slows.',
      action: `${FLOAT} rolls gently into the hero's cushion of golden light and slows to a soft, perfect stop right at the finish banner, its great head bobbing comically. The hero then spins up to the fair's power tower and presses the flame emblem; strings of lights relight across the whole fairground in waves, and the great Ferris wheel blooms back into colour.`,
      sound: 'Heroic orchestra building to a crescendo, a soft cushioned whoomph, lights chiming back on.',
      narrator: 'Our hero stopped the float with a cushion of light, soft as a pillow, then lit the whole fair again, string by shining string!',
    },
    {
      id: 'sam', title: 'Sam the Parade Marshal', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Sam.',
      action: `Sam, the young parade marshal, a cheerful adult man in a bright marshal's vest with the float's brake spring in his hand, stands safely on the sidewalk beside ${FLOAT}, laughing with relief and giving a big thumbs-up.`,
      sound: 'The crowd cheering, fairground music restarting, the float\'s happy horn.',
      dialogue: { speaker: 'Parade Marshal', line: 'It stopped! Right at the finish line!', delaySec: 0 },
    },
    {
      id: 'parade', title: 'The Parade Goes On', durationSec: 10, usePhoto: true,
      camera: 'Wide shot marching backward ahead of the parade.',
      action: `With its driver back at the wheel and its brake spring refitted, ${FLOAT} rolls proudly in the parade again, bands playing and children dancing along behind the barriers, while the hero leads the way at a happy march, flame emblem glowing.`,
      sound: 'Parade brass in full swing, cheering crowds, dancing feet.',
      narrator: 'With its driver back aboard, the dragon joined the parade again, and the Firefighter Hero led the way!',
    },
    {
      id: 'fireworks', title: 'Fireworks over the Fair', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering fairground crowd up to the hero.',
      action: '0–5s: full night over the fair; fireworks bloom over the skyline and the river, the great Ferris wheel blazing with colour, families cheering below. 5–11s: the hero stands proudly on the fire station steps, smiling warmly, the flame emblem glowing gently, waving up at the fireworks. 11–15s: the hero holds the pose as the grand finale sparkles overhead.',
      sound: 'Uplifting victory fanfare, cheering crowd, fireworks popping and crackling.',
      dialogue: { speaker: 'Hero', line: 'This city is our home, and I will always keep it bright!', delaySec: 1 },
      narrator: 'One young hero. One runaway dragon. One fair, shining brighter than ever!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'firefighter-hero',
    title: 'The Firefighter Hero',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE FIREFIGHTER HERO',
  };
}
