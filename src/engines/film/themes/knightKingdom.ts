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

// The castle's locked description — repeated verbatim wherever the
// castle appears (clips 1, 4 and 7) so it is the same castle.
const CASTLE = 'the tall white castle with blue turrets on the green hill';

// The fog's locked description — repeated verbatim wherever the
// grey fog appears (clips 1 and 2) so it is the same fog.
const FOG = 'a slow grey fog that drinks the colour from everything it touches';

export function buildKnightKingdom(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location in a Bavarian castle kingdom: a tall white storybook castle with blue turrets on a green hill above a colourful half-timbered village, market square and mountain meadows — under bright alpine sunshine. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old knight superhero with a confident smile and expressive eyes. Shining silver knight armor with gold trim, a glowing sun emblem on the chest, silver gauntlets, no helmet, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'kingdom', title: 'The Castle Kingdom', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot gliding over the valley toward the castle.',
      action: `0–5s: a storybook Bavarian valley in bright morning light — ${CASTLE}, and below it a colourful village hanging harvest-festival banners and filling market stalls with red apples and golden pumpkins. 5–10s: over the mountain pass behind the castle, ${FOG} comes creeping in a long grey ribbon. 10–15s: the fog touches the first rooftops and market stalls, and their bright colours fade quietly to grey; the villagers stop and stare.`,
      sound: 'Cheerful alpine horns and strings turning slow and muted, a soft grey hush.',
      narrator: 'In a green valley in Bavaria stood a storybook kingdom, busy hanging banners for the harvest festival. Then a grey fog came creeping over the mountains — a fog that drank the colour from everything it touched!',
    },
    {
      id: 'grey-village', title: 'The Grey Village', durationSec: 8, usePhoto: false,
      camera: 'Low tracking shot moving through the village square.',
      action: `In the village square, ${FOG} rolls between the stalls; banners, apples and flowers fade to grey one by one as it passes, while villagers fan at it with blankets and work the great market bellows to no effect.`,
      sound: 'Creaking bellows, soft grey wind, a muted market bell.',
      narrator: 'The fog stole the red of the apples and the gold of the banners, and no bellows in the kingdom could blow it away!',
    },
    {
      id: 'queen', title: 'Queen Amara', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Queen Amara.',
      action: `Queen Amara, a kind adult woman in a deep-blue royal gown with a small gold crown, stands in the great hall of ${CASTLE}, tall windows behind her showing the grey fog swallowing the valley, and speaks with calm command.`,
      sound: 'A great hall hush, distant wind at the windows.',
      dialogue: { speaker: 'Queen Amara', line: `We need our Knight! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero on the castle steps.',
      action: `0–4s: a dazzling golden sunbeam streaks down from a break in the clouds above ${CASTLE}. 4–9s: the beam becomes the hero, standing tall on the castle steps, a confident smile, the sun emblem already glowing. 9–15s: the hero raises both hands and a warm dome of golden sunlight opens over the castle; the grey fog curls back from it in slow ribbons.`,
      sound: 'Triumphant superhero brass theme, a warm sunlit shimmer, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Knight of the Kingdom, arrived in a beam of morning sun!`
        : 'Just when hope seemed lost, the Knight of the Kingdom arrived in a beam of morning sun!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will bring back the colours!", delaySec: 10 },
    },
    {
      id: 'colour-returns', title: 'The Colour Returns', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot following the hero through the village street.',
      action: 'The hero strides down the village street trailing ribbons of golden sunlight from both gauntlets; wherever the light touches — banners, apples, rooftops, flowers, and the villagers\' own clothes — the colour blooms back in bright waves, red, gold and green.',
      sound: 'Heroic orchestra building to a crescendo, cheering villagers, sparkling chimes.',
      narrator: 'Our hero swept sunlight through every street, and colour bloomed back behind him — red, gold and green, brighter than before!',
    },
    {
      id: 'sprite', title: 'Pip the Sprite', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the little sprite.',
      action: 'Pip, a small fluffy grey cloud-sprite with big round eyes, sits on a village rooftop and gasps with delight as the returning sunlight washes over it and its grey fluff blushes soft pink and gold.',
      sound: 'A tiny delighted squeak, sparkling chimes, warm wind.',
      dialogue: { speaker: 'Pip the Sprite', line: "Colour! Colour everywhere! It's beautiful!", delaySec: 0 },
    },
    {
      id: 'fog-home', title: 'Chasing the Fog Home', durationSec: 10, usePhoto: true,
      camera: 'Tall wide shot from the valley floor up to the highest turret.',
      action: `The hero stands on the tallest turret of ${CASTLE} and holds the glowing sun emblem high; a great warm wind of golden light rolls out over the whole valley and carries the last of the grey fog tumbling back over the mountains, where it thins into ordinary white clouds.`,
      sound: 'A great warm whoosh, triumphant strings, distant festival bells.',
      narrator: 'From the tallest turret, the Knight sent the last of the grey fog tumbling home over the mountains!',
    },
    {
      id: 'festival', title: 'The Harvest Festival', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the dancing crowd up to the hero.',
      action: `0–5s: golden evening light over the village square; the harvest festival blazes with colour — lanterns, dancing families, market stalls heaped with red and gold. 5–11s: the hero stands proudly on the steps of ${CASTLE}, smiling warmly, the sun emblem glowing gently, with Pip the sprite, now soft pink and gold, perched happily nearby. 11–15s: the hero holds the pose under a clear evening sky.`,
      sound: 'Uplifting victory fanfare, cheering crowd, festival music and bells.',
      dialogue: { speaker: 'Hero', line: 'This kingdom is our home, and I will always keep it bright!', delaySec: 1 },
      narrator: 'One young hero. One grey fog. One kingdom, bright again!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'knight-kingdom',
    title: 'The Knight of the Kingdom',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE KNIGHT OF THE KINGDOM',
  };
}
