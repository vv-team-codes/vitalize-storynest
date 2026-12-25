// "The Solar Sentinel" adventure for the movie maker (25 Dec 2026), written
// from the comic the person supplied (Rise of the Eclipse Engine). Ten comic
// pages become seven movie scenes; the lines are the comic's own.
import type { HeroTheme } from './heroThemes';
import type { ThemeStory } from './heroThemeStories';
import { pic } from './heroStories/helpers';

export const SOLAR_THEME: HeroTheme = {
  id: 'solar',
  label: 'Solar Sentinel',
  heroTitle: 'the Solar Sentinel',
  power: 'light',
  powerLine: 'flies and shines with the golden light of the sun, and makes shields of dawn light',
  suitColours: 'red, navy blue and gold',
  setting: 'Dawn City, a bright seaside city of golden towers, bridges and palm trees',
  beats: [],
};

const ZARA = 'Zara, a teenage girl with a long black ponytail in a teal and black tech suit, with round glowing teal light-screens at her hands';
const KABIR = 'Kabir, a friendly strong young man with short curly dark hair in heavy bronze armour';
const ORBIT = 'Orbit, a small round white flying robot with one big blue eye';
const KAALVEX = 'Kaalvex, a tall hooded shadow king in dark violet crystal armour, with a black ring like an eclipse behind his head and his face hidden in shadow';

