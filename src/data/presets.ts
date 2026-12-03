import { SITE_IMAGES } from './siteImages';
import { HERO_IMAGES } from './heroImages';
import type {
  AgeGroup,
  AnimationMotion,
  ArtStyle,
  BookBackground,
  BookFont,
  CharacterBible,
  ComicLayout,
  EkiddyProject,
  StoryGenre,
} from '../types/ekiddy';

export const AGE_GROUPS: { value: AgeGroup; label: string; hint: string }[] = [
  { value: '0-3', label: '0–3 yrs', hint: 'Warm rhythmic sentences' },
  { value: '4-6', label: '4–6 yrs', hint: 'Playful early reader' },
  { value: '5-7', label: '5–7 yrs', hint: 'Curiosity & wonder' },
  { value: '7-9', label: '7–9 yrs', hint: 'Rich mini-chapters' },
  { value: '9-12', label: '9–12 yrs', hint: 'Creative adventure' },
];

export const STORY_GENRES: {
  genre: StoryGenre;
  emoji: string;
  tagline: string;
  starterIdea: string;
  gradient: string;
  image: string;
}[] = [
  {
    genre: 'Fairy Tale',
    emoji: '🧚',
    tagline: 'Starlight castles & gentle magic',
    starterIdea: 'A young rabbit discovers a glowing key hidden inside a singing oak tree.',
    gradient: 'linear-gradient(135deg, #EDE9FE 0%, #FFE4DF 100%)',
    image: SITE_IMAGES['tpl-fairy-tale'],
  },
  {
    genre: 'Adventure',
    emoji: '🧭',
    tagline: 'Maps, treehouses & brave quests',
    starterIdea: 'Two best friends build a paper-map boat to find the Whispering Waterfall.',
    gradient: 'linear-gradient(135deg, #E0F2FE 0%, #FFF3CC 100%)',
    image: SITE_IMAGES['tpl-adventure'],
  },
  {
    genre: 'Bedtime',
    emoji: '🌙',
    tagline: 'Soft lullabies & starry dreams',
    starterIdea: 'A sleepy cloud drifts across the town tucking every little lantern into bed.',
    gradient: 'linear-gradient(135deg, #E8EAFF 0%, #F3E8FF 100%)',
    image: SITE_IMAGES['tpl-bedtime'],
  },
  {
    genre: 'Educational',
    emoji: '🔬',
    tagline: 'Curious science & nature facts',
    starterIdea: 'Why do fireflies blink in summer? Luna follows a spark to learn how light works.',
    gradient: 'linear-gradient(135deg, #DCFCE7 0%, #E0F2FE 100%)',
    image: SITE_IMAGES['tpl-educational'],
  },
  {
    genre: 'Fantasy',
    emoji: '🐉',
    tagline: 'Cloud dragons & floating islands',
    starterIdea: 'A teacup dragon forgets how to breathe warm cocoa steam before the winter festival.',
    gradient: 'linear-gradient(135deg, #FCE7F3 0%, #EDE9FE 100%)',
    image: SITE_IMAGES['tpl-fantasy'],
  },
  {
    genre: 'Funny',
    emoji: '🤪',
    tagline: 'Silly mix-ups & giggles',
    starterIdea: 'A penguin opens an umbrella shop in the sunny desert and invents rainbow shade.',
    gradient: 'linear-gradient(135deg, #FEF3C7 0%, #FFE4DF 100%)',
    image: SITE_IMAGES['tpl-funny'],
  },
  {
    genre: 'Moral Story',
    emoji: '💛',
    tagline: 'Kindness, honesty & sharing',
    starterIdea: 'A proud squirrel learns that sharing acorns turns a quiet forest into a feast.',
    gradient: 'linear-gradient(135deg, #FFF3CC 0%, #DCFCE7 100%)',
    image: SITE_IMAGES['tpl-moral-story'],
  },
  {
    genre: 'Friendship',
    emoji: '🤝',
    tagline: 'Teamwork across differences',
    starterIdea: 'A shy hedgehog and a bouncy puppy team up to rescue a kite stuck in a windmill.',
    gradient: 'linear-gradient(135deg, #FFE4DF 0%, #E0F2FE 100%)',
    image: SITE_IMAGES['tpl-friendship'],
  },
  {
    genre: 'Family',
    emoji: '🏡',
    tagline: 'Cozy kitchens & grandparent tales',
    starterIdea: 'Grandpa’s old attic compass spins whenever someone bakes cinnamon stars.',
    gradient: 'linear-gradient(135deg, #FFEDD5 0%, #FEF3C7 100%)',
    image: SITE_IMAGES['tpl-family'],
  },
  {
    genre: 'Animals',
    emoji: '🦊',
    tagline: 'Woodland & ocean critters',
    starterIdea: 'A curious baby fox starts a moonlight orchestra with owls, frogs, and crickets.',
    gradient: 'linear-gradient(135deg, #D1FAE5 0%, #FEF9C3 100%)',
    image: SITE_IMAGES['tpl-animals'],
  },
];

