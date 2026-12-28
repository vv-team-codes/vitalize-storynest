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

// The herd's locked description — repeated verbatim wherever the
// herd appears (clips 1, 2 and 5) so it is the same herd throughout.
const HERD = 'a herd of gentle long-necked dinosaurs with soft green and gold scales';

export function buildDinoRanger(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location in a hidden dinosaur valley in Utah red-rock canyon country: towering red cliffs, a clear river, fern meadows and an old wooden bridge across the canyon — under golden desert light. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old dinosaur ranger superhero with a confident smile and expressive eyes. Sturdy khaki ranger armor with fern-green trim, a glowing dinosaur-footprint emblem on the chest, sturdy gauntlets, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'hidden-valley', title: 'The Hidden Valley', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot sweeping into the red-rock canyon.',
      action: `0–5s: a golden morning in the hidden valley — red cliffs, fern meadows, a clear river, and ${HERD} grazing peacefully by the water. 5–10s: at the valley's end, the little old volcano puffs a ring of steam and rumbles softly. 10–15s: the dinosaurs lift their great heads, startled, and begin to trot, dust rising around their feet.`,
      sound: 'Cheerful western strings and birdsong turning into a low volcanic rumble and rising dust.',
      narrator: 'Hidden in the red-rock canyons of Utah lay a secret valley where dinosaurs still roamed. One golden morning, the old volcano woke with a rumble!',
    },
    {
      id: 'stampede', title: 'The Stampede', durationSec: 8, usePhoto: false,
      camera: 'Low tracking shot running alongside the herd by the river.',
      action: `${HERD} runs along the river path straight toward the old wooden bridge across the canyon, its loose planks swinging; rangers wave bright flags from the rocks but the frightened herd does not slow.`,
      sound: 'Thunder of great feet, rushing river, waving flags.',
      narrator: 'The rumble frightened the herd, and they ran straight for the broken bridge! The rangers tried, but fear is faster than flags!',
    },
    {
      id: 'ranger-june', title: 'Ranger June', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Ranger June.',
      action: 'Ranger June, the valley\'s head ranger, an adult woman in a khaki ranger uniform, stands in the wooden lookout tower with binoculars around her neck, watching the herd run, and speaks urgently into her radio.',
      sound: 'Wind over the canyon, radio crackle, distant dinosaur calls.',
      dialogue: { speaker: 'Ranger June', line: `We need our Dino Ranger! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth tracking shot racing along the canyon rim with the hero.',
      action: '0–4s: a dazzling golden-green streak races along the red canyon rim. 4–9s: the streak becomes the hero, standing on a red-rock arch above the river, a confident smile, the canyon glowing behind. 9–15s: the hero leaps down and lands lightly on the path ahead of the herd, arms wide; a soft dome of golden calm light spreads out and the front runners slow to a gentle stop, dust settling around them.',
      sound: 'Triumphant superhero brass theme, rushing wind, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Dino Ranger, came racing over the canyon rim!`
        : 'Just when hope seemed lost, the Dino Ranger came racing over the canyon rim!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will protect the herd!", delaySec: 10 },
    },
    {
      id: 'turning', title: 'Turning the Herd', durationSec: 15, usePhoto: true,
      camera: 'Smooth wide tracking shot following the great turn.',
      action: `The hero runs beside the lead long-neck of ${HERD}, guiding it in one wide, gentle turn toward the fern meadow, and the whole herd follows in a great curving arc away from the bridge. The hero then points to the little volcano, and a cool fountain of sparkling water-light springs from the river and showers its steam into a rainbow.`,
      sound: 'Heroic orchestra building to a crescendo, great soft footsteps, sparkling water.',
      narrator: 'Our hero turned the whole herd in one great, gentle sweep, and cooled the old volcano until it sighed and settled back to sleep!',
    },
    {
      id: 'professor', title: 'Professor Okafor', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Professor Okafor.',
      action: 'Professor Okafor, the dinosaur scientist, a joyful adult man in a field shirt and sun hat held in his hand, stands at his canvas field camp, amazed, watching the herd turn safely toward the meadow.',
      sound: 'The herd settling, gentle dinosaur calls, camp canvas flapping.',
      dialogue: { speaker: 'Professor Okafor', line: "They're turning! The herd is safe!", delaySec: 0 },
    },
    {
      id: 'bridge', title: 'Mending the Bridge', durationSec: 10, usePhoto: true,
      camera: 'Wide shot of the bridge across the canyon river.',
      action: 'The hero stands at the old wooden bridge and beams of golden light lift new wooden planks into place one by one; two baby dinosaurs cross first, testing each plank and wagging their tails.',
      sound: 'Warm strings, wooden creaks settling, happy baby dinosaur chirps.',
      narrator: 'The Dino Ranger mended the broken bridge with beams of golden light, plank by shining plank!',
    },
    {
      id: 'valley-safe', title: 'The Valley Is Safe', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering rangers up to the hero.',
      action: `0–5s: golden sunset light fills the canyon; ranger families cheer and wave from the lookout tower and the riverbank. 5–11s: the hero stands proudly on the red-rock arch, smiling warmly, the footprint emblem glowing gently, while ${HERD} grazes peacefully below and a baby long-neck nuzzles the hero's arm. 11–15s: the hero holds the pose under a clear evening sky.`,
      sound: 'Uplifting victory fanfare, cheering crowd, gentle dinosaur calls.',
      dialogue: { speaker: 'Hero', line: 'This valley is their home, and I will always keep it safe!', delaySec: 1 },
      narrator: 'One young hero. One frightened herd. One valley, safe and sound!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'dino-ranger',
    title: 'The Dino Ranger',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE DINO RANGER',
  };
}
