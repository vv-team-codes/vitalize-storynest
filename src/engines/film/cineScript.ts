// Cinematic film scripts for the Video Studio (owner spec, 26 Dec 2026).
//
// A film here is NOT a storybook: it is a professional shooting script —
// global STYLE + HERO + RULES blocks, then single-shot clips, each with
// camera, action, soundscape, and at most ONE spoken element timed
// inside the clip: either a character's own dialogue line (spoken
// natively in the clip, lip-synced) or the storyteller's narration
// (recorded separately and laid over the join). The narrator and title
// text are never sent to the video model.

export interface CineClip {
  id: string;
  title: string;
  durationSec: number;
  camera: string;
  action: string;
  sound: string;
  dialogue?: { speaker: string; line: string; delaySec?: number };
  narrator?: string;
  narratorDelaySec?: number;
  usePhoto: boolean;
}

export interface CineScript {
  id: string;
  title: string;
  styleBlock: string;
  heroBlock: string;
  rulesBlock: string;
  clips: CineClip[];
  totalSec: number;
  endTitle: string;
}

export interface CineHero {
  name: string;
  age: number;
  gender: 'boy' | 'girl';
}

const RULES_BLOCK =
  'Nobody is hurt. No narrator voice inside the clip. Only the character line written for this clip is spoken, and only by that character. No on-screen text, subtitles, logos or watermarks.';

export function buildEarthDefender(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'High-end live-action cinematic family adventure film. Photorealistic real actors and real locations, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical framing. Exciting and heroic, never scary.';
  const heroBlock =
    `The ${g} is the same child as in @Image1: same face and hair, face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old superhero with a confident smile and expressive eyes. Sleek glowing blue armor with gold trim, a shining golden shield emblem on the chest, glowing golden energy gauntlets, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'invasion', title: 'The Invasion', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot rising over the city, then tilting up to the sky.',
      action: 'A bright, colourful futuristic eco-city with sleek white towers, lush parks and flying monorails. Fluffy clouds swirl into deep purple storm clouds. A gigantic smooth silver alien warship with glowing purple lights emerges from above and casts a huge shadow over the city. Dozens of small alien scout drones fly out. People look up in amazement.',
      sound: 'Cheerful futuristic synth shifting into an adventurous orchestral swell, low ship hum, rushing wind.',
      narrator: "It was a bright, peaceful day on Earth. Suddenly, a giant alien warship appeared from a distant galaxy, coming to steal Earth's precious resources!",
    },
    {
      id: 'jets', title: 'The Alert — Jets Launch', durationSec: 8, usePhoto: false,
      camera: 'Low angle as sleek jets take off.',
      action: 'Sleek futuristic jets blast off from a runway into the stormy purple sky.',
      sound: 'Roaring jet engines, rushing wind.',
      narrator: "Earth's fighter jets launched and defences activated, but the warship was too powerful!",
    },
    {
      id: 'commander', title: 'The Alert — The Commander', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on the commander.',
      action: 'An adult commander in a plain navy uniform, in a bright control room with a blue holographic globe and soft amber lights, speaks into a headset.',
      sound: 'Soft alert beeps, quiet control-room hum.',
      dialogue: { speaker: 'Commander', line: `We need our superhero! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero in mid-air.',
      action: 'A dazzling golden streak shoots through purple clouds and becomes the hero, hovering with a confident smile. The hero thrusts both hands forward and creates a massive shimmering golden energy dome around the friendly jets. Purple energy bolts bounce off it in bright sparks.',
      sound: 'Triumphant superhero brass theme, soft sonic boom, magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, Earth's youngest superhero, arrived with unstoppable courage!`
        : "Just when hope seemed lost, Earth's youngest superhero arrived with unstoppable courage!",
      dialogue: { speaker: 'Hero', line: "Don't worry! I will protect our Earth!", delaySec: 9.5 },
    },
    {
      id: 'battle', title: 'The Epic Battle', durationSec: 15, usePhoto: true,
      camera: 'Smooth high-speed tracking shot flying beside the hero.',
      action: 'The hero flips and weaves through purple energy beams toward the gigantic smooth silver alien warship with glowing purple lights. The hero zaps its glowing turrets and they fizzle out in harmless sparks. The hero stops in front of the ship, the golden chest emblem glows brighter, and the hero releases a colossal beam of golden-blue starlight. The ship’s purple lights go dim.',
      sound: 'Fast heroic orchestra building to a crescendo, flying whooshes, a massive power surge.',
      narrator: 'Our hero fought fearlessly, dodging every blast, disabling the alien weapons, and unleashing the ultimate power against the giant warship!',
    },
    {
      id: 'alien', title: 'The Retreat — The Alien Commander', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the alien commander.',
      action: 'A funny, round green cartoon-style alien commander panics as the lights flicker on his ship’s bridge.',
      sound: 'Power-down hum, flickering electrical sparks.',
      dialogue: { speaker: 'Alien Commander', line: "Impossible! We're losing power! Retreat!", delaySec: 0.5 },
    },
    {
      id: 'gateway', title: 'The Retreat — Sealing the Gateway', durationSec: 10, usePhoto: true,
      camera: 'Tall wide shot of the sky.',
      action: 'The silver alien ships zoom back through a swirling purple space gateway. The hero flies to the centre and claps both hands. A wave of golden sparkles closes the gateway and turns the small purple beacon beside it into harmless stardust.',
      sound: 'Shimmering whoosh, sparkling chime.',
      narrator: 'The aliens were defeated! Our hero sealed their gateway and destroyed their beacon so they could never return!',
    },
    {
      id: 'saved', title: 'Earth Is Saved', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering crowd up to the hero.',
      action: 'Golden sunlight breaks through the clearing clouds over a waterfront park. Families cheer and wave. The hero hovers proudly above the city, hands on hips, smiling warmly, the golden emblem glowing gently. Jets fly past behind the hero in formation. In the last 4 seconds the hero holds the pose, with clear blue sky above.',
      sound: 'Uplifting victory fanfare, cheering crowd, a jet flyby.',
      dialogue: { speaker: 'Hero', line: 'Earth is our home, and I will always protect it!', delaySec: 0.5 },
      narrator: 'One young hero. One brave mission. One planet saved!',
      narratorDelaySec: 6,
    },
  ];
  return {
    id: 'earth-defender',
    title: 'The Earth Defender',
    styleBlock,
    heroBlock,
    rulesBlock: RULES_BLOCK,
    clips,
    totalSec: clips.reduce((s, c) => s + c.durationSec, 0),
    endTitle: 'THE EARTH DEFENDER',
  };
}