export const STORY_LANGUAGES = ['English', 'Tamil', 'Hindi'];

export const BOOK_LANGUAGES = [
  'English',
  'Tamil',
  'Hindi',
  'Spanish',
  'French',
  'Arabic',
  'Chinese',
  'Japanese',
];

export const ART_STYLES: {
  style: ArtStyle;
  palette: [string, string, string];
  badge: string;
  description: string;
}[] = [
  {
    style: 'Storybook Illustration',
    palette: ['#6558E8', '#FF806B', '#FFD66B'],
    badge: 'Classic',
    description: 'Warm gouache & inked storybook magic',
  },
  {
    style: '3D Cartoon',
    palette: ['#4F46E5', '#38BDF8', '#FBBF24'],
    badge: 'Playful',
    description: 'Plush rounded shapes with bright highlights',
  },
  {
    style: 'Pixar-inspired 3D',
    palette: ['#3B82F6', '#F97316', '#FDE047'],
    badge: 'Cinematic',
    description: 'Soft studio lighting & expressive depth',
  },
  {
    style: 'Watercolor',
    palette: ['#818CF8', '#FB7185', '#FCD34D'],
    badge: 'Gentle',
    description: 'Airy translucent washes & soft edges',
  },
  {
    style: 'Disney-inspired Fairy Tale',
    palette: ['#7C3AED', '#EC4899', '#FACC15'],
    badge: 'Enchanted',
    description: 'Sweeping twilight skies & golden castles',
  },
  {
    style: 'Anime',
    palette: ['#6366F1', '#F43F5E', '#38BDF8'],
    badge: 'Vibrant',
    description: 'Crisp cel shading & sparkling skies',
  },
  {
    style: 'Clay Animation',
    palette: ['#F97316', '#10B981', '#FBBF24'],
    badge: 'Tactile',
    description: 'Cozy handcrafted stop-motion clay look',
  },
  {
    style: 'Paper Cut',
    palette: ['#6558E8', '#FF806B', '#34D399'],
    badge: 'Layered',
    description: 'Crafted shadow-box paper silhouettes',
  },
  {
    style: 'Hand Drawn',
    palette: ['#475569', '#F59E0B', '#6558E8'],
    badge: 'Sketchbook',
    description: 'Charming colored pencil & ink strokes',
  },
  {
    style: 'Digital Painting',
    palette: ['#4338CA', '#F472B6', '#FDE047'],
    badge: 'Painterly',
    description: 'Rich atmospheric brushwork & glow',
  },
];

