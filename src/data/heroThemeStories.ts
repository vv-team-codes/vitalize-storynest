// Hand-written cinematic stories for the themed hero books (user,
// 18 Dec 2026: ages 5-15, ~12 pages, 2 pictures per page, villains and
// action allowed, realistic and cinematic, no copyright). Original
// characters, places and lines only. These are the "best" fixed
// stories and the backup when a fresh AI story is not available.
// "{name}" = the child's name, "{suit}" = the chosen suit description.

export type PictureOutfit = 'everyday' | 'transforming' | 'suit';

export interface ThemePicture {
  scene: string;
  acting: string;
  camera: string;
  light: string;
  outfit: PictureOutfit;
}

export interface ThemeStoryPage {
  heading: string;
  narration: string;
  dialogue: string;
  /** Movie script: who says what on screen (else `dialogue`, said by the child). */
  lines?: { speaker: string; line: string }[];
  /** Movie direction: what happens in the scene's two shots. */
  action?: [string, string] | string[];
  /** Movie-only script, when the book's text does not work spoken aloud. */
  movie?: { narration: string; lines: { speaker: string; line: string }[]; action: string[] };
  /** Big cinematic action frame (3:2). */
  wide: ThemePicture;
  /** Emotional close-up on the hero's face (1:1). */
  close: ThemePicture;
}

export interface ThemeStory {
  themeId: string;
  /** 'hand' = hand-written (pictures follow each chapter exactly),
   *  'writer' = AI story, 'outline' = last-resort backup. */
  source?: 'hand' | 'writer' | 'outline';
  title: string;
  heroTitle: string;
  subtitle: string;
  powerLine: string;
  defaultSuitColours: string;
  /** Full suit description, used unless the parent picks other colours. */
  suit?: string;
  /** Original villain or force of trouble (optional). */
  villain?: string;
  /** 1-based pages of the three cinematic key moments (crisis, climax,
   *  resolution) from src/data/heroPromptSpecs; default 6, 10, 11. */
  keyPages?: [number, number, number];
  /** Recurring supporting look, repeated in prompts for consistency. */
  cast: string[];
  cover: ThemePicture;
  back: ThemePicture & { blurb: string };
  pages: ThemeStoryPage[];
}

const OVERLOAD = 'OVERLOAD, a giant three-storey power-grid robot made of steel plates and cables, with a round glass core in its chest; when broken its eyes and core glow angry red, when healed they glow calm blue';
const MEERA = 'Meera, the hero\'s little sister, about 4 years old, in purple pyjamas with a messy ponytail';

