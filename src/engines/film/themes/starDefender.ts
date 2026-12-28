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

// Starhaven's locked description — repeated verbatim wherever the
// station appears (clips 1 and 5) so it is the same station in both.
const STARHAVEN = 'the great orbiting station Starhaven, a shining ring of white modules and golden solar wings';

export function buildStarDefender(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location at a Moon base and the orbiting station above it: white habitat domes in a grey lunar crater, the blue Earth shining in the black sky, and a great ring station in orbit — under crisp starlight. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old space superhero with a confident smile and expressive eyes. Sleek white-and-orange space armor, a glowing star emblem on the chest, silver gauntlets, the clear helmet visor flipped up so the face is uncovered, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'moon-base', title: 'The Moon Base', durationSec: 15, usePhoto: false,
      camera: 'Slow sweeping shot across the lunar crater toward the sky.',
      action: `0–5s: a peaceful Moon base — white domes in a grey crater, a small rover trundling past, the blue Earth shining in the black sky. 5–10s: high above, ${STARHAVEN} turns slowly, its windows warm with light. 10–15s: a meteor shower comes blazing out of the dark; sparks shower off the station's golden solar wings and, one by one, its windows go dark.`,
      sound: 'Gentle cosmic synth turning into an adventurous orchestral swell, a deep power-down hum.',
      narrator: "On the Moon stood a shining base, and high above it, the great station Starhaven, home to brave explorers. Then a meteor shower came blazing out of the dark!",
    },
    {
      id: 'dark-station', title: 'The Dark Station', durationSec: 8, usePhoto: false,
      camera: 'Low angle from the lunar surface, tilting up to the drifting station.',
      action: `A small rescue shuttle rises from the Moon base toward ${STARHAVEN}, now dark and slowly drifting, its docking lights out; the shuttle circles once and falls back, unable to dock in the black.`,
      sound: 'A small shuttle engine, radio static, silence of space.',
      narrator: "The meteors knocked out the station's power, and Starhaven went dark. The rescue shuttle tried, but it could not dock in the black!",
    },
    {
      id: 'commander-ada', title: 'Commander Ada', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on Commander Ada.',
      action: 'Commander Ada, an adult woman in a white-and-orange flight uniform, stands in the Moon base control room, the Earth shining through the great window dome behind her and red guide lights glowing, and speaks into her headset.',
      sound: 'Soft console beeps, quiet control-room hum.',
      dialogue: { speaker: 'Commander Ada', line: `We need our Star Defender! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero in open space.',
      action: `0–4s: a dazzling golden streak arcs up from the Moon's surface toward the dark station. 4–9s: the streak becomes the hero, floating in space before ${STARHAVEN}, the blue Earth behind, a confident smile. 9–15s: the hero throws both hands wide and a net of golden starlight spreads out, catching the last drifting meteors and turning them into harmless sparkles.`,
      sound: 'Triumphant superhero brass theme, shimmering starlight, a magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, the Star Defender, came soaring through the starlight!`
        : 'Just when hope seemed lost, the Star Defender came soaring through the starlight!',
      dialogue: { speaker: 'Hero', line: "Don't worry! I will light up the stars!", delaySec: 10 },
    },
    {
      id: 'power', title: 'The Power Restored', durationSec: 15, usePhoto: true,
      camera: 'Smooth tracking shot flying beside the hero along the station ring.',
      action: `The hero flies to the bent golden solar wing of ${STARHAVEN} and straightens it with a beam of golden light from the star emblem; the panels glow brighter and brighter, and the station's windows light up one by one all around the ring.`,
      sound: 'Heroic orchestra building to a crescendo, a rising power hum, sparkling chimes.',
      narrator: "Our hero mended the golden solar wing with pure starlight, and one by one, the station's windows bloomed with light!",
    },
    {
      id: 'yusuf', title: 'Captain Yusuf', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of Captain Yusuf.',
      action: 'Captain Yusuf, the station\'s astronaut engineer, a cheerful adult man in a white-and-orange flight suit, floats inside the station corridor, laughing with relief as the lights warm back to life around him.',
      sound: 'Systems powering up, happy radio chatter.',
      dialogue: { speaker: 'Captain Yusuf', line: "Power's back! The Star Defender saved us!", delaySec: 0 },
    },
    {
      id: 'guiding', title: 'Guiding Starhaven Home', durationSec: 10, usePhoto: true,
      camera: 'Wide shot following the hero and the station over the Moon.',
      action: `The hero flies ahead of ${STARHAVEN}, trailing ribbons of golden starlight, gently guiding the shining station back onto its orbit path while the Moon base domes light up one by one far below.`,
      sound: 'Warm triumphant strings, a soft starlight shimmer.',
      narrator: 'The Star Defender guided Starhaven safely home, until the whole station shone like a second moon!',
    },
    {
      id: 'shining', title: 'The Stars Shine Again', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering astronauts up to the hero.',
      action: `0–5s: astronauts cheer and wave behind the great window dome of the Moon base, the blue Earth shining above them. 5–11s: the hero floats proudly before the dome, smiling warmly, the star emblem glowing gently, ${STARHAVEN} shining in the black sky behind. 11–15s: the hero holds the pose among the bright stars.`,
      sound: 'Uplifting victory fanfare, cheering voices, a soft cosmic shimmer.',
      dialogue: { speaker: 'Hero', line: 'The stars are our home, and I will always keep them shining!', delaySec: 1 },
      narrator: 'One young hero. One dark station. One sky full of stars, shining again!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'star-defender',
    title: 'The Star Defender',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE STAR DEFENDER',
  };
}