export const SUGGESTED_IDEAS = [
  'Luna the Moon Rabbit follows a trail of lost starlight lanterns back to the Whispering Woods.',
  'Max and Pip the Puppy discover a secret treehouse library where every book opens a doorway.',
  'A shy little cloud named Puff learns how to paint rainbows after the afternoon rain.',
  'Bolt the tiny clockwork robot plants a sunflower seed on top of a floating sky island.',
  'Maya visits Grandma’s spice garden and shrinks down to meet the friendly honeybee orchestra.',
  'A sleepy cloud who collects lost lullabies drifts over a quiet town and tucks every lantern to sleep.',
  'A penguin opens an umbrella shop in the sunny desert and invents rainbow shade for thirsty travellers.',
  'A teacup dragon forgets how to breathe warm cocoa steam before the winter festival.',
  'A curious baby fox starts a moonlight orchestra with owls, frogs and crickets in the whispering forest.',
  'A proud squirrel learns that sharing acorns turns a quiet forest into a feast.',
  'A shy hedgehog and a bouncy puppy team up to rescue a kite stuck in a windmill.',
  'Grandpa’s old attic compass spins whenever someone bakes cinnamon stars in the cozy kitchen.',
  'A young rabbit discovers a glowing key hidden inside a singing oak tree in a starlight castle garden.',
  'Two best friends build a paper-map boat to find the Whispering Waterfall beyond the hills.',
  'A sleepy lighthouse keeper befriends a baby whale who hums the tide to sleep every night.',
  'A tiny gardener grows a beanstalk library where every leaf is a page of a bedtime story.',
  'A brave little firefly lights the way home for a lost ladybird on the darkest night of the year.',
  'A snowman who loves summer builds a cool cave of ice cream for his friends in the park.',
  'A musical turtle carries a tiny concert hall on his shell across a pond full of singing frogs.',
  'A forgetful wizard’s hat keeps casting spells that turn breakfast into bouncing jelly.',
  'A little sailor finds a message in a bottle from a mermaid who lost her giggle in the coral reef.',
  'A pocket-sized knight rides a ladybird to guard the strawberry patch from the grumpy crow.',
  'A moonbeam painter colours the night sky with chalk stars for children who cannot sleep.',
  'A clever crow collects shiny buttons to trade for a warm nest before the autumn rain.',
  'A tiny baker bakes moon-shaped cookies that make dreams sweet in the village bakery.',
  'A lost sock becomes the captain of a washing-machine sea voyage with brave button sailors.',
  'A giggling raindrop races its friends down the windowpane to reach the garden first.',
  'A gentle giant grows a rooftop garden where birds hold their morning meetings.',
  'A little inventor builds a bicycle that pedals through clouds to deliver birthday balloons.',
  'A shy star falls into a farmer’s field and learns to shine from a kind firefly family.',
  'A talking teapot pours stories instead of tea for children gathered around the fireplace.',
  'A small octopus paints the ocean floor with eight brushes while the seahorses dance.',
  'A brave chick crosses the farmyard to return a lost feather to the sleepy old owl.',
  'A windmill keeper catches runaway clouds in jam jars to save the village picnic.',
  'A curious mole digs a tunnel to the centre of a giant birthday cake in the meadow.',
  'A little ghost who is afraid of the dark makes friends with a glow-worm in the old library.',
];

// Pick a random story idea, never the same one twice in a row. Tapping the
// Random idea button again re-rolls for another one. Purely local, no API.
export function pickRandomIdea(exclude?: string): string {
  if (SUGGESTED_IDEAS.length === 0) return '';
  if (SUGGESTED_IDEAS.length === 1) return SUGGESTED_IDEAS[0];
  let pick = SUGGESTED_IDEAS[Math.floor(Math.random() * SUGGESTED_IDEAS.length)];
  while (pick === exclude) {
    pick = SUGGESTED_IDEAS[Math.floor(Math.random() * SUGGESTED_IDEAS.length)];
  }
  return pick;
}

export const DEFAULT_CHARACTER: CharacterBible = {
  id: 'char-luna',
  name: 'Luna',
  kind: 'Moon Rabbit',
  face: 'big brown eyes, round cheeks, gentle smile',
  hair: 'soft white fur, long ears with pink insides',
  outfit: 'sky-blue hooded cloak with a small yellow star',
  colors: 'white, sky blue, soft yellow',
  accessories: 'tiny glowing lantern, yellow flower behind one ear',
  expression: 'kind, curious',
};

export const SAMPLE_ANIMATION_CHARACTERS: {
  id: string;
  name: string;
  role: string;
  colors: string;
  kind: string;
}[] = [
  {
    id: 'sample-max',
    name: 'Max',
    role: 'Boy hero',
    colors: 'indigo hoodie, yellow star backpack, denim shorts',
    kind: 'curious young explorer',
  },
  {
    id: 'sample-lily',
    name: 'Lily',
    role: 'Girl hero',
    colors: 'coral sunhat, lavender overalls, rainbow sneakers',
    kind: 'cheerful inventor',
  },
  {
    id: 'sample-pip',
    name: 'Pip',
    role: 'Puppy friend',
    colors: 'caramel & cream fur, red collar with gold bell',
    kind: 'playful spotted puppy',
  },
  {
    id: 'sample-luna',
    name: 'Luna',
    role: 'Moon rabbit hero',
    colors: 'soft white fur, sky-blue hooded cloak, tiny glowing lantern',
    kind: 'gentle moon rabbit',
  },
  {
    id: 'sample-zara',
    name: 'Zara',
    role: 'Star fairy',
    colors: 'golden dress, sparkly wings, star wand',
    kind: 'twinkling star fairy',
  },
  {
    id: 'sample-milo',
    name: 'Milo',
    role: 'Little robot friend',
    colors: 'teal round body, orange antenna, friendly smile',
    kind: 'helpful little robot',
  },
];