export const BLACKOUT_STORY: ThemeStory = {
  themeId: 'blackout',
  source: 'hand',
  // Spec key moments: City Gone Dark, The Living Circuit, Power Restored.
  keyPages: [4, 11, 12],
  title: '{name} and the Night the Lights Went Out',
  heroTitle: 'the Spark Guardian',
  subtitle: 'A Lumen City Adventure',
  powerLine: 'makes light and electricity flow from both hands, and can fly on streams of light',
  defaultSuitColours: 'violet and glowing yellow',
  villain: OVERLOAD,
  cast: [OVERLOAD, MEERA],
  cover: {
    outfit: 'suit',
    scene: '{name} hovering above a dark city skyline at night, both palms blazing with golden light that lights up the streets below; the giant robot OVERLOAD looms behind with glowing red eyes',
    acting: 'fearless and determined, looking straight into the lens, a brave confident half smile, chin slightly raised, hair lifted by crackling energy',
    camera: 'hero key-art movie poster, low angle, hero centred in the upper two thirds, three-quarter body',
    light: 'golden light from the hands against a deep blue-black night, red glow behind, sparks and haze',
  },
  back: {
    outfit: 'suit',
    scene: '{name} sitting on a rooftop ledge at dawn next to the now-friendly giant robot OVERLOAD (calm blue eyes), both looking at the city as its lights switch off for the morning',
    acting: 'peaceful, proud and a little sleepy, a soft smile in profile',
    camera: 'wide calm shot from behind and to the side',
    light: 'pink and gold sunrise, last city lights twinkling',
    blurb: 'When a giant power robot goes haywire and swallows every light in Lumen City, one kid with a spark in their hands has to decide what kind of hero to be. A story about courage, kindness, and the light we make together.',
  },
  pages: [
    {
      heading: 'The City of a Million Lights',
      narration: 'Lumen City was famous for its lights. They sparkled on the river, danced on the bridges and glowed in every window, all powered by OVERLOAD, the giant robot that kept the city\'s electricity flowing. {name} loved them all. Every night, {name} sat on the balcony and counted the lights before bed. Tonight, little sister Meera\'s star-shaped night-light had stopped working, and she was afraid of the dark. {name} took it apart, twisted two tiny wires, and click! The star glowed again. Meera smiled. "You fixed it," she whispered. Far away, over the power station, thunderclouds were gathering.',
      dialogue: '"See? Nothing to be afraid of. The dark is just the night taking a nap."',
      wide: { outfit: 'everyday', scene: '{name} on a small apartment balcony at dusk with the huge glittering city skyline behind, a river of lights, and the giant robot OVERLOAD standing beside a power station far away on the horizon, dark storm clouds gathering above it', acting: 'happy and peaceful, leaning on the railing, a dreamy smile, eyes reflecting the city lights', camera: 'wide establishing shot from behind and beside the child, 35mm lens feel', light: 'blue-hour sky, warm city lights, distant flashes of lightning' },
      close: { outfit: 'everyday', scene: '{name} sitting on a bed holding a small glowing star-shaped night-light, little sister Meera peeking over the child\'s shoulder', acting: 'gentle and proud, a warm big-brother/big-sister smile, soft eyes looking at the night-light', camera: 'intimate close-up of the face and hands', light: 'soft warm glow from the night-light on the face, dark bedroom' },
    },
    {
      heading: 'The Spark',
      narration: 'At midnight, a huge bolt of lightning struck OVERLOAD. The robot shuddered. Its friendly blue eyes flickered, and then turned a deep, angry red. A ball of golden light burst from its chest, shot across the sky like a falling star, and landed right on {name}\'s balcony. It fizzed and hummed, warm as a cup of cocoa. {name} knew it was not smart to touch strange glowing things. But the spark seemed to be waiting. Slowly, carefully, {name} reached out a hand, and the light jumped into it.',
      dialogue: '"Okay... okay... are you... friendly?"',
      wide: { outfit: 'everyday', scene: 'a giant bolt of lightning striking the huge robot OVERLOAD at the power station at night, its eyes turning red, a ball of golden light shooting out of its chest across the sky toward the city', acting: '{name} small in the foreground on the balcony, frozen in surprise, eyes wide', camera: 'dramatic wide shot from the balcony toward the distant power station', light: 'blinding white lightning, red robot eyes, golden streak across the night sky' },
      close: { outfit: 'everyday', scene: '{name} crouching on the balcony, a fizzing ball of golden light hovering just above the child\'s outstretched palm', acting: 'awe mixed with a little fear: eyes very wide with gold reflections, eyebrows raised, lips parted, hand trembling as it reaches out', camera: 'tight close-up, face and hand sharing the frame', light: 'golden glow lighting the face from below, deep blue night around' },
    },
    {
      heading: 'Power in My Hands',
      narration: 'Warmth rushed up {name}\'s arm and filled every finger. The balcony lights blinked, the street lamps flickered, and suddenly ribbons of golden light were wrapping around {name} like a whirlwind of fireflies. When they faded, {name} was wearing a suit that had never existed before: {suit}. {name} held up both hands. Light poured out of them, bright enough to paint the whole street gold. {name} laughed, half amazed and half terrified. Then the floor dropped away. {name} was floating.',
      dialogue: '"Whoa, whoa, WHOA! I am flying! Meera, do NOT tell Mum!"',
      wide: { outfit: 'transforming', scene: '{name} lifting off the balcony at night inside a whirlwind of golden light ribbons that form the new hero suit, half everyday clothes and half suit, leaves and sparks spinning around', acting: 'astonished delight: a gasp turning into a huge grin, eyes wide and sparkling, arms spread, hair lifted by the energy', camera: 'dramatic low-angle wide shot, the light vortex filling the frame', light: 'brilliant golden light all around, violet sky, glowing particles' },
      close: { outfit: 'suit', scene: '{name} in the hero suit floating in the air, looking down at both glowing palms', acting: 'giddy wonder: a breathless open-mouthed laugh, eyes shining, eyebrows up', camera: 'close-up from slightly below', light: 'golden palm light on the face, night city bokeh behind' },
    },
    {
      heading: 'Darkness Falls',
      narration: 'Then the screaming of sirens began. Across the river, OVERLOAD was walking. Its red eyes swept the streets, and long cables reached out from its back like hungry snakes, sucking the electricity out of everything they touched. Block by block, Lumen City went dark. The trains stopped in their tunnels. The traffic lights went black. The giant screens on the towers blinked out one by one. People stood in the streets holding their phones up like candles. {name} watched from the sky, heart pounding. The robot that had protected the city for years was swallowing all its light.',
      dialogue: '"It is not just a blackout. It is OVERLOAD. And it is coming this way."',
      wide: { outfit: 'suit', scene: 'the giant robot OVERLOAD walking through a city at night, red eyes glowing, cables from its back pulling streams of electric light out of buildings as whole districts go dark behind it; {name} hovering in the foreground watching', acting: '{name} tense and worried, body still, cape moving in the wind', camera: 'epic wide shot over the hero\'s shoulder toward the robot', light: 'red robot glow, dark buildings, streams of stolen electric light' },
      close: { outfit: 'suit', scene: '{name} in the hero suit hovering at night, the robot\'s red light reflected on the face', acting: 'worried and serious: brows pulled together, mouth closed in a tight line, eyes narrowed on the robot; NOT smiling', camera: 'tight close-up, shallow depth of field', light: 'red glow on one side of the face, golden palm light on the other' },
    },
    {
      heading: 'Lights for the Lost',
      narration: 'Before facing a giant, a hero has to look after the people. {name} swooped down to the biggest crossroads in the city, where cars were honking and nobody knew who should go first. {name} hovered in the middle and lit up one hand green and the other hand red. Slowly, the traffic began to move. Then {name} heard crying. A little girl in a yellow raincoat had lost her mother in the dark. {name} knelt down, made a tiny glowing star appear above her head, and walked with her until a voice shouted her name from across the street.',
      dialogue: '"Hey, it is okay. Hold my hand. My light will help your mum see you."',
      wide: { outfit: 'suit', scene: '{name} hovering above a busy dark crossroads at night, one hand glowing green and the other red, guiding lines of cars and people safely through the intersection', acting: 'calm and in control, a focused confident look, arms held out steady', camera: 'high wide shot looking down on the crossroads', light: 'green and red hand light, headlights, dark buildings' },
      close: { outfit: 'suit', scene: '{name} kneeling beside a little girl in a yellow raincoat, a small glowing star floating above her head', acting: 'gentle and reassuring: soft kind eyes, a warm encouraging smile, head tilted toward the girl', camera: 'eye-level close-up, the girl softly out of focus', light: 'warm glow from the tiny star, rain-wet street reflections' },
    },
    {
      heading: 'The Hospital on the Hill',
      narration: 'The radio on a police car crackled: the children\'s hospital on the hill was losing power, and its backup generator was failing. {name} flew faster than ever before. Inside, nurses were working by torchlight beside beds full of sleeping children. {name} found the huge silent generator in the basement, pressed both hands against it and pushed the light inside. It was like trying to fill an ocean with a garden hose. {name}\'s arms shook. Sweat ran down {name}\'s face. And then, with a deep hum, the generator roared back to life, and every light in the hospital came on.',
      dialogue: '"Come on... come on... you can do it... we can do it!"',
      wide: { outfit: 'suit', scene: '{name} in a large dim hospital basement, both hands pressed against a huge industrial generator, golden light flowing from the hands into the machine', acting: 'enormous effort: brows furrowed, eyes squeezed half shut, jaw clenched, body leaning into the machine', camera: 'low-angle wide shot showing the size of the generator', light: 'golden energy light against cold dark concrete, warning lights flickering' },
      close: { outfit: 'suit', scene: '{name} standing in a bright hospital corridor as the lights come back on, nurses and children in doorways behind', acting: 'exhausted relief: a tired breathless smile, sweaty hair, eyes shining with pride', camera: 'medium close-up', light: 'bright clean hospital light returning, warm and hopeful' },
    },
    {
      heading: 'Facing the Giant',
      narration: 'OVERLOAD had reached the old power station in the heart of the city. It was plugging itself into everything, growing brighter and angrier by the second. {name} landed in front of it. Up close, the robot was as tall as a building. "OVERLOAD! Stop!" {name} shouted, and fired a beam of golden light. The robot did not even slow down. One swing of its giant arm sent a gust of wind that knocked {name} tumbling across the roof. {name} rolled, got up, and looked at the giant again. This was not going to be easy.',
      dialogue: '"Okay. You are big. But I am not going anywhere."',
      wide: { outfit: 'suit', scene: 'a dramatic rooftop standoff at night: the small hero {name} standing in front of the gigantic robot OVERLOAD at an old power station, a golden beam from the hero\'s hands hitting the robot\'s armour and splashing harmlessly', acting: '{name} in a brave wide stance, braced, cape whipping back', camera: 'epic low-angle wide shot, the robot towering over the hero', light: 'red robot glow versus a golden beam, sparks, smoke and haze' },
      close: { outfit: 'suit', scene: '{name} on one knee on the rooftop, getting back up, the robot\'s red light behind', acting: 'fierce determination: a scraped-but-unhurt brave face, eyes blazing gold, a stubborn set jaw', camera: 'tight close-up', light: 'red rim light, golden eyes and hands' },
    },
    {
      heading: 'When the Light Runs Low',
      narration: 'Again and again, {name} tried. And again and again, OVERLOAD was stronger. At last {name} landed on a dark rooftop, alone, hands flickering like a dying torch. Maybe a kid could not save a whole city. Maybe this was too big. Then the tiny radio on {name}\'s wrist crackled, and a small sleepy voice came through. It was Meera. "I am not scared," she said. "I have my star light. You told me the dark is just taking a nap." {name} wiped both eyes. Of course. One light is small. But a city is full of lights.',
      dialogue: '"Meera, you are a genius. Wait for me."',
      wide: { outfit: 'suit', scene: '{name} sitting alone on the edge of a dark rooftop, knees pulled up, hands glowing faintly, the giant red-eyed robot glowing far away across the dark city', acting: 'tired and discouraged: shoulders slumped, head down, small and alone', camera: 'lonely wide shot from behind and to the side', light: 'cold blue darkness, faint flickering gold from the hands, distant red glow' },
      close: { outfit: 'suit', scene: '{name} holding a small glowing wrist radio close to the ear on the rooftop', acting: 'sad and emotional: glistening teary eyes, a tear on one cheek, lips pressed together, eyebrows tilted up in the middle, listening hard; NOT smiling', camera: 'intimate close-up', light: 'soft gold from the radio and hands on a tear-wet face' },
    },
    {
      heading: 'The City Shines Back',
      narration: '{name} flew up to the tallest tower and spoke into every police radio, every car radio and every phone that still had battery. "People of Lumen City, I need your help. Please turn on any light you have. A torch. A candle. A phone. Point it at the sky." For a moment, nothing happened. Then one window lit up. Then ten. Then thousands. Little lights rose across the whole city like a field of stars, and their glow flowed up toward {name} in golden rivers. {name}\'s suit blazed brighter than the sun.',
      dialogue: '"I can feel all of you. Thank you. Now let\'s bring our city back!"',
      wide: { outfit: 'suit', scene: 'thousands of people on balconies and streets across a dark city holding up phone torches, candles and flashlights; rivers of golden light rising from all of them into the sky toward {name}, who hovers above the tallest tower with arms open', acting: '{name} arms spread wide, head tilted back, receiving the light', camera: 'grand wide aerial shot of the whole city', light: 'thousands of small warm lights, golden rivers of light, deep blue night' },
      close: { outfit: 'suit', scene: '{name} with arms open, golden light streams flowing into the glowing chest light', acting: 'overwhelmed and moved: tears of joy, a trembling grateful smile, eyes shining', camera: 'close-up from slightly below', light: 'brilliant warm gold on the face' },
    },
    {
      heading: 'The Battle of Light',
      narration: 'This time, when {name} landed in front of OVERLOAD, the whole city was glowing inside the suit. The robot roared and threw a storm of red lightning. {name} answered with a beam of pure gold. The two beams crashed together in the sky above the power station, red against gold, so bright that night turned into day. The ground shook. The clouds swirled. {name} pushed with every ounce of strength, and with every candle, every torch and every phone in Lumen City. Slowly, the gold began to win.',
      dialogue: '"This is OUR light, OVERLOAD! And we are taking it home!"',
      wide: { outfit: 'suit', scene: 'an epic clash above the power station at night: a huge red lightning beam from the giant robot OVERLOAD colliding with a huge golden beam from {name}\'s hands, a blinding explosion of light where they meet, swirling clouds above', acting: '{name} in a powerful forward stance, both arms thrust forward', camera: 'epic wide side shot with the clash in the centre of the frame', light: 'red versus gold, white-hot centre, sparks raining down' },
      close: { outfit: 'suit', scene: '{name} pushing the golden beam forward, wind and sparks blowing the hair back', acting: 'all-out effort: a loud brave shout, brows down, eyes blazing gold, teeth showing', camera: 'tight close-up, slight camera shake feel', light: 'intense golden light on the face, red flashes' },
    },
    {
      heading: 'The Heart of the Machine',
      narration: 'OVERLOAD sank to its knees. Its chest opened, and there was its core, flickering wildly, crackling with red sparks. {name} flew closer and saw something nobody else had noticed: the core was full of burnt wires from the lightning strike. OVERLOAD was not evil. It was broken, and scared, and it was grabbing all the power it could to keep itself alive. {name} could finish it with one more beam. Instead, {name} laid both hands on the core, gently, the way you would calm a frightened animal, and filled it with soft, steady light.',
      dialogue: '"Shh... I know. You got hurt. Let me help you."',
      wide: { outfit: 'suit', scene: 'the giant robot OVERLOAD kneeling, its chest open, {name} hovering in front of the big round glass core with both hands placed gently on it, the core changing from red to calm blue', acting: '{name} gentle and calm, body relaxed, leaning in with care', camera: 'wide shot from the side, the robot\'s huge head bowed above the small hero', light: 'red turning into blue, soft golden light from the hands' },
      close: { outfit: 'suit', scene: '{name}\'s face close to the glowing robot core', acting: 'compassion: soft eyes, a kind sad smile, calm breathing, total empathy', camera: 'intimate close-up', light: 'calm blue core light mixed with gold on the face' },
    },
    {
      heading: 'Lumen City Lights Up',
      narration: 'OVERLOAD\'s eyes flickered, and turned blue again. With a long, gentle hum, it sent every stolen spark back home. All across Lumen City, the lights came on: the bridges, the trains, the towers, the hospital on the hill. People cheered from every window. The giant robot bowed its head to the little hero, and the whole city chanted a name nobody had heard before: "Spark Guardian! Spark Guardian!" Much later, back at home, {name} tucked Meera into bed. Her star light was glowing. And on the tip of {name}\'s finger, a tiny spark twinkled, just for her.',
      dialogue: '"Goodnight, Meera. The dark is just taking a nap. And I will always be the light."',
      wide: { outfit: 'suit', scene: 'the whole city blazing with light again at night, crowds cheering on streets and balconies, the giant robot OVERLOAD with calm blue eyes kneeling and bowing its head to {name}, who hovers in front of it with one hand raised', acting: '{name} joyful and proud, a huge beaming smile, waving to the crowd', camera: 'grand wide celebration shot', light: 'warm city lights everywhere, fireworks-like sparkles, calm blue robot glow' },
      close: { outfit: 'everyday', scene: '{name} back in everyday clothes sitting on Meera\'s bed in a dark bedroom, a tiny golden spark twinkling on one fingertip, the star night-light glowing beside the sleeping little sister', acting: 'warm and loving: a soft secret wink and a gentle smile', camera: 'cosy close-up', light: 'soft gold from the fingertip spark and the night-light' },
    },
  ],
};

import { BRIDGE_STORY } from './heroStories/bridge';
import { METEOR_STORY } from './heroStories/meteor';
import { TRAIN_STORY } from './heroStories/train';
import { PLANE_STORY } from './heroStories/plane';
import { SHIP_STORY } from './heroStories/ship';
import { DAM_STORY } from './heroStories/dam';
import { WILDFIRE_STORY } from './heroStories/wildfire';
import { TSUNAMI_STORY } from './heroStories/tsunami';
import { STORM_STORY } from './heroStories/storm';
import { VOLCANO_STORY } from './heroStories/volcano';
import { EARTHQUAKE_STORY } from './heroStories/earthquake';

/** A hand-written, checked story for every one of the 12 themes. */
export const THEME_STORIES: Record<string, ThemeStory> = {
  meteor: METEOR_STORY, train: TRAIN_STORY, plane: PLANE_STORY, bridge: BRIDGE_STORY,
  ship: SHIP_STORY, dam: DAM_STORY, blackout: BLACKOUT_STORY, wildfire: WILDFIRE_STORY,
  tsunami: TSUNAMI_STORY, storm: STORM_STORY, volcano: VOLCANO_STORY, earthquake: EARTHQUAKE_STORY,
};
