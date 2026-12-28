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

// The cable car's locked description — repeated verbatim wherever it
// appears (clips 1, 2, 6 and 7) so it is the same car throughout.
const CABLE_CAR = 'the bright red sky cable car hanging over the deep green gorge';

export function buildMountainSkyRanger(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location in a Himalayan alpine village: stone houses strung with colourful prayer flags, terraced green fields, and sky cable cars crossing a deep gorge between snowy peaks — under crisp mountain sunshine. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old sky ranger superhero with a confident smile and expressive eyes. Smart crimson sky-ranger armor with silver trim, a glowing wing emblem on the chest, feather-light gauntlets, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'village', title: 'The Mountain Village', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot gliding over the village toward the gorge.',
      action: `0–5s: a golden dawn over the Himalayan village — stone houses, fluttering prayer flags, terraced fields — and ${CABLE_CAR} gliding across on its morning run. 5–10s: high on a far slope, a field of snow slips and slides in a great white wave, far from every house, pouring into the mountain pass. 10–15s: a cloud of snow-dust drifts over the gorge; the cable car slows gently and stops mid-gorge, its family of passengers waving calmly from the windows.`,
      sound: 'Cheerful mountain flutes and bells turning into a deep, soft avalanche rumble and settling snow.',
      narrator: 'High in the Himalayas, a village of stone houses sent its bright red cable car across the gorge every morning. One dawn, the mountain shrugged — and an avalanche filled the pass with snow!',
    },
    {
      id: 'stuck', title: 'Stuck in the Sky', durationSec: 8, usePhoto: false,
      camera: 'Low angle from the gorge path looking up at the cable car.',
      action: `High above the gorge, ${CABLE_CAR} hangs still on its cable, the family inside waving calmly; far below, the village's supply sleds stand stopped at the snow-buried pass, and in the station house the great cable wheel will not turn.`,
      sound: 'Wind over the gorge, a creaking cable, distant sled bells.',
      narrator: 'The cable car hung still in the sky, and the pass was buried deep. The village tried, but no wheel and no rope could move it!',
    },
    {
      id: 'tenzin', title: 'Tenzin the Operator', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Tenzin.',
      action: 'Tenzin, the cable-car operator, a kind adult man in a warm mountain jacket, stands in the station house beside the great cable wheel and its levers, the gorge and the stopped cable car visible through the window, and speaks urgently into the station radio.',
      sound: 'Radio crackle, wind at the window, the cable humming faintly.',
      dialogue: { speaker: 'Cable-Car Operator', line: `We need our Sky Ranger! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero beside the cable car.',
      action: `0–4s: a dazzling crimson streak soars between the snowy peaks toward the gorge. 4–9s: the streak becomes the hero, hovering beside ${CABLE_CAR} and smiling in at the family through the window. 9–15s: the hero raises both hands and ribbons of warm golden light melt a safe, clear channel through the snow-dust, sweeping the cable line clean of snow.`,
      sound: 'Triumphant superhero brass theme, rushing mountain wind, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Mountain Sky Ranger, came soaring between the peaks!`
        : 'Just when hope seemed lost, the Mountain Sky Ranger came soaring between the peaks!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will bring everyone home!", delaySec: 10 },
    },
    {
      id: 'clearing', title: 'Clearing the Pass', durationSec: 15, usePhoto: true,
      camera: 'Smooth wide tracking shot following the hero over the pass.',
      action: 'The hero flies down to the buried pass and sweeps great arcs of golden light; the snow lifts in sparkling clouds and settles neatly into two smooth white walls, opening the road clear from ridge to ridge while the sled drivers below cheer and ring their bells.',
      sound: 'Heroic orchestra building to a crescendo, sparkling snow, jingling sled bells.',
      narrator: 'Our hero swept the snow into two sparkling walls and opened the pass, until the road shone clear from ridge to ridge!',
    },
    {
      id: 'dolma', title: 'Mrs. Dolma', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Mrs. Dolma inside the cable car.',
      action: `Mrs. Dolma, a joyful adult woman in a warm woven shawl, sits inside ${CABLE_CAR} with her two children pressed smiling to the glass, waving with relief as the car gives a gentle lurch and begins to glide.`,
      sound: 'The cable humming back to life, happy children\'s voices, wind.',
      dialogue: { speaker: 'Mrs. Dolma', line: "We're moving! The Sky Ranger is bringing us home!", delaySec: 0 },
    },
    {
      id: 'guiding', title: 'Guiding the Cable Car', durationSec: 10, usePhoto: true,
      camera: 'Wide shot flying alongside the cable car across the gorge.',
      action: `The hero flies alongside ${CABLE_CAR} all the way across the deep green gorge, one hand steadying it lightly, the children waving from the windows, until it docks smoothly at the village station to cheers from the platform.`,
      sound: 'Warm triumphant strings, the cable humming, cheering from the platform.',
      narrator: 'The Sky Ranger flew beside the cable car all the way across, and brought it home to a cheering station!',
    },
    {
      id: 'flying-again', title: 'The Village in the Sky', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering platform up to the hero.',
      action: `0–5s: golden evening over the village station; families cheer on the platform, prayer flags fluttering bright, supply sleds arriving through the cleared pass below. 5–11s: the hero stands proudly on the station platform edge, smiling warmly, the wing emblem glowing gently, cable cars gliding both ways over the gorge behind and snowy peaks beyond. 11–15s: the hero holds the pose under a clear evening sky.`,
      sound: 'Uplifting victory fanfare, cheering crowd, prayer-flag flutter and bells.',
      dialogue: { speaker: 'Hero', line: 'These mountains are our home, and I will always watch over them!', delaySec: 1 },
      narrator: 'One young hero. One blocked pass. One village, flying again!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'mountain-sky-ranger',
    title: 'The Mountain Sky Ranger',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE MOUNTAIN SKY RANGER',
  };
}