// The same four hero characters are offered across the whole
// website (user, 3 Dec 2026): story, picture book, animation,
// music video and comic. One consistent image per hero everywhere.
export const HERO_VIDEO_OPTIONS: {
  id: string;
  name: string;
  role: string;
  costume: string;
  image: string;
  character: CharacterBible;
  storyIdea: string;
  musicPrompt: string;
  comicIdea: string;
}[] = [
  {
    id: 'hero-superman',
    name: 'Superman',
    role: 'Blue suit, red cape',
    costume: 'a blue superhero suit with a red cape and red boots',
    image: HERO_IMAGES['hero-superman'],
    character: {
      id: 'hero-superman', name: 'Superman', kind: 'Flying superhero',
      face: 'kind smile, brave eyes', hair: 'neat black hair',
      outfit: 'blue superhero suit with a red cape and red boots',
      colors: 'blue, red, yellow', accessories: 'flowing red cape',
      expression: 'brave, kind',
    },
    storyIdea: 'Superman flies over the city and helps a lost little kite find its way back to a child in the park.',
    musicPrompt: 'A cheerful hero song about Superman flying over the city, helping friends and saving the day with kindness',
    comicIdea: 'Superman catches a runaway parade balloon and returns it to the children at the town fair',
  },
  {
    id: 'hero-spider-man',
    name: 'Spider-Man',
    role: 'Red and blue web suit',
    costume: 'a red and blue web-patterned superhero suit',
    image: HERO_IMAGES['hero-spider-man'],
    character: {
      id: 'hero-spider-man', name: 'Spider-Man', kind: 'Web-swinging superhero',
      face: 'big white mask eyes, friendly grin', hair: 'covered by a red web mask',
      outfit: 'red and blue web-patterned superhero suit',
      colors: 'red, blue', accessories: 'web lines for swinging',
      expression: 'playful, brave',
    },
    storyIdea: 'Spider-Man swings between the rooftops to rescue a kitten stuck on a tall clock tower.',
    musicPrompt: 'A bouncy hero song about Spider-Man swinging through the city, climbing walls and helping neighbours',
    comicIdea: 'Spider-Man webs a wobbly bridge back together so the school bus can cross safely',
  },
  {
    id: 'hero-iron-man',
    name: 'Iron Man',
    role: 'Red and gold armour',
    costume: 'red and gold powered superhero armour with a glowing chest light',
    image: HERO_IMAGES['hero-iron-man'],
    character: {
      id: 'hero-iron-man', name: 'Iron Man', kind: 'Armoured inventor superhero',
      face: 'glowing white eye lights in a gold faceplate', hair: 'covered by red and gold armour',
      outfit: 'red and gold powered superhero armour with a glowing chest light',
      colors: 'red, gold', accessories: 'glowing chest light and palm lights',
      expression: 'clever, confident',
    },
    storyIdea: 'Iron Man builds a friendly robot helper to fix the town lighthouse before the big storm.',
    musicPrompt: 'An upbeat hero song about Iron Man inventing gadgets, flying in red and gold armour and helping the city',
    comicIdea: 'Iron Man invents a magnet crane to lift a fallen tree off the playground slide',
  },
  {
    id: 'hero-batman',
    name: 'Batman',
    role: 'Dark suit and cape',
    costume: 'a dark grey and black superhero suit with a flowing cape and cowl',
    image: HERO_IMAGES['hero-batman'],
    character: {
      id: 'hero-batman', name: 'Batman', kind: 'Night-time detective superhero',
      face: 'calm, determined eyes under a pointed-ear cowl', hair: 'covered by a dark cowl',
      outfit: 'dark grey and black superhero suit with a flowing cape and yellow belt',
      colors: 'dark grey, black, yellow', accessories: 'utility belt and flowing cape',
      expression: 'calm, clever',
    },
    storyIdea: 'Batman follows moonlit clues through the city to find the missing library book before bedtime.',
    musicPrompt: 'A gentle hero song about Batman gliding over the moonlit city, solving clues and keeping everyone safe',
    comicIdea: 'Batman tracks glowing footprints across the rooftops to find a lost puppy before dinner',
  },
];