export const SOLAR_STORY: ThemeStory = {
  themeId: 'solar',
  source: 'hand',
  title: '{name}: The Solar Sentinel',
  heroTitle: 'the Solar Sentinel',
  subtitle: 'Rise of the Eclipse Engine',
  powerLine: SOLAR_THEME.powerLine,
  defaultSuitColours: SOLAR_THEME.suitColours,
  suit: 'an original superhero suit: navy blue bodysuit with deep red armour on the chest and shoulders, glowing gold panel lines, gold gauntlets, navy and gold boots, a long flowing red cape, ' +
    'and ONE round golden sun light glowing in the centre of the chest (no letters, no emblems, no logos); the face is fully uncovered (no mask, no helmet)',
  villain: KAALVEX,
  cast: [ZARA, KABIR, ORBIT, KAALVEX],
  cover: pic('suit',
    '{name} flying above Dawn City with one fist forward and the long red cape streaming, a trail of golden light behind, Zara, Kabir and Orbit the robot looking up from a rooftop below, a violet eclipse far away in the sky',
    'brave, focused, a small confident smile, looking at the viewer', 'heroic low angle, the hero in the middle of the picture, open sky in the top third', 'golden sunrise with a touch of violet in the clouds'),
  back: {
    ...pic('suit', '{name} with Zara, Kabir and Orbit the robot in front of cheering families in Dawn City', 'proud, joyful', 'group view', 'golden sunrise'),
    blurb: 'We shine brightest together.',
  },
  pages: [
    {
      heading: 'An Ordinary Morning', narration: 'Dawn City. An ordinary morning, until a bus could not stop.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'The bus! It isn\'t stopping! Hold on, I\'ve got you!' }],
      action: ['{name} walks along the sunny street, then turns as a yellow bus rolls too fast toward a little boy at the crossing', '{name} runs in front of the boy and raises the arm with the silver bracelet; the bracelet blazes gold and a wall of soft golden light brings the bus gently to a stop; the boy is safe and people cheer'],
      wide: pic('everyday', '{name} wearing a plain silver bracelet on a sunny palm-lined street in Dawn City, a yellow city bus coming down the road behind, a little boy waiting at a crossing, golden towers and a bridge beyond', 'calm at first, just noticing something is wrong, alert eyes', 'medium-wide view, the child large in the foreground', 'warm golden morning light'),
      close: pic('everyday', '{name} raising a glowing bracelet', 'brave and determined', 'close-up', 'golden glow'),
    },
    {
      heading: 'The Eclipse Engine', narration: 'At noon, the sky went dark. The Eclipse Engine had arrived.', dialogue: '',
      lines: [{ speaker: 'Kaalvex', line: 'Your sun belongs to the Eclipse now!' }, { speaker: '{name}', line: 'Everyone behind me. Stay together!' }],
      action: ['the sky darkens to violet as a giant ring-shaped machine covers the sun; {name}, in the hero suit, steps in front of worried families', 'Kaalvex appears in the violet clouds, lifts a hand and speaks; then a close view of {name} raising a glowing golden dome of light over everyone'],
      wide: pic('suit', '{name} in the hero suit standing in front of a group of families by the sea wall of Dawn City, a giant violet ring-shaped machine covering the sun, Kaalvex towering in the clouds', 'brave, protective, jaw set', 'low heroic angle, the child large in the foreground', 'deep violet sky with golden light from the suit'),
      close: pic('suit', '{name} raising a dome of golden light', 'brave', 'close-up', 'golden glow'),
    },
    {
      heading: 'The Team', narration: 'High above the clouds, a team was ready.', dialogue: '',
      lines: [{ speaker: 'Zara', line: 'It feeds on darkness and fear.' }, { speaker: 'Kabir', line: 'Then we bring the dawn.' }, { speaker: '{name}', line: 'Team, let\'s light up the sky!' }],
      action: ['inside a glass sky base above the clouds, {name}, Zara and Kabir gather round a glowing map of the city while Orbit the robot hovers beside them', 'Zara points at the map and speaks, Kabir nods and speaks, then a close view of {name} smiling with a glowing fist raised'],
      wide: pic('suit', '{name} in the hero suit in a glass sky base above the clouds, with Zara on one side, Kabir on the other and Orbit the robot hovering, a glowing map of the city between them', 'focused and hopeful', 'medium group view at eye level, the child in the middle', 'soft gold and teal light from the map'),
      close: pic('suit', '{name} with a glowing fist', 'confident smile', 'close-up', 'golden glow'),
    },
    {
      heading: 'Caged Light', narration: 'But Kaalvex was waiting.', dialogue: '',
      lines: [{ speaker: 'Kaalvex', line: 'Even suns can be caged.' }, { speaker: '{name}', line: 'My light... it\'s fading.' }],
      action: ['{name} hovers inside a big round bubble of violet light above the dark city while Kaalvex watches from the clouds', 'Kaalvex speaks; then a close view of {name}\'s face as the golden light on the suit grows dim, but the eyes stay hopeful'],
      wide: pic('suit', '{name} in the hero suit floating inside a large round bubble of violet light above the dark city, hands pressed on the glowing wall, Kaalvex in the clouds behind', 'worried but not giving up', 'medium-wide view, the child large in the middle', 'dark violet night, a small golden glow from the chest light'),
      close: pic('suit', '{name} looking at the fading chest light', 'worried, hopeful', 'close-up', 'dim gold'),
    },
    {
      heading: 'A Thousand Lamps', narration: 'Then a child raised one small lamp, and one lamp became a thousand.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'I can feel the dawn! Dawnfire Wings, ignite!' }],
      action: ['along the dark shore hundreds of families lift small glowing lamps, and warm light rises like a river toward {name} in the violet bubble', 'the bubble melts into golden sparks and huge wings of golden light open behind {name}, who flies up laughing with joy'],
      wide: pic('suit', '{name} in the hero suit inside a violet bubble of light above the shore of Dawn City, looking down in wonder at hundreds of families holding up small glowing lamps, a little child with a lamp in front', 'moved, hope returning, eyes shining', 'medium-wide view from just above the crowd, the child large', 'warm lamplight rising into a violet night'),
      close: pic('suit', '{name} with wings of golden light', 'joyful, powerful', 'close-up', 'blazing gold'),
    },
    {
      heading: 'Give Back the Sun', narration: '{name} chose dawn over destruction.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'Take my light, and give back the sun!' }, { speaker: 'Kaalvex', line: 'This... is not over!' }],
      action: ['{name}, with wide wings of golden light, flies toward the giant ring machine while Zara and Kabir cheer from below', '{name} opens both hands and a warm river of golden light fills the machine, which turns into drifting sparks; the sun shines through; Kaalvex speaks and fades away into mist'],
      wide: pic('suit', '{name} in the hero suit with huge wings of golden light flying in front of the giant violet ring-shaped machine, both hands glowing, Kaalvex in front of the machine, the city and sea far below', 'fierce, brave, kind eyes', 'dynamic view from slightly below, the child large', 'blazing gold against violet'),
      close: pic('suit', '{name} with both hands glowing', 'brave', 'close-up', 'gold'),
    },
    {
      heading: 'A New Morning', narration: 'A new morning. A city saved.', dialogue: '',
      lines: [{ speaker: 'A little girl', line: 'Thank you, Solar Sentinel!' }, { speaker: '{name}', line: 'We shine brightest together.' }],
      action: ['the sun rises over Dawn City as {name} lands softly among cheering families with Zara, Kabir and Orbit the robot', 'a little girl holding a lamp speaks to {name}; {name} kneels, smiles and answers; then the view rises as everyone waves at the golden sky'],
      wide: pic('suit', '{name} in the hero suit standing with Zara, Kabir and Orbit the robot in front of cheering families by the sea, a little girl holding a small lamp beside them, golden towers behind', 'proud, warm, happy smile', 'full-length group view', 'glorious golden sunrise, birds and floating sparks'),
      close: pic('suit', '{name} kneeling and smiling at a little girl with a lamp', 'kind smile', 'close-up', 'golden sunrise'),
    },
  ],
};
