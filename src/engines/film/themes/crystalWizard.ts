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

// The Light Crystal's locked description — repeated verbatim
// wherever it appears (clips 1, 5 and 7) so it is the same crystal.
const CRYSTAL = "the academy's Light Crystal, a floating gem as big as a lantern, glowing warm gold";

export function buildCrystalWizard(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at a magic academy in Oxford-style stone halls: honey-coloured stone towers and cloisters, a great hall with floating candles, and a tall library tower — at soft magical dusk. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old wizard superhero with a confident smile and expressive eyes. Regal violet wizard robe-armor with silver star trim, a glowing crystal emblem on the chest, elegant gauntlets, no hat, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'academy', title: 'The Magic Academy', durationSec: 15, usePhoto: false,
      camera: 'Slow sweeping shot across the academy quad toward the Crystal Hall.',
      action: `0–5s: a magical dusk at the academy — honey-coloured stone towers, students crossing the quad with glowing books, floating candles lighting the great hall windows. 5–10s: in the Crystal Hall, ${CRYSTAL} turns slowly in its cradle of light, shining warm over the whole school. 10–15s: a smoky-blue streak darts through the hall; the crystal vanishes in a soft puff of shadow, and every light in the academy dims to a cosy gloom.`,
      sound: 'Gentle magical strings and choir turning soft and dim, a tiny mischievous giggle, a puff of shadow.',
      narrator: "Behind honey-coloured stone walls stood a magic academy, lit by a wonderful floating crystal. One evening, a mischievous shadow sprite snatched the crystal — and the whole school went dim!",
    },
    {
      id: 'dim-school', title: 'The Dim School', durationSec: 8, usePhoto: false,
      camera: 'Low tracking shot gliding through the gloom of the library.',
      action: 'In the library tower and the great hall, students hold up little wand-lights in the gloom while the floating candles flicker low; two teachers wave their wands in relighting spells that sparkle once and sputter out.',
      sound: 'Sputtering spell sparks, soft page turns, a quiet magical hush.',
      narrator: 'Without the crystal, every spell of light sputtered and fizzled. The teachers tried, but the gloom was too deep!',
    },
    {
      id: 'headmistress', title: 'Headmistress Wren', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Headmistress Wren.',
      action: 'Headmistress Wren, a kind adult woman in deep-green academic robes, stands in the great hall among the dim floating candles, calm and determined, and speaks with quiet command.',
      sound: 'The hall\'s soft hush, candles flickering, distant tower bells.',
      dialogue: { speaker: 'Headmistress Wren', line: `We need our Crystal Wizard! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero in the great hall doorway.',
      action: '0–4s: a dazzling violet streak of sparkles spirals down the academy tower into the great hall. 4–9s: the streak becomes the hero, standing in the great hall doorway, a confident smile, the crystal emblem glowing like a lantern. 9–15s: the hero raises both hands and a dome of warm golden light opens over the hall; inside it, the floating candles flare back to life one by one.',
      sound: 'Triumphant superhero brass theme with magical chimes, sparkling light.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Crystal Wizard, arrived in a swirl of violet sparkles!`
        : 'Just when hope seemed lost, the Crystal Wizard arrived in a swirl of violet sparkles!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will bring back the light!", delaySec: 10 },
    },
    {
      id: 'trail', title: 'Following the Sparkles', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot following the hero through the library.',
      action: `The hero follows a trail of the sprite's smoky-blue sparkles through the great library, floating books parting politely to let the hero pass, the crystal emblem glowing stronger and stronger near the tower door. At the top of the tower, ${CRYSTAL} glows from behind a curtain of shadow-ribbons, and the hero gently unties the ribbons with beams of warm light.`,
      sound: 'Heroic orchestra building to a crescendo, fluttering pages, sparkling chimes.',
      narrator: "Our hero followed the sprite's sparkly trail through the library, and found the crystal hidden high in the tower!",
    },
    {
      id: 'nib', title: 'Nib the Sprite', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the little sprite.',
      action: 'Nib, a small smoky-blue shadow sprite with big ears and round eyes, sits in the tower room with ears drooping, and pushes the glowing crystal gently forward with both little hands, sorry, as warm light fills the room.',
      sound: 'A tiny apologetic squeak, warm sparkling chimes.',
      dialogue: { speaker: 'Nib the Sprite', line: "It's too dark to play! I'm sorry — take it back!", delaySec: 0 },
    },
    {
      id: 'returns', title: 'The Crystal Returns', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following the crystal down the tower staircase.',
      action: `The hero floats ${CRYSTAL} back down the tower staircase on a cushion of golden light, Nib riding happily on a friendly floating book alongside, and the crystal settles into its cradle in the Crystal Hall and blooms with warm golden light.`,
      sound: 'Warm triumphant strings, fluttering pages, a great soft bloom of light.',
      narrator: 'The Crystal Wizard floated the crystal home, and made a new friend on the way!',
    },
    {
      id: 'celebration', title: 'The Lantern Celebration', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the celebrating quad up to the hero.',
      action: '0–5s: full night over the academy, blazing with warm light; students in the quad release dozens of floating lanterns into the sky, cheering. 5–11s: the hero stands proudly on the great hall steps, smiling warmly, the crystal emblem glowing gently, with Nib the sprite, now glowing soft gold, floating happily nearby. 11–15s: the hero holds the pose as the lanterns rise past the towers.',
      sound: 'Uplifting victory fanfare, cheering students, soft magical chimes.',
      dialogue: { speaker: 'Hero', line: 'This academy is our home, and I will always keep it shining!', delaySec: 1 },
      narrator: 'One young hero. One lost crystal. One academy, shining again!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'crystal-wizard',
    title: 'The Crystal Wizard',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE CRYSTAL WIZARD',
  };
}