// Ten ready-made video prompt ideas per hero (user, 3 Dec 2026):
// cute, funny and interesting — the little hero saving and helping
// people, talking with them, school/kindergarten fun. The Random
// button in Animation Studio cycles through the chosen hero's ten.
export const HERO_VIDEO_IDEAS: Record<string, string[]> = {
  'hero-superman': [
    'Little Superman flies over the kindergarten playground to rescue a runaway kite, lands gently and tells the children, "Hold tight, heroes — the wind is just playing with us!"',
    'Little Superman hears a grandma calling for help, flies down to carry her heavy shopping bags, and she laughs, "You are stronger than my grandson!" as he says, "Happy to help, Grandma!"',
    'Little Superman catches a falling ice-cream cart before it tips over, saves every cone, and tells the cheering children, "No ice cream left behind!"',
    'Little Superman flies to school because the school bus has a flat tyre, lifts the bus gently while the driver fixes it, and the children shout, "Superman is our bus hero!"',
    'Little Superman uses his super breath to blow soap bubbles as big as balloons for the kindergarten class, then giggles, "Pop them gently, friends!"',
    'Little Superman rescues a kitten stuck on a rooftop, floats down slowly and tells its owner, "She was only watching the clouds, like me!"',
    'Little Superman helps the firefighters by carrying a bucket of water so fast that everyone laughs, and he says, "Teamwork makes us super!"',
    'Little Superman flies a lost baby bird back to its nest, waves to its mother and whispers, "Home safe, little friend."',
    'Little Superman stops a runaway pram rolling down the park path, returns it to the smiling mother and says, "I caught it just in time!"',
    'Little Superman teaches the kindergarten children to fly like heroes on the playground, running with capes made of towels, and cheers, "Everyone can be a hero by being kind!"',
  ],
  'hero-spider-man': [
    'Little Spider-Man swings over the school gate to catch a runaway balloon, webs it gently and tells the children, "Got it! Balloons cannot escape my webs!"',
    'Little Spider-Man climbs the kindergarten wall to rescue a toy stuck on the roof, flips down and says, "One toy saved, zero tears!"',
    'Little Spider-Man webs a wobbly ladder steady so the painter can climb down safely, and the painter laughs, "Best helper in the city!"',
    'Little Spider-Man swings through the park to return a lost lunchbox to a little girl, landing with a bow and saying, "Lunch delivery, hero style!"',
    'Little Spider-Man makes a soft web trampoline so the kindergarten children can bounce safely, giggling, "Bounce high, land soft!"',
    'Little Spider-Man helps a grandpa cross the busy street by webbing a funny stop sign, then walks him across saying, "Slow and safe, Grandpa."',
    'Little Spider-Man rescues a puppy tangled in ribbons at the school fair, unties it with tiny webs and says, "You are free, little buddy!"',
    'Little Spider-Man swings from tree to tree to hang party lights for the kindergarten picnic, and the teacher cheers, "You made it sparkle!"',
    'Little Spider-Man catches falling apples in a web basket under the orchard tree and tells the farmer, "Not one apple wasted!"',
    'Little Spider-Man teaches his class to make paper webs for art time, sticks one on his head by mistake and laughs, "Oops — hero hat!"',
  ],
  'hero-iron-man': [
    'Little Iron Man flies to kindergarten in his red and gold armour, uses his palm lights as torches during a power cut and tells the class, "Do not worry, I brought the sunshine!"',
    'Little Iron Man builds a tiny robot that waters the school garden, and the children clap as he says, "Say hello to my helper, Sprout!"',
    'Little Iron Man rescues a toy boat stuck in the park pond with a magnet gadget, handing it back with, "Mission complete, captain!"',
    'Little Iron Man fixes the school bell with his clever tools so lunch starts on time, and everyone cheers, "Iron Man saved lunch!"',
    'Little Iron Man uses his armour fan to cool the children on a hot playground day, laughing, "Superhero air-conditioning, coming up!"',
    'Little Iron Man helps a grandma find her lost glasses with his scanner light, then bows and says, "Found them, Grandma!"',
    'Little Iron Man builds a bubble machine for the kindergarten party that fills the hall with giant bubbles, giggling, "Science is magic you can touch!"',
    'Little Iron Man flies up to untangle the flag on the school roof, lands with a superhero pose and says, "Flag flying proudly again!"',
    'Little Iron Man invents a snack-delivery drone for the picnic, and when it drops a cupcake on his helmet he laughs, "Oops, extra frosting!"',
    'Little Iron Man teaches the children to build cardboard robot suits, marches with them around the classroom and cheers, "We are all inventors today!"',
  ],
  'hero-batman': [
    'Little Batman glides over the kindergarten at dusk to find a lost teddy bear, follows tiny footprints and tells the child, "Case solved — teddy is home."',
    'Little Batman helps the librarian find the missing storybook by following glitter clues, whispering, "Every clue tells a story."',
    'Little Batman rescues a kitten hiding under the school steps, wraps it in his cape and says softly, "You are safe now, little one."',
    'Little Batman uses his torch to guide children across the dark park path to their parents, and they giggle, "Batman is our night light!"',
    'Little Batman solves the mystery of the missing kindergarten cookies and discovers the class hamster hiding them, laughing, "The smallest suspect of all!"',
    'Little Batman glides down to stop a runaway shopping trolley in the market, returns it to the shopkeeper and says, "No trolley escapes me."',
    'Little Batman teaches the children to listen like detectives during story time, cupping his ears and whispering, "Heroes listen first."',
    'Little Batman helps a grandpa find his way home in the foggy street, walking beside him and saying, "Follow my cape, Grandpa."',
    'Little Batman builds a cosy blanket fort cave in the classroom for reading time and invites everyone in, "Welcome to the Bat-Cave library!"',
    'Little Batman tracks glowing footprints across the playground to return a lost puppy to its owner, smiling, "Another friend found before bedtime."',
  ],
};

