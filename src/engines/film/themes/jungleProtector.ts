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

// The great kapok tree's locked description — repeated verbatim
// wherever it appears (clips 1, 5 and 8) so it is the same tree.
const KAPOK = 'the great kapok tree at the heart of the canopy village, its crown wider than a football field';

export function buildJungleProtector(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location in the Amazon rainforest: a canopy village of wooden walkways and treehouses high in the giant kapok trees, a winding brown river below and a sunny animal sanctuary in a forest clearing — under warm tropical light. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old jungle superhero with a confident smile and expressive eyes. Rugged emerald explorer armor with vine-green trim, a glowing leaf emblem on the chest, sturdy vine-weave gauntlets, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'canopy-village', title: 'The Canopy Village', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot gliding over the rainforest canopy toward the village.',
      action: `0–5s: a golden dawn over the endless green Amazon canopy, mist curling between the trees, scarlet macaws gliding past ${KAPOK} and its treehouses and walkways. 5–10s: dark storm clouds roll over the canopy and the first heavy rain begins to fall. 10–15s: the river below swells and churns, rising toward the animal sanctuary in its clearing; the little animals look up at the rain.`,
      sound: 'Cheerful jungle birdsong and soft drums turning into rolling thunder and heavy rain.',
      narrator: 'High in the Amazon rainforest stood a village in the treetops, and below it, a sanctuary where rescued animals played. Then the greatest storm in years came roaring over the jungle!',
    },
    {
      id: 'rising-river', title: 'The Rising River', durationSec: 8, usePhoto: false,
      camera: 'Low angle skimming the floodwater across the sanctuary clearing.',
      action: 'The flooded river swirls through the sanctuary clearing; baby capybaras, a baby sloth and two parrots huddle stranded on a floating log and tiny grass islands, while villagers paddle rescue boats against a current that keeps pushing them back.',
      sound: 'Rushing floodwater, rain, splashing oars.',
      narrator: 'The river rose and rose, scattering the little animals across the flood. The rescue boats tried, but the current was too strong!',
    },
    {
      id: 'elder', title: 'The Village Elder', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on the village elder.',
      action: 'Elder Marisol, a kind adult woman with silver-streaked hair in a woven rain shawl, stands in the treehouse lodge of the canopy village, looking down through the rain at the flooded sanctuary, and speaks into a hand radio.',
      sound: 'Rain on the wooden roof, distant thunder, radio crackle.',
      dialogue: { speaker: 'Village Elder', line: `We need our Jungle Protector! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth tracking shot following the hero through the canopy.',
      action: `0–4s: a dazzling emerald streak swings through the rain-washed canopy on a vine of light. 4–9s: the streak becomes the hero, standing sure-footed on a great branch of ${KAPOK} above the flooded sanctuary, a confident smile. 9–15s: the hero raises both hands and giant glowing leaves unfold like umbrellas over the stranded animals; the rain bounces off in silver sparkles.`,
      sound: 'Triumphant superhero brass theme, rushing leaves, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Jungle Protector, came swinging through the storm!`
        : 'Just when hope seemed lost, the Jungle Protector came swinging through the storm!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will protect the jungle!", delaySec: 10 },
    },
    {
      id: 'bridges', title: 'The Leaf Bridges', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot gliding beside the hero along the bridges.',
      action: `The hero weaves glowing bridges of vine and giant leaves from tree to tree across the flood; the animals cross one by one — capybaras in a line, parrots fluttering alongside, and a baby sloth riding safely on the hero's arm. The hero presses both palms to ${KAPOK} and a wave of golden-green light pulses out; the storm clouds begin to part.`,
      sound: 'Heroic orchestra building to a crescendo, rustling leaves, happy animal chatter.',
      narrator: 'Our hero wove bridges of vine and leaf across the water, guiding every animal home, until the storm itself drifted away!',
    },
    {
      id: 'pilot', title: 'The River Pilot', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the river pilot.',
      action: 'Tomé, the riverboat pilot, a cheerful adult man in a yellow rain jacket, stands in his boat on the calming river, amazed, as the last animals cross the glowing bridge behind him.',
      sound: 'The river settling, rain easing to drips, distant birdsong returning.',
      dialogue: { speaker: 'River Pilot', line: 'The river is calm again! The animals are coming home!', delaySec: 0 },
    },
    {
      id: 'home', title: 'Bringing Them Home', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following the hero across the final bridge.',
      action: 'The hero guides the last animal, a baby tapir, across the final leaf bridge into the sanctuary; the gate closes safely behind them as sunlight breaks through the canopy and steam rises from the wet leaves.',
      sound: 'Warm strings, birdsong, gentle animal sounds.',
      narrator: 'One by one, every animal came home, until the sanctuary was full of happy chatter once more!',
    },
    {
      id: 'green-again', title: 'The Jungle Is Green Again', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering walkways up to the hero.',
      action: `0–5s: golden morning light floods the canopy village; families cheer and wave from the wooden walkways, macaws circling above. 5–11s: the hero stands proudly on a great branch of ${KAPOK}, a baby sloth asleep on the hero's shoulder, smiling warmly, the leaf emblem glowing gently. 11–15s: the hero holds the pose under a clear blue sky.`,
      sound: 'Uplifting victory fanfare, cheering crowd, full jungle birdsong.',
      dialogue: { speaker: 'Hero', line: 'The jungle is our home, and I will always keep it green!', delaySec: 1 },
      narrator: 'One young hero. One wild jungle. One family of animals saved!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'jungle-protector',
    title: 'The Jungle Protector',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE JUNGLE PROTECTOR',
  };
}
