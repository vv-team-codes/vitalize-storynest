// Cinematic film scripts for the Video Studio (owner spec, 26 Dec 2026;
// Production Structure v2, approved 27 Dec 2026).
//
// A film here is NOT a storybook: it is a professional shooting script —
// global STYLE + HERO + RULES blocks, then single-shot clips, each with
// camera, action, soundscape, and at most ONE spoken element timed
// inside the clip: either a character's own dialogue line (spoken
// natively in the clip, lip-synced) or the storyteller's narration
// (recorded separately and laid over the join). The narrator and title
// text are never sent to the video model.
//
// v2 locks the whole film to one real place — New York Harbor — with
// named locations and second-marked beats in every clip, so the world
// stays identical from clip to clip.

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

// The warship's locked description — repeated verbatim wherever the
// ship appears (clips 1 and 5) so it is the same ship in both.
const WARSHIP = 'a gigantic, smooth silver alien warship with glowing purple lights';

export function buildEarthDefender(hero: CineHero): CineScript {
  const g = hero.gender;
  const name = hero.name.trim();
  const callLine = g === 'boy' ? 'Call him now!' : 'Call her now!';
  const styleBlock =
    'Filmed on location over New York Harbor: a bright, futuristic eco–New York City across the Hudson River — white-and-glass towers, lush green parks, sleek flying monorails — under a bright sky. High-end live-action cinematic family adventure film: photorealistic real actors and real locations, Hollywood production quality, vibrant colours, expressive performances, soft dramatic lighting, glowing energy effects, smooth camera motion, vertical 9:16 framing. Exciting and heroic, never scary. Not a cartoon, not animation.';
  const heroBlock =
    `The ${g} is the same child as in @Image1 — face a 100% match to the photo: same facial features, eyes, nose, mouth, face shape, skin tone and hairstyle; never beautified, never age-shifted, never swapped for a different or generic child; face uncovered, identical costume in every shot. A brave, energetic ${hero.age}-year-old superhero with a confident smile and expressive eyes. Sleek glowing blue armor with gold trim, a shining golden shield emblem on the chest, glowing golden energy gauntlets, no cape.`;
  const clips: CineClip[] = [
    {
      id: 'invasion', title: 'The Invasion', durationSec: 15, usePhoto: false,
      camera: 'Smooth aerial shot rising over New York Harbor and the eco-city, then tilting up to the sky.',
      action: `0–5s: a bright, peaceful futuristic eco-city — Manhattan's skyline across the Hudson River, sleek white-and-glass towers, lush green parks and flying monorails over New York Harbor. 5–10s: fluffy clouds swirl into deep purple storm clouds above the harbor. 10–15s: ${WARSHIP} emerges from the clouds and casts a huge shadow over the city; dozens of small alien scout drones fly out; far below, the tiny silhouettes of distant crowds in the streets look up in amazement — no person close to the camera, no child anywhere in the scene.`,
      sound: 'Cheerful futuristic synth turning into an adventurous orchestral swell, low ship hum, rushing wind.',
      narrator: "It was a bright, peaceful day on Earth. Suddenly, a giant alien warship appeared from a distant galaxy, coming to steal Earth's precious resources!",
    },
    {
      id: 'jets', title: 'Jets Launch', durationSec: 8, usePhoto: false,
      camera: 'Low angle on the empty runway as sleek jets take off.',
      action: 'Sleek futuristic fighter jets blast off from a runway on the New Jersey side of New York Harbor, climbing into the stormy purple sky over the bay toward the alien warship. The runway and the sky are empty of people — jets, machines and clouds only; no person runs, stands or appears anywhere in this scene.',
      sound: 'Roaring jet engines, rushing wind.',
      narrator: "Earth's fighter jets launched and defences activated, but the warship was too powerful!",
    },
    {
      id: 'commander', title: 'The Commander', durationSec: 7, usePhoto: false,
      camera: 'Slow push-in on the commander.',
      action: 'An adult commander in a plain navy uniform, grey-templed, in the bright harbor defence control room, a glowing blue holographic globe of Earth beside him and soft amber lights, speaks into a headset.',
      sound: 'Soft alert beeps, quiet control-room hum.',
      dialogue: { speaker: 'Commander', line: `We need our superhero! ${callLine}`, delaySec: 2 },
    },
    {
      id: 'arrives', title: 'Our Hero Arrives', durationSec: 15, usePhoto: true,
      camera: 'One smooth orbit around the hero in mid-air.',
      action: '0–4s: a dazzling golden streak shoots through the purple clouds over New York Harbor. 4–9s: the streak becomes the hero, hovering in mid-air above the harbor with the Manhattan skyline across the Hudson behind, a confident smile. 9–15s: the hero thrusts both hands forward and creates a massive shimmering golden energy dome around the friendly jets; purple energy bolts bounce off it in bright sparks.',
      sound: 'Triumphant superhero brass theme, soft sonic boom, magical chime.',
      narrator: name
        ? `Just when hope seemed lost, ${name}, Earth's youngest superhero, arrived with unstoppable courage!`
        : "Just when hope seemed lost, Earth's youngest superhero arrived with unstoppable courage!",
      dialogue: { speaker: 'Hero', line: "Don't worry! I will protect our Earth!", delaySec: 10 },
    },
    {
      id: 'battle', title: 'The Epic Battle', durationSec: 15, usePhoto: true,
      camera: 'Smooth high-speed tracking shot flying beside the hero.',
      action: `The hero flips and weaves through purple energy beams high above New York Harbor toward ${WARSHIP}. The hero zaps its glowing turrets and they fizzle out in harmless sparks. The hero stops in front of the ship, the golden chest emblem glows brighter, and the hero releases a colossal beam of golden-blue starlight. The ship’s purple lights go dim.`,
      sound: 'Fast heroic orchestra building to a crescendo, flying whooshes, a massive power surge.',
      narrator: 'Our hero fought fearlessly, dodging every blast, disabling the alien weapons, and unleashing the ultimate power against the giant warship!',
    },
    {
      id: 'alien', title: 'The Alien Commander', durationSec: 5, usePhoto: false,
      camera: 'Steady close-up of the alien commander — only the alien commander in frame, no other characters, no one listening in the foreground.',
      action: 'A funny, round green alien commander with big eyes panics on the bridge of his warship as the lights flicker and fail around him. He is completely alone in the shot — only the alien commander in frame, no other characters anywhere in the picture.',
      sound: 'Power-down hum, flickering electrical sparks.',
      dialogue: { speaker: 'Alien Commander', line: "Impossible! We're losing power! Retreat!", delaySec: 0 },
    },
    {
      id: 'gateway', title: 'Sealing the Gateway', durationSec: 10, usePhoto: true,
      camera: 'Tall wide shot of the sky over New York Harbor.',
      action: 'The silver alien ships zoom back through a swirling purple space gateway high over New York Harbor. The hero flies to the centre and claps both hands. A wave of golden sparkles closes the gateway and turns the small purple beacon beside it into harmless stardust.',
      sound: 'Shimmering whoosh, sparkling chime.',
      narrator: 'The aliens were defeated! Our hero sealed their gateway and destroyed their beacon so they could never return!',
    },
    {
      id: 'saved', title: 'Earth Is Saved', durationSec: 15, usePhoto: true,
      camera: 'One slow rise from the cheering crowd up to the hero.',
      action: '0–5s: golden sunlight breaks through the clearing clouds over a New Jersey waterfront park, families cheering and waving on the promenade, the Manhattan skyline across New York Harbor behind them. 5–11s: the hero hovers proudly above the park, hands on hips, smiling warmly, the golden emblem glowing gently; jets fly past in formation. 11–15s: the hero holds the pose under a clear blue sky.',
      sound: 'Uplifting victory fanfare, cheering crowd, a jet flyby.',
      dialogue: { speaker: 'Hero', line: 'Earth is our home, and I will always protect it!', delaySec: 1 },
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