// Same four heroes, named for use outside video creation.
export const HERO_CHARACTERS = HERO_VIDEO_OPTIONS;
export type HeroCharacter = (typeof HERO_VIDEO_OPTIONS)[number];

export const ANIMATION_MOTIONS: AnimationMotion[] = [
  'Talk & smile',
  'Wave hello',
  'Walk',
  'Run',
  'Dance',
  'Jump for joy',
];

export const MUSIC_GENRES = [
  'Cheerful pop',
  'Gentle lullaby',
  'Playful folk',
  'Upbeat dance',
];

// Song templates shown inside the Music Video tab. Tapping one
// fills the song prompt (and its genre) for the user to edit.
export const MUSIC_TEMPLATES: {
  name: string;
  emoji: string;
  tagline: string;
  prompt: string;
  genre: string;
  image?: string;
}[] = [
  ...HERO_VIDEO_OPTIONS.map((h) => ({
    name: `${h.name} Hero Song`,
    emoji: '🦸',
    tagline: h.role,
    prompt: h.musicPrompt,
    genre: 'Cheerful pop',
    image: h.image,
  })),
  { name: 'Brushing Teeth', emoji: '🪥', tagline: 'Brush, wash, smile', prompt: 'A cheerful, bouncy song about brushing teeth in the morning, for a 5-year-old', genre: 'Cheerful pop' },
  { name: 'Alphabet Song', emoji: '🔤', tagline: 'A to Z, sing along', prompt: 'A happy sing-along song that teaches the alphabet A to Z with a word for every letter', genre: 'Playful folk' },
  { name: 'Numbers 1 to 10', emoji: '🔢', tagline: 'Count and clap', prompt: 'A playful counting song from 1 to 10, with claps and animals to count', genre: 'Playful folk' },
  { name: 'Good Morning', emoji: '🌞', tagline: 'Wake up smiling', prompt: 'A bright good-morning song about waking up, stretching and greeting the sun', genre: 'Cheerful pop' },
  { name: 'Bedtime Lullaby', emoji: '🌙', tagline: 'Soft and sleepy', prompt: 'A soft, slow lullaby about the moon, stars and sleepy little animals going to bed', genre: 'Gentle lullaby' },
  { name: 'Animal Friends', emoji: '🦁', tagline: 'Roar, hop and quack', prompt: 'A fun song about animal friends — a lion, a frog and a duck — and the sounds they make', genre: 'Upbeat dance' },
  { name: 'Rainy Day', emoji: '🌧️', tagline: 'Puddle-jumping fun', prompt: 'A joyful song about a rainy day, umbrellas, puddles and jumping in the rain', genre: 'Upbeat dance' },
  { name: 'Sharing is Caring', emoji: '🤝', tagline: 'Share and smile', prompt: 'A warm, gentle song about sharing toys and snacks with friends', genre: 'Gentle lullaby' },
];

