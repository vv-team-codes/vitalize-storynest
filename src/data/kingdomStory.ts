// "Kingdom of Talking Animals" adventure for the movie maker (25 Dec 2026),
// in the format of the sample video the person sent: the child stays in the
// clothes from the photo, animals talk, and seven scenes carry one clear story.
import type { HeroTheme } from './heroThemes';
import type { ThemeStory } from './heroThemeStories';
import { pic } from './heroStories/helpers';

export const KINGDOM_THEME: HeroTheme = {
  id: 'kingdom',
  label: 'Kingdom of Talking Animals',
  heroTitle: 'the Friend of the Animals',
  power: 'kindness' as HeroTheme['power'],
  powerLine: 'understands every animal and helps with kindness, courage and listening',
  suitColours: '',
  setting: 'a magical garden kingdom of flowers, waterfalls and talking animals',
  beats: [],
};

const LEO = 'King Leo, a big gentle lion with a thick golden-orange mane, a small gold crown and a red velvet cape';
const HOOT = 'Professor Hoot, a wise brown owl with large amber eyes';
const ELLA = 'Ella, a small grey baby elephant with pink ears';
const PICO = 'Pico, a red, blue and yellow macaw';

export const KINGDOM_STORY: ThemeStory = {
  themeId: 'kingdom',
  source: 'hand',
  title: '{name} and the Kingdom of Talking Animals',
  heroTitle: 'the Friend of the Animals',
  subtitle: 'A Magical Garden Adventure',
  powerLine: KINGDOM_THEME.powerLine,
  defaultSuitColours: '',
  cast: [LEO, HOOT, ELLA, PICO],
  cover: pic('everyday',
    '{name} standing in front of a flower-covered stone arch in a magical garden, King Leo the lion on one side, Ella the baby elephant on the other, Pico the macaw and Professor Hoot the owl on branches, waterfalls and a far castle behind',
    'warm, confident smile, looking at the viewer', 'full-length front view, open sky and leaves in the top third', 'golden morning sunbeams, hanging lanterns, floating sparkles'),
  back: {
    ...pic('everyday', '{name} waving with King Leo, Ella, Pico and Professor Hoot under the glowing Great Tree at sunset', 'joyful, big smile', 'wide group view', 'pink and gold sunset'),
    blurb: 'Kindness, courage and listening can bring back the light.',
  },
  pages: [
    {
      heading: 'The Golden Gate', narration: 'One day, behind the flowers, {name} found a golden gate that had never been there before.', dialogue: '',
      lines: [{ speaker: 'Professor Hoot', line: 'We have been waiting for you, {name}.' }, { speaker: '{name}', line: 'A talking owl? Okay... I\'m coming!' }],
      action: ['{name} crouches by the garden fence, notices the gate shimmering with golden light, then stands up slowly while Pico flutters past', 'Professor Hoot leans down from the branch and speaks; {name} turns, amazed, and steps toward the opening gate'],
      wide: pic('everyday', '{name} kneeling beside a white garden fence among pink and purple flowers, a tall golden gate glowing under a mossy arch, Professor Hoot the owl on a branch above it and Pico the macaw flying past, a waterfall beyond', 'curious, wide-eyed wonder', 'medium-wide view from the side, the child large in the foreground', 'golden light pouring from the gate, sunbeams through leaves'),
      close: pic('everyday', '{name} looking up at Professor Hoot the owl', 'amazed smile', 'close-up', 'golden light'),
    },
    {
      heading: 'King Leo', narration: 'Beyond the gate was a kingdom where every animal could speak.', dialogue: '',
      lines: [{ speaker: 'King Leo', line: 'Welcome, {name}! I am King Leo.' }, { speaker: '{name}', line: 'You can all talk? This is amazing!' }],
      action: ['{name} walks into the sunny village and stops in front of King Leo; Ella the baby elephant lifts her trunk to say hello', 'King Leo lowers his big head kindly and speaks; then a close view of {name}\'s delighted face; everyone laughs together'],
      wide: pic('everyday', '{name} in a cobbled village with thatched cottages and purple roofs, facing King Leo the lion and Ella the baby elephant, Pico the macaw and Professor Hoot the owl on a branch above', 'awestruck, mouth a little open', 'wide view over the child\'s shoulder', 'bright blue sky, soft sun, flags and flowers'),
      close: pic('everyday', '{name} beside King Leo the lion', 'huge delighted grin', 'close-up', 'bright daylight'),
    },
    {
      heading: 'The Great Tree', narration: 'But the Great Tree was losing its light. Its golden seed needed help.', dialogue: '',
      lines: [{ speaker: 'Professor Hoot', line: 'This seed needs kindness, courage, and listening.' }, { speaker: '{name}', line: 'Then I\'ll help bring the light back. I promise.' }],
      action: ['{name} looks up at the fading Great Tree as golden leaves drift down; Professor Hoot sits on a root beside a tiny glowing seed', 'close view of {name}\'s cupped hands holding the glowing seed, sparks rising; {name} looks up and makes a promise'],
      wide: pic('everyday', '{name} looking up at an enormous ancient tree with fading golden leaves, Professor Hoot the owl on a mossy root next to a small glowing golden seed, a fox and a squirrel watching', 'concerned and caring', 'wide view from behind the child, the tree towering above', 'misty, fading gold light'),
      close: pic('everyday', '{name} holding a glowing golden seed in cupped hands', 'serious, brave', 'close-up', 'warm glow from the seed'),
    },
    {
      heading: 'Kindness', narration: 'First came kindness, at the sparkling river.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'One step at a time, Ella. I\'ll stay with you.' }, { speaker: 'Ella', line: 'I can do it... I can do it!' }],
      action: ['{name} wades beside Ella in the shallow river and steadies her with a gentle hand while King Leo and little monkeys watch', 'Ella splashes across to the mossy bank, lifts her trunk and cheers; {name} laughs and claps'],
      wide: pic('everyday', '{name} barefoot in a shallow turquoise river helping Ella the baby elephant step between mossy stones, King Leo the lion on the bank, small monkeys on a rope bridge', 'gentle, encouraging smile', 'medium-wide view from the river', 'sunbeams through jungle leaves, sparkling water'),
      close: pic('everyday', '{name} beside Ella the baby elephant', 'proud smile', 'close-up', 'sparkling light'),
    },
    {
      heading: 'Courage', narration: 'Then came courage, when Pico needed help.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'Hold still, Pico. Almost there...' }, { speaker: 'Pico', line: 'Thank you, {name}! You saved me!' }],
      action: ['{name} kneels and carefully loosens the vines around Pico\'s wing; close view of the careful hands and focused face', 'Pico springs free and flies a happy circle in the open sky; {name} looks up, smiling with relief'],
      wide: pic('everyday', '{name} kneeling in a green forest, gently freeing Pico the macaw from tangled vines, a young deer watching', 'focused, brave and careful', 'medium view, the child and bird large in the frame', 'soft forest light with blue sky beyond'),
      close: pic('everyday', '{name} smiling up at Pico the macaw flying', 'relieved happy smile', 'close-up', 'bright sky'),
    },
    {
      heading: 'Listening', narration: 'That night, {name} listened to every animal\'s story, and planted the seed.', dialogue: '',
      lines: [{ speaker: '{name}', line: 'Shine again, Great Tree.' }],
      action: ['{name} sits by a small campfire with the animals, listening and nodding as sparks float up to the stars', '{name} kneels at the roots and places the seed in the earth; golden light races up the trunk into every branch while {name} watches in wonder'],
      wide: pic('everyday', '{name} sitting cross-legged by a small safe campfire ringed with stones at night, King Leo the lion, Ella the baby elephant, Professor Hoot the owl, Pico the macaw and a deer gathered close', 'calm, listening closely', 'medium-wide view at eye level', 'warm firelight, deep blue starry sky with a crescent moon'),
      close: pic('everyday', '{name} lit by golden light', 'wonder', 'close-up', 'golden glow'),
    },
    {
      heading: 'Together', narration: 'And the light returned to the kingdom.', dialogue: '',
      lines: [{ speaker: 'King Leo', line: 'You stood with us, {name}. You are our hero.' }, { speaker: '{name}', line: 'We did it, together!' }],
      action: ['{name} raises a happy fist beside King Leo as petals swirl under the glowing Great Tree; Ella trumpets and the monkeys dance', 'King Leo smiles at {name} and speaks; {name} hugs his mane and everyone celebrates as Pico flies overhead'],
      wide: pic('everyday', '{name} standing with one arm around King Leo the lion under the glowing Great Tree full of lanterns and blossom, Ella the baby elephant, a deer, little monkeys, Pico the macaw and Professor Hoot the owl all around', 'proud, joyful, big smile', 'full-length group view', 'pink and gold sunset, floating petals'),
      close: pic('everyday', '{name} laughing with King Leo the lion', 'joyful laugh', 'close-up', 'sunset glow'),
    },
  ],
};