// Comic templates shown inside the Comic Creator tab. Tapping one
// fills the comic idea for the user to edit.
export const COMIC_TEMPLATES: {
  name: string;
  emoji: string;
  tagline: string;
  idea: string;
  image?: string;
}[] = [
  ...HERO_VIDEO_OPTIONS.map((h) => ({
    name: `${h.name} Hero Comic`,
    emoji: '🦸',
    tagline: h.role,
    idea: h.comicIdea,
    image: h.image,
  })),
  { name: 'Superhero Day', emoji: '🦸', tagline: 'A tiny hero saves the day', idea: 'Bolt the little hero saves the town fair from a runaway kite' },
  { name: 'Space Adventure', emoji: '🚀', tagline: 'A rocket to the moon', idea: 'Luna and Max build a cardboard rocket and fly to the moon to meet a friendly alien' },
  { name: 'The Lost Kite', emoji: '🪁', tagline: 'Chase it through town', idea: 'Pip loses his favourite kite and chases it through the market, the park and the rooftops' },
  { name: 'Moonlight Bakery', emoji: '🌙', tagline: 'Cakes for sleepy dragons', idea: 'Luna and Max open a moonlight bakery for sleepy dragons who love star-shaped cookies' },
  { name: 'Talking Animals', emoji: '🦊', tagline: 'The forest speaks', idea: 'A clever fox and a chatty parrot solve the mystery of the missing honey pot' },
  { name: 'The Magic Garden', emoji: '🌻', tagline: 'Seeds that sing', idea: 'A shy gardener plants seeds that grow into singing flowers overnight' },
  { name: 'Pirate Treasure', emoji: '🏴‍☠️', tagline: 'X marks the spot', idea: 'Two friends find a treasure map in a bottle and sail a paper boat to the hidden island' },
  { name: 'Rainy Day Rescue', emoji: '☔', tagline: 'A umbrella brigade', idea: 'When the rain floods the playground, the animal friends build a leaf-boat rescue' },
];

export const BOOK_LAYOUT_OPTIONS: { value: 'top' | 'bottom' | 'left' | 'right'; label: string }[] = [
  { value: 'top', label: 'Picture on top' },
  { value: 'bottom', label: 'Picture on bottom' },
  { value: 'left', label: 'Picture left' },
  { value: 'right', label: 'Picture right' },
];

export const BOOK_BG_OPTIONS: { value: BookBackground; label: string; bg: string; text: string }[] = [
  { value: 'cream', label: 'Cream', bg: '#FDF8EC', text: '#24243A' },
  { value: 'white', label: 'White', bg: '#FFFFFF', text: '#24243A' },
  { value: 'sky', label: 'Sky tint', bg: '#EEF6FF', text: '#1E293B' },
  { value: 'lavender', label: 'Lavender tint', bg: '#F4F1FF', text: '#24243A' },
  { value: 'mint', label: 'Mint tint', bg: '#ECFDF5', text: '#1F2937' },
];

export const BOOK_FONT_OPTIONS: { value: BookFont; label: string }[] = [
  { value: 'Georgia, serif', label: 'Georgia (Classic Storybook)' },
  { value: 'Verdana, sans-serif', label: 'Verdana (Clear Reader)' },
  { value: "'Nunito', 'Comic Sans MS', cursive", label: 'Nunito Playful' },
  { value: "'Trebuchet MS', sans-serif", label: 'Trebuchet Friendly' },
];

export const COMIC_LAYOUT_OPTIONS: { value: ComicLayout; label: string }[] = [
  { value: '2-col', label: '2 columns' },
  { value: '3-col', label: '3 columns' },
  { value: '1-col', label: '1 column (strip)' },
  { value: 'hero-grid', label: 'Dynamic Hero Grid' },
];

export const SAMPLE_LIBRARY_BOOKS: EkiddyProject[] = [
  {
    id: 'sample-book-lantern',
    type: 'book',
    title: 'Luna and the Lantern Tree',
    idea: 'Luna follows a fallen star to the top of the Whispering Oak.',
    status: 'completed',
    sharedToLibrary: true,
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-26T16:30:00Z',
    ageGroup: '4-6',
    genre: 'Fairy Tale',
    language: 'English',
    heroName: 'Luna',
    artStyle: 'Storybook Illustration',
    characterId: 'char-luna',
    bookLayout: 'top',
    bookBg: 'cream',
    bookFont: 'Georgia, serif',
    pages: [
      {
        id: 'sb-1',
        pageNumber: 1,
        title: 'A Spark in the Garden',
        text: 'One twilight evening, Luna noticed a tiny golden glow blinking beneath the daisies. It hummed like a sleepy firefly asking for a friend.',
        illustrationPrompt: 'Luna the Moon Rabbit holding a glowing yellow lantern in a twilight garden',
        illustrationSvgDataUrl: SITE_IMAGES['tpl-fairy-tale'],
        seed: 101,
      },
      {
        id: 'sb-2',
        pageNumber: 2,
        title: 'The Treehouse Ladder',
        text: 'She buttoned her sky-blue cloak and climbed the wooden rungs up into the oak tree, where warm amber windows smiled back.',
        illustrationPrompt: 'Warm glowing treehouse nestled in giant golden leaves at dusk',
        illustrationSvgDataUrl: SITE_IMAGES['hero-storybook'],
        seed: 202,
      },
      {
        id: 'sb-3',
        pageNumber: 3,
        title: 'Sharing the Light',
        text: 'At the highest branch, three baby owls had lost their nightlight. Luna hung her lantern on a twig, and the whole forest sparkled softly.',
        illustrationPrompt: 'Moon Rabbit hanging a golden lantern for baby owls under starry indigo skies',
        illustrationSvgDataUrl: SITE_IMAGES['tpl-bedtime'],
        seed: 303,
      },
      {
        id: 'sb-4',
        pageNumber: 4,
        title: 'Goodnight, Whispering Woods',
        text: 'Wrapped in starlight, Luna drifted home knowing that even the smallest light can brighten a whole woodland.',
        illustrationPrompt: 'Cozy moonlight sky over sleeping forest and glowing river',
        illustrationSvgDataUrl: SITE_IMAGES['tpl-animals'],
        seed: 404,
      },
    ],
  },
  {
    id: 'sample-book-pip',
    type: 'book',
    title: 'Pip and the Cloud Kite',
    idea: 'Max and Pip rescue a runaway rainbow kite above sunny hills.',
    status: 'completed',
    sharedToLibrary: true,
    createdAt: '2026-11-22T09:15:00Z',
    updatedAt: '2026-11-25T14:20:00Z',
    ageGroup: '5-7',
    genre: 'Adventure',
    language: 'English',
    heroName: 'Pip',
    artStyle: 'Watercolor',
    bookLayout: 'left',
    bookBg: 'sky',
    bookFont: "'Nunito', 'Comic Sans MS', cursive",
    pages: [
      {
        id: 'sp-1',
        pageNumber: 1,
        title: 'Breezy Morning',
        text: 'A playful gust lifted Pip’s striped kite high over the meadow, dancing between fluffy cotton clouds.',
        illustrationPrompt: 'Spotted puppy chasing a bright rainbow kite across green hills',
        illustrationSvgDataUrl: SITE_IMAGES['tpl-friendship'],
        seed: 511,
      },
      {
        id: 'sp-2',
        pageNumber: 2,
        title: 'Over the Waterfall',
        text: 'Following the silver string, Pip leaped across smooth river stones while butterflies cheered him on.',
        illustrationPrompt: 'Sparkling waterfall valley with sunlit rainbow mist',
        illustrationSvgDataUrl: SITE_IMAGES['tpl-adventure'],
        seed: 612,
      },
      {
        id: 'sp-3',
        pageNumber: 3,
        title: 'Caught in a Windmill',
        text: 'With a gentle tug and a happy bark, the kite floated safely back down—bringing a pocketful of cloud songs with it.',
        illustrationPrompt: 'Happy puppy holding a kite string near a storybook castle hill',
        illustrationSvgDataUrl: SITE_IMAGES['hero-storybook'],
        seed: 713,
      },
    ],
  },
];
