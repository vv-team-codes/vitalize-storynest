// Superhero Adventure Story Book (user, 15–16 Dec 2026).
// Marvel + DC dropdowns adapt boy/girl (Iron Man -> Iron Girl,
// Superman -> Supergirl, Batman -> Batgirl, Spider-Man -> Spider
// Girl). Original superhero dress symbols are OK (user, 16 Dec 2026).
//
// STRICT CONTINUITY (user, 16 Dec 2026, Ram the Flash book): story
// text and photo show the SAME moment. Chapters 1–5: one locked
// normal outfit only, NO superhero suit — the suit does not exist
// yet. Chapter 6: suit created/earned, FIRST suit appearance.
// Chapters 7–10: exact same suit, never disappears, never changes.
// Dress never changes while travelling or entering/leaving a place;
// location may gradually change on a journey, dress must not.
//
// CHARACTER-SPECIFIC POWER ORIGINS (user, 16 Dec 2026): "How does
// the power come?" options belong to the selected hero only (Flash
// = lightning / Speed Force, never a forest fruit) and appear only
// after the hero is selected. The chosen origin drives chapters
// 4–6 story text and image prompts.

import {
  COVER_PAGES,
  FACE_LOCK,
  IMAGE_PRICE_USD_ESTIMATE,
  NO_BOX_RULE,
  STORYBOOK_SELF_CHECK,
  bookImageCount,
  storybookCostEstimate,
  type StorybookCostEstimate,
} from './storybookImages';

export { FACE_LOCK, IMAGE_PRICE_USD_ESTIMATE, NO_BOX_RULE, STORYBOOK_SELF_CHECK, bookImageCount };
export type { StorybookCostEstimate };

export type HeroGender = 'boy' | 'girl';
/** Origin id, unique per hero (legacy saved ids fall back safely). */
export type PowerPath = string;

/** Page-count logic (user, 16 Dec 2026, clarified): the number
 * box is for the STORY pages between the covers — type 5 to 15
 * story pages. Book structure is exactly front cover + story
 * pages + back cover (dedication/about removed, so no picture is
 * ever repeated). Front and back covers each get their OWN
 * generated image: total pages = story + 2 and generated images
 * = story + 2 (5 story pages = 7 images ≈ $0.47). */
export const MIN_STORY_PAGES = 5;
export const MAX_STORY_PAGES = 15;
export const DEFAULT_STORY_PAGES = 10;
export const STORY_PAGE_OPTIONS = Array.from(
  { length: MAX_STORY_PAGES - MIN_STORY_PAGES + 1 },
  (_, i) => MIN_STORY_PAGES + i,
);
export const NON_STORY_PAGES = COVER_PAGES; // front cover + back cover only

export const isStoryPageOption = (storyPages: number): boolean =>
  Number.isInteger(storyPages) && storyPages >= MIN_STORY_PAGES && storyPages <= MAX_STORY_PAGES;

/** Validate the typed story-page count; clear message or null. */
export const storyPagesError = (storyPages: number): string | null => {
  if (!Number.isFinite(storyPages) || !Number.isInteger(storyPages)) return `Type how many story pages you want (${MIN_STORY_PAGES} to ${MAX_STORY_PAGES}).`;
  if (storyPages < MIN_STORY_PAGES) return `Minimum ${MIN_STORY_PAGES} story pages — type ${MIN_STORY_PAGES} to ${MAX_STORY_PAGES}.`;
  if (storyPages > MAX_STORY_PAGES) return `Maximum ${MAX_STORY_PAGES} story pages for now — type ${MIN_STORY_PAGES} to ${MAX_STORY_PAGES}.`;
  return null;
};

/** Story chapters for a typed story-page count (invalid -> 10). */
export const storyChapterCount = (storyPages: number = DEFAULT_STORY_PAGES): number =>
  isStoryPageOption(storyPages) ? storyPages : DEFAULT_STORY_PAGES;

/** Total book pages: front cover + story pages + back cover. */
export const bookTotalPages = (storyPages: number = DEFAULT_STORY_PAGES): number =>
  storyChapterCount(storyPages) + NON_STORY_PAGES;

export type BookCostEstimate = StorybookCostEstimate;

/** Credits = actual generated images (front cover + story + back). */
export const bookCostEstimate = (storyPages: number = DEFAULT_STORY_PAGES): BookCostEstimate =>
  storybookCostEstimate(storyChapterCount(storyPages));

export interface Superhero {
  id: string;
  universe: 'Marvel' | 'DC';
  boyName: string;
  girlName: string;
  /** Costume description incl. the hero's original symbol. */
  costume: string;
  power: string;
  /** Hero-correct action verb for cover/back wording (Spider-Man
   * swings, Flash runs — never generic "fly"). */
  action: string;
  /** Gender variants where boy/girl are different heroes (King
   * book, 16 Dec 2026: boy named Black Panther got Black Widow's
   * costume/power/action). Name, costume, power and action must
   * always belong to the SAME hero for the chosen gender. */
  boyCostume?: string;
  girlCostume?: string;
  boyPower?: string;
  girlPower?: string;
  boyAction?: string;
  girlAction?: string;
}

export const heroCostume = (hero: Superhero, gender: HeroGender): string =>
  (gender === 'girl' ? hero.girlCostume : hero.boyCostume) || hero.costume;
export const heroPower = (hero: Superhero, gender: HeroGender): string =>
  (gender === 'girl' ? hero.girlPower : hero.boyPower) || hero.power;
export const heroAction = (hero: Superhero, gender: HeroGender): string =>
  (gender === 'girl' ? hero.girlAction : hero.boyAction) || hero.action;

export const SUPERHEROES: Superhero[] = [
  { id: 'iron', universe: 'Marvel', boyName: 'Iron Man', girlName: 'Iron Girl', costume: 'a red and gold armoured suit with a glowing round light on the chest, glowing palm lights and gold boots', power: 'armour flight and helping hands of light', action: 'fly' },
  { id: 'spider', universe: 'Marvel', boyName: 'Spider-Man', girlName: 'Spider Girl', costume: 'a red and blue suit with a small spider symbol on the chest and white eye lenses on the hood pushed back so the face is fully visible', power: 'climbing, swinging and super-quick rescue jumps', action: 'swing' },
  { id: 'captain', universe: 'Marvel', boyName: 'Captain America', girlName: 'Captain Marvel', costume: 'a blue, red and gold suit with a gold star symbol on the chest and a red sash belt', power: 'glowing energy flight and super strength', action: 'fly', boyCostume: 'a blue suit with a white star on the chest, red and white stripes at the waist, brown belt and a round red, white and blue shield', boyPower: 'super strength, courage and a protective shield', boyAction: 'protect' },
  { id: 'thor', universe: 'Marvel', boyName: 'Thor', girlName: 'Thor Girl', costume: 'silver armour with a red cape and round silver discs on the chest plate', power: 'thunder-light flight and storm-clearing wind', action: 'fly' },
  { id: 'hulk', universe: 'Marvel', boyName: 'Hulk', girlName: 'Hulk Girl', costume: 'a purple and green strong-hero suit with a bold fist symbol on the chest', power: 'super strength to lift and clear heavy things', action: 'lift' },
  { id: 'panther', universe: 'Marvel', boyName: 'Black Panther', girlName: 'Panther Girl', costume: 'a sleek black panther suit with silver claw necklace, silver trim lines and pointed panther ears on the hood pushed back so the face is fully visible', power: 'super strength, agility, sharp senses and silent leaping', action: 'leap' },
  { id: 'widow', universe: 'Marvel', boyName: 'Widow Hero', girlName: 'Black Widow', costume: 'a black suit with red belt details and a small red hourglass symbol on the chest', power: 'super agility, climbing and clever gadgets', action: 'climb' },
  { id: 'witch', universe: 'Marvel', boyName: 'Scarlet Hero', girlName: 'Scarlet Witch', costume: 'a deep red coat suit with a red crown-like headpiece and red glowing hands', power: 'red magic light that lifts and protects', action: 'shine', boyCostume: 'a deep red coat suit with a red belt and red glowing hands' },
  { id: 'storm', universe: 'Marvel', boyName: 'Storm Hero', girlName: 'Storm', costume: 'a white and silver suit with a flowing cape and a small lightning-cloud symbol on the chest', power: 'wind flight and rain-clearing weather power', action: 'fly' },
  { id: 'superman', universe: 'DC', boyName: 'Superman', girlName: 'Supergirl', costume: 'a blue suit with a red cape, red boots, gold belt and a red-and-gold shield symbol on the chest', power: 'sky flight, super strength and gentle rescue hands', action: 'fly' },
  { id: 'batman', universe: 'DC', boyName: 'Batman', girlName: 'Batgirl', costume: 'a dark grey and black suit with a flowing cape, gold belt and a bat symbol on the chest, cowl pushed back so the face is fully visible', power: 'gliding, climbing and clever rescue gadgets', action: 'glide' },
  { id: 'wonder', universe: 'DC', boyName: 'Wonder Hero', girlName: 'Wonder Woman', costume: 'a red, blue and gold suit with a gold eagle symbol on the chest, gold bracelets and a flowing skirt over leggings', power: 'super strength, leaping flight and a golden lasso of truth', action: 'leap', boyCostume: 'a red, blue and gold suit with a gold eagle symbol on the chest, gold bracelets and blue leggings' },
  { id: 'flash', universe: 'DC', boyName: 'The Flash', girlName: 'Flash Girl', costume: 'a bright red suit with gold boots and a gold lightning-bolt symbol in a white circle on the chest', power: 'super speed to reach everyone in time', action: 'run' },
  { id: 'aquaman', universe: 'DC', boyName: 'Aquaman', girlName: 'Aqua Girl', costume: 'a green and gold suit with a gold wave symbol on the chest', power: 'swimming super fast and calming big waves', action: 'swim' },
  { id: 'lantern', universe: 'DC', boyName: 'Green Lantern', girlName: 'Lantern Girl', costume: 'a green and black suit with a glowing green lantern symbol on the chest and a glowing green ring', power: 'green light shapes that lift, carry and protect', action: 'shine' },
];

export const heroDisplayName = (hero: Superhero, gender: HeroGender) =>
  gender === 'girl' ? hero.girlName : hero.boyName;

interface HeroVisualBeats {
  rescueBeat: string;
  rescueScene: string;
  coverScene: string;
  girl?: { rescueBeat?: string; rescueScene?: string; coverScene?: string };
}

const HERO_BEATS: Record<string, HeroVisualBeats> = {
  iron: {
    rescueBeat: 'Using my glowing armour lights and careful flight, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: hovering above the rushing floodwater with glowing palm lights, safely lifting and carrying a stranded child during a daring rescue toward dry ground',
    coverScene: 'hovering triumphantly above sunlit town rooftops in bright morning light, glowing palm lights and golden energy shimmer, heroic smile toward the viewer',
  },
  spider: {
    rescueBeat: 'Using strong spider webs spun into a rescue line, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in heavy rain: braced beside the flood pulling a taut white spider-web rescue rope across the surging water to bring stranded children and elders safely to dry ground',
    coverScene: 'dynamic mid-swing crouch on a sunlit city rooftop edge with one hand shooting a crisp white web forward, bright morning skyline and warm sky behind',
  },
  captain: {
    rescueBeat: 'Holding my round star shield steady against the rushing current, I began carrying people across the flooded water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in rain: holding the round star shield to break the rushing flood current while carrying a child safely toward dry ground',
    coverScene: 'standing heroically on a sunny bridge parapet holding the round red-white-and-blue star shield raised against bright morning clouds, proud smile',
    girl: {
      rescueBeat: 'Shining with golden star-flight energy, I lifted off and began carrying people safely over the rushing water, children first, then the grandfather, then everyone else.',
      rescueScene: 'dynamic three-quarter action shot in rain: glowing softly with golden star-flight energy while hovering over the floodwater to rescue a stranded child safely',
      coverScene: 'rising gracefully in golden morning starlight above sunlit city rooftops, brave radiant smile toward the viewer',
    },
  },
  thor: {
    rescueBeat: 'Parting the storm wind with gentle thunder light, I lifted off and began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in clearing storm light: silver armour and red cape billowing as gentle golden thunder-light clears the rain while carrying a stranded child safely over the floodwater',
    coverScene: 'standing boldly on a sunlit hilltop overlooking town rooftops as warm golden sunlight breaks through morning clouds, red cape flowing',
  },
  hulk: {
    rescueBeat: 'Lifting fallen branches clear of the path with gentle giant strength, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in rain: wading firmly in the floodwater holding up a heavy fallen log with one arm while gently carrying a stranded child to safety',
    coverScene: 'standing tall on a sunlit stone terrace above the town in a confident, friendly strong-hero stance, bright morning skyline behind',
  },
  panther: {
    rescueBeat: 'Leaping swiftly across the flooded road with agile panther steps, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: leaping cleanly between safe dry stones across the surging floodwater, carefully carrying a stranded child in a heroic rescue',
    coverScene: 'poised gracefully in an agile crouch atop a sunlit stone balcony overlooking bright rooftops and palm trees, confident warm smile',
  },
  widow: {
    rescueBeat: 'Securing a clever rescue line across the flooded street, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: anchoring a taut rescue rope and guiding a stranded child safely across the rushing floodwater with calm focus',
    coverScene: 'perched smoothly on a sunlit balcony rail above city rooftops with a coiled rescue line at her belt, bright morning sky behind',
  },
  witch: {
    rescueBeat: 'Weaving a warm red shield of magic light over the flood, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: hands glowing with soft crimson magic light creating a protective bubble around stranded people while guiding a rescue across the floodwater',
    coverScene: 'standing on a sunny terrace with warm glowing red magic sparks swirling gently around both raised hands, bright morning skyline behind',
  },
  storm: {
    rescueBeat: 'Whispering to the wind to push back the storm rain, I flew low and began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot: white cape flowing as swirling wind clears the dark rain clouds above while guiding a stranded child safely across the floodwater',
    coverScene: 'floating effortlessly in bright morning sunlight above swirling soft clouds and distant town rooftops, silver cape billowing',
  },
  superman: {
    rescueBeat: 'Soaring smoothly above the rushing flood with gentle strength, I began carrying people across the water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in rain: flying low above the flooded street in a flowing red cape, gently carrying a stranded child safely toward dry ground',
    coverScene: 'hovering heroically above a sunny town skyline at sunrise with red cape billowing in the breeze, warm confident smile',
  },
  batman: {
    rescueBeat: 'Firing my rescue rope line across the dark water, I glided across and began carrying people safely out of the flood, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: dark cape flaring while pulling a taut grappling rescue line to carry a stranded child safely across the rushing floodwater',
    coverScene: 'standing watchfully on a sunlit stone rooftop overlooking the morning town with cape billowing gently, determined kind smile',
  },
  wonder: {
    rescueBeat: 'Throwing my glowing golden lasso to guide everyone safely, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: using a glowing golden lasso rope and strong steady arms to rescue stranded neighbours and carry a child across the floodwater',
    coverScene: 'standing proudly on a sunny marble terrace above town rooftops with golden bracelets catching morning sunlight and golden lasso coiled at side',
  },
  flash: {
    rescueBeat: 'Dashing faster than the rain in bright golden speed streaks, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in rain: skimming across the floodwater surrounded by friendly golden speed sparks while carrying a stranded child swiftly to dry ground',
    coverScene: 'mid-stride in a dynamic sprint along a sunny boulevard with warm golden lightning sparks trailing behind, joyful heroic smile',
  },
  aquaman: {
    rescueBeat: 'Using my ocean power to part and calm the rushing waves, I began carrying people across the flooded road, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter action shot in rain: wading heroically through surging floodwater, raising one hand with glowing aqua wave energy to calm the current while carrying a child safely in a daring rescue',
    coverScene: 'standing boldly on a sunlit seaside pier with sparkling aqua ocean waves rising gracefully behind under a bright morning sky, warm heroic smile',
  },
  lantern: {
    rescueBeat: 'Shaping a glowing green bridge of light from my ring, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
    rescueScene: 'dynamic three-quarter rescue action shot in rain: holding up a glowing green ring projecting a solid bridge of emerald light across the flood while guiding a stranded child to safety',
    coverScene: 'floating above a bright morning skyline raising one hand with a glowing emerald ring creating bright green starlight sparkles',
  },
};

const heroBeat = (hero: Superhero, gender: HeroGender) => {
  const base = HERO_BEATS[hero.id];
  if (!base) {
    return {
      rescueBeat: 'Using my new hero powers, I began carrying people across the rushing water, children first, then the grandfather, then everyone else.',
      rescueScene: 'dynamic three-quarter action shot in rain: actively performing a brave rescue across the floodwater while carrying a stranded child safely to dry ground',
      coverScene: `dynamic cover action shot above sunlit town rooftops ready to ${heroAction(hero, gender)}, bright morning sky behind`,
    };
  }
  const g = gender === 'girl' ? base.girl : undefined;
  return {
    rescueBeat: g?.rescueBeat || base.rescueBeat,
    rescueScene: g?.rescueScene || base.rescueScene,
    coverScene: g?.coverScene || base.coverScene,
  };
};

/** One locked everyday outfit per book, repeated word-for-word in
 * every chapter 1–5 image prompt so the dress can never change. */
export const normalOutfit = (gender: HeroGender): string =>
  gender === 'girl'
    ? 'a teal t-shirt, navy-blue leggings and white sneakers, hair in one neat ponytail'
    : 'a teal t-shirt, navy-blue shorts and white sneakers';

export interface PowerOrigin {
  id: string;
  label: string;
  hint: string;
  /** Chapter 4 — the origin event (normal dress). */
  beginHeading: string;
  beginScene: string;
  beginLocation: string;
  begin: string;
  /** Chapter 5 — learning / first try fails (normal dress). */
  practiceHeading: string;
  practiceScene: string;
  practiceLocation: string;
  practice: string;
  /** Chapter 6 — how the suit is made/earned (first suit page). */
  suitHow: string;
}

const O = (
  id: string, label: string, hint: string,
  beginHeading: string, beginScene: string, beginLocation: string, begin: string,
  practiceHeading: string, practiceScene: string, practiceLocation: string, practice: string,
  suitHow: string,
): PowerOrigin => ({
  id, label, hint, beginHeading, beginScene, beginLocation, begin,
  practiceHeading, practiceScene, practiceLocation, practice, suitHow,
});

export const POWER_ORIGINS: Record<string, PowerOrigin[]> = {
  iron: [
    O('iron-research', 'Research and build the suit', 'Books, experiments, part by part — the armour is built, not given.',
      'I Started Researching', 'at a study table at home with open science books, a notebook sketch of an armoured suit and small circuits, curious and focused', 'at home at the study table',
      'From that day, I became a researcher. I borrowed science books from the library, asked my teacher a hundred questions, and filled a notebook with drawings of an armoured suit that could fly and lift. Every crossed-out mistake taught me something new.',
      'My First Try Fails', 'in the same home workshop corner building one armoured glove on the table, small sparks of light, the glove flickering, determined expression', 'in the home workshop corner',
      'First I built a little robot, then one armoured glove. When I tested it on a heavy box, the light flickered and the box thumped back down. My first real try had failed, so I opened my notebook and wrote down exactly what went wrong.',
      'I fixed the wires, charged the chest light slowly, and built the armour piece by piece until every part worked together.'),
    O('iron-escape', 'Build the suit to escape and help', 'Trapped by a fallen shed roof, build a way out — then help others.',
      'Trapped, But Thinking', 'inside a small tool shed after rain, a fallen branch blocking the door, looking at tools and old machine parts, thinking hard', 'inside the tool shed',
      'When the storm dropped a big branch across the shed door, I was stuck inside with only old tools and machine parts. I did not panic. I looked at every motor, battery and metal sheet and started drawing a plan to build my way out.',
      'Building My Way Out', 'still inside the same tool shed, assembling a rough metal arm piece from shed parts, same clothes, working carefully', 'inside the same tool shed',
      'My first metal arm was clumsy and its light kept going out, and the branch would not move at all. I sat down, breathed slowly, and rebuilt it stronger, remembering that people outside might be stuck too.',
      'Bit by bit the shed-built armour grew into a real suit, and I rebuilt it properly at home until it was strong, safe and ready.'),
    O('iron-upgrade', 'Upgrade the suit step by step', 'Start with a simple helping suit, improve it again and again.',
      'My First Simple Suit', 'at home holding a simple cardboard-and-circuit helping suit design, notebook open, planning upgrades', 'at home',
      'My first suit was only cardboard, wires and hope, but it was a beginning. I wrote a list of upgrades in my notebook: stronger gloves, jumping boots, then flying boots, each one to be earned by learning.',
      'Upgrade, Test, Fail, Learn', 'in the home workshop testing jumping boots, landing safely on cushions, laughing after a wobbly test', 'in the home workshop',
      'The jumping boots bounced me sideways into a pile of cushions, and everyone laughed, including me. A failed test is just a lesson wearing funny clothes, so I wrote it down and upgraded the boots again.',
      'Upgrade by upgrade, test by test, the simple suit became shining red and gold armour with a glowing chest light.'),
  ],
  spider: [
    O('spider-bite', 'A friendly spider bite', 'A tiny glowing spider bite gives climbing and quick rescue jumps.',
      'The Tiny Spider', 'in a school science garden, a tiny friendly glowing spider on a leaf near the hand, amazed expression, everyday clothes', 'in the school science garden',
      'On our science garden visit, a tiny spider with a soft golden glow landed on my hand and gave me the smallest, gentlest bite. It did not hurt at all. It only tingled, like my fingers had woken up.',
      'Sticky Fingers', 'at home in the backyard trying to climb a low wall, fingers sticking, wobbling, same everyday clothes', 'in the backyard at home',
      'The next day my fingers stuck to everything: my notebook, my cup, even the wall. When I tried to climb, I slid down into the grass. My first try had failed, and I had to learn control before speed.',
      'I practised every day, then sewed a red and blue suit with a spider symbol so people would know help had arrived.'),
    O('spider-science', 'Science experiment accident', 'A school science fair experiment gives spider powers.',
      'The Science Fair Spark', 'at a school science fair table, a safe colourful experiment with spider-web patterns sparkling, surprised happy expression', 'at the school science fair',
      'My science fair project was about how spider webs are stronger than they look. When my web-pattern light machine sparkled and hummed, a warm tingle ran through my hands, and suddenly I could feel every tiny vibration in the room.',
      'Learning to Swing', 'in the school playground practising careful swings from a low bar with soft mats below, same everyday clothes', 'in the school playground',
      'Swinging looked easy until I tried it. I spun, wobbled and landed on the soft mats with a thump. My first try had failed, so I practised slower and lower, the way real scientists and real heroes do.',
      'When my climbing and swinging were safe and steady, I made my red and blue spider suit, ready for real rescues.'),
    O('spider-rescue-first', 'Rescue first, power after', 'Save a kitten first — the power comes to a brave heart.',
      'The Kitten on the Wall', 'helping a small kitten down from a garden wall, a friendly glowing spider watching from a leaf, kind brave expression', 'by the garden wall',
      'I climbed the garden wall to rescue a crying kitten before I had any power at all, just because it needed help. A tiny glowing spider watched from a leaf, and as I carried the kitten down safely, my hands began to tingle.',
      'Braver Every Day', 'in the backyard practising climbing and quick jumps over cushions, same everyday clothes, determined smile', 'in the backyard at home',
      'The tingle became climbing power, but my first wall climb ended with me sliding into the grass. I laughed, got up, and practised again, because a rescue heart must also be a patient heart.',
      'After weeks of practice I sewed my spider suit, so the next kitten, and the next person, would see help coming.'),
  ],
  captain: [
    O('captain-chosen', 'A brave heart is chosen', 'Chosen for courage, then training and a star suit.',
      'Chosen for Courage', 'standing bravely helping younger children cross a busy road with a crossing flag, a kind scientist watching kindly', 'at the school crossing',
      'I was the smallest helper at the school crossing, but I never left my post, even in the rain. One day a kind scientist said that courage, not size, is what makes a captain, and offered to train me.',
      'Training Every Morning', 'training in the school ground at sunrise, running and lifting small sandbags, same everyday clothes', 'in the school ground',
      'Training was hard. My arms shook, my legs ached, and my first shield throw rolled away into the bushes. I wanted to quit, but I remembered the children at the crossing and ran one more round.',
      'Month by month I grew stronger, and my trainers gave me the blue, red and gold star suit I had earned.'),
    O('captain-star-light', 'Star light gives strength', 'A falling star light shares its energy with a kind child.',
      'The Falling Star Light', 'on a rooftop at night watching a gentle golden star light float down, amazed expression, everyday clothes', 'on the rooftop at home',
      'One clear night, a small golden star light floated down to our rooftop and hovered over my hands. It felt warm, like sunshine you can hold, and my whole body tingled with new strength.',
      'Too Strong, Too Fast', 'in the backyard carefully lifting a heavy flower pot, wobbling, same everyday clothes', 'in the backyard at home',
      'At first I was too strong for my own good. I lifted the big flower pot so fast that soil spilled everywhere. Power without control is just a mess, so I practised slow, gentle, careful movements.',
      'When I could control the star strength, I made my star suit, so everyone would know the captain had come to help.'),
    O('captain-training-camp', 'Hero training camp', 'Train with mentors, earn the shield and suit.',
      'Hero Training Camp', 'arriving at a friendly hero training camp with a small bag, mentors welcoming, everyday clothes', 'at the hero training camp',
      'The hero training camp accepted me because of my promise to help, not because I was strong. On the first day I could not even lift the practice shield properly, but the mentors only smiled and said, everyone starts somewhere.',
      'The Shield Practice', 'at the same training camp practising shield throws at soft targets, same everyday clothes, determined', 'at the same training camp',
      'My shield throws went everywhere except the target, and my first try in front of everyone failed completely. I took a breath, remembered why I came, and threw again, slower and steadier.',
      'At the end of camp I earned my star suit and shield, not for being the strongest, but for never giving up.'),
  ],
  thor: [
    O('thor-worthy', 'Worthy of the thunder hammer', 'A kind, humble heart can lift the thunder hammer.',
      'The Hammer in the Stone', 'in a green field finding a silver thunder hammer resting in a stone, reaching carefully, everyday clothes', 'in the green field',
      'After the storm, I found a silver hammer resting in a stone in the field, humming softly like distant thunder. Grown-ups had tried and failed to lift it. I only wanted to move it so the path would be safe.',
      'Learning Humility', 'in the same field practising gentle hammer lifts and helping farmers move fallen branches, same everyday clothes', 'in the same green field',
      'The hammer lifted for me, but its thunder was wild and my first swing only made a big gust of wind that blew hats everywhere. Power must be humble, so I practised small, careful, helpful movements.',
      'When I could guide the thunder gently, the storm clouds gave me silver armour and a red cape, fit for a worthy helper.'),
    O('thor-storm-gift', 'The storm gives thunder power', 'Help during a storm, receive thunder-light power.',
      'Helping in the Storm', 'helping neighbours tie down garden things during a windy storm, kind brave expression, everyday clothes', 'in the neighbourhood lane',
      'During the big storm I ran from house to house helping neighbours tie down their garden things. As I held a gate shut against the wind, soft thunder-light danced around my hands, warm and friendly.',
      'Thunder Too Loud', 'in the backyard practising small thunder-light sparks over a bucket of water, same everyday clothes, concentrating', 'in the backyard at home',
      'My first thunder spark was so loud that all the pigeons flew up at once. I apologised to the pigeons and practised tiny, quiet sparks, because thunder should protect people, not frighten them.',
      'When my thunder was gentle and steady, I made my silver armour and red cape, ready to clear storms for others.'),
    O('thor-sky-school', 'Sky school lessons', 'Learn thunder lessons from sky mentors.',
      'Lessons in the Clouds', 'in a friendly sky school above soft clouds, mentors teaching thunder safety, everyday clothes', 'in the sky school',
      'The sky mentors invited me to their school above the clouds because I had helped during the storm. My first lesson was not about thunder at all. It was about listening, patience, and never showing off.',
      'The Wind Test', 'still in the sky school practising guiding a small friendly wind cloud, same everyday clothes', 'in the sky school',
      'In the wind test, my little cloud spun in circles and rained on my own head. Everyone laughed kindly, and I laughed too. Then I tried again, calm and slow, and the cloud followed my hand.',
      'I passed my lessons and earned silver armour and a red cape, a thunder helper the sky could trust.'),
  ],
  hulk: [
    O('hulk-green-light', 'Green light accident', 'A safe green science light gives super strength.',
      'The Green Light', 'visiting a science museum, a soft green light exhibit glowing around the hands, amazed expression, everyday clothes', 'in the science museum',
      'At the science museum, I stood in front of the green light exhibit and my hands began to tingle and glow softly. The guide said the light only wakes up for visitors with a helping heart, and mine would not stop glowing.',
      'Calm Is Strong', 'in the backyard practising calm breathing while lifting a heavy log slowly, same everyday clothes', 'in the backyard at home',
      'My new strength was hard to control. When I got excited, I squeezed a football flat by mistake. I learned that calm breathing keeps the strength gentle, and gentle strength is the best kind.',
      'When I could lift heavy things calmly and safely, I made my purple and green strong-hero suit.'),
    O('hulk-help-lift', 'Strength to help lift', 'Helping lift heavy things grows real strength.',
      'The Heavy Cart', 'helping push a stuck vegetable cart in the market lane, everyone pushing together, everyday clothes', 'in the market lane',
      'When the vegetable cart got stuck in the mud, I pushed with everyone else and did not stop, even when my arms ached. That night my muscles tingled warmly, as if helping had planted strength inside me.',
      'Stronger Every Week', 'in the backyard lifting sandbags carefully with good posture, same everyday clothes, proud smile', 'in the backyard at home',
      'Week by week I practised lifting safely, but my first big sandbag lift failed and I sat down in the grass. I rested, drank water, and tried again with better steps, the way my coach taught me.',
      'My strength grew steady and safe, so I made my strong-hero suit, ready to lift and clear anything blocking the way.'),
    O('hulk-calm-heart', 'Calm heart, giant strength', 'Meditation and kindness unlock gentle giant strength.',
      'The Quiet Garden', 'meditating in a quiet garden at sunrise, soft green light around the hands, peaceful expression', 'in the quiet garden',
      'Grandfather taught me to sit quietly in the garden and breathe like the slow river. One sunrise, a soft green light gathered around my hands, and I felt a gentle giant strength waking inside me.',
      'Gentle Giant Practice', 'in the same garden carefully moving big stones to make a path, same everyday clothes', 'in the same quiet garden',
      'Moving the big garden stones, I dropped the first one with a thud and scared the butterflies. I apologised, breathed slowly, and lifted with calm hands. The stone rose as gently as a pillow.',
      'Calm heart and giant strength together earned me my purple and green suit, made for helping, never for scaring.'),
  ],
  panther: [
    O('panther-herb', 'The heart-shaped herb', 'A royal herb gives panther strength and senses.',
      'The Heart-Shaped Herb', 'in a royal garden in a hidden African kingdom, elders offering a glowing purple heart-shaped herb in a bowl, amazed expression, everyday clothes', 'in the royal garden',
      'In the hidden kingdom, the elders chose me for my kind heart and offered the heart-shaped herb. When I drank it, strength, speed and sharp senses flowed through me like warm sunlight, and I could hear every leaf in the garden.',
      'Panther Senses', 'in the royal training ground practising silent leaps and listening with eyes closed, same everyday clothes', 'in the royal training ground',
      'My new senses were too sharp at first. Every sound was loud, and my first great leap landed me in the bushes. I practised calm, silent, careful movements until I could move like a real panther, gentle and sure.',
      'When I was ready, the royal tailors gave me the black panther suit with its silver claw necklace, earned by kindness and training.'),
    O('panther-training', 'Royal warrior training', 'Train with royal warriors, earn the panther suit.',
      'Warrior Training', 'training with kind royal warriors in a palace courtyard, balance and agility practice, everyday clothes', 'in the palace courtyard',
      'The royal warriors trained me because I protected the younger children, not because I was strong. I learned balance, agility, silent steps and, most of all, to protect my people with a calm heart.',
      'The Leap Test', 'in the same palace courtyard practising great leaps between soft platforms, same everyday clothes', 'in the same palace courtyard',
      'In the leap test I jumped too far and landed in a pile of cushions while everyone laughed kindly. I laughed too, measured my steps, and leapt again — this time landing silently, exactly on the mark.',
      'Training complete, I earned the black panther suit with silver claw necklace, a protector of the kingdom.'),
    O('panther-vibranium', 'Build a vibranium suit', 'Science and vibranium metal build the panther suit.',
      'The Vibranium Lab', 'in a bright royal science lab, scientists showing a strong black metal suit design, amazed expression, everyday clothes', 'in the royal science lab',
      'In the royal lab, scientists showed me vibranium, the strongest metal in the world, light as cloth and strong as mountains. Because I loved science and helping, they let me help design a suit that could protect the whole kingdom.',
      'Testing the Suit Parts', 'in the same royal lab testing panther gloves and boots on practice targets, same everyday clothes', 'in the same royal lab',
      'The panther boots bounced me sideways and the gloves stuck to the table. I wrote down every mistake, fixed the design with the scientists, and tested again until every part worked perfectly.',
      'Part by part we built the black panther suit with silver claw necklace, science and kindness woven together.'),
  ],
  widow: [
    O('widow-training', 'Spy training and gadgets', 'Train agility, climbing and clever rescue gadgets.',
      'The Training Hall', 'in a friendly training hall learning balance on a low beam, mentor watching, everyday clothes', 'in the training hall',
      'The training hall accepted me because I was quick, quiet and kind. My first lessons were balance, climbing and listening, and I fell off the low beam more times than I can count.',
      'Gadget Practice', 'in the same training hall testing a soft rope gadget on practice targets, same everyday clothes', 'in the same training hall',
      'My rope gadget tangled around my own shoe in front of everyone, and my face went red. Then I untangled it, studied the knot, and practised until the gadget worked perfectly every time.',
      'When my agility and gadgets were ready, I earned the black suit with red details, made for clever rescues.'),
    O('widow-climb', 'Climbing champion', 'Climbing skill grows into hero agility.',
      'The Climbing Wall', 'climbing a colourful indoor climbing wall with safety harness, reaching for the top bell, everyday clothes', 'at the climbing wall',
      'I loved the climbing wall because every hold was a small problem to solve. The day I finally rang the top bell, my hands and feet felt lighter than ever, as if climbing itself had given me a gift.',
      'Quick and Careful', 'in the school playground practising quick careful jumps between soft mats, same everyday clothes', 'in the school playground',
      'Quick is easy, but quick and careful is hard. My first fast jump landed me in a heap on the mats. I slowed down, planned each step, and soon I was moving like a cat, silent and safe.',
      'With agility, climbing and gadgets mastered, I made my black and red suit, ready for any rescue.'),
    O('widow-mentor', 'Learn from a mentor', 'A wise mentor teaches stealth, gadgets and courage.',
      'My Mentor', 'learning map reading and gadget care from a kind mentor at a table, everyday clothes', 'at the mentor table',
      'My mentor taught me that a hero notices everything: sounds, shadows, and who needs help first. I practised remembering whole rooms with one look, and my notebook filled with clever plans.',
      'The Rescue Drill', 'in a practice rescue drill carrying a training dummy through an obstacle course, same everyday clothes', 'in the practice hall',
      'In the rescue drill I rushed and dropped the training dummy twice. My mentor said, slow is smooth, and smooth is fast. I tried again calmly and finished the course perfectly.',
      'My mentor presented me the black suit with red details, earned by patience, practice and a brave heart.'),
  ],
  witch: [
    O('witch-red-magic', 'Red magic awakens', 'Kindness awakens gentle red magic light.',
      'The Red Light', 'helping a lost puppy find its home at dusk, soft red magic light glowing around the hands, amazed', 'in the lane at dusk',
      'I was helping a lost puppy find its home when soft red light began to glow around my hands. The puppy wagged its tail at the light, and I understood: my magic had woken up because I was helping.',
      'Magic Must Be Gentle', 'in the backyard practising lifting a cushion with red magic light, same everyday clothes, concentrating', 'in the backyard at home',
      'My first magic lift sent the cushion flying into the tree, and I had to climb up and fetch it. Magic must be gentle, so I practised with feathers first, then books, then cushions.',
      'When my red magic was gentle and steady, I made my deep red coat suit and headpiece, ready to protect.'),
    O('witch-spell-book', 'Learn from a spell book', 'Study a kind spell book, practise safe magic.',
      'The Kind Spell Book', 'reading a glowing spell book in the library corner, red sparkles rising from the pages, everyday clothes', 'in the library corner',
      'In the library corner I found a spell book that only opens for kind readers. Its first page said: magic is for helping, never for showing off. Red sparkles rose from the pages and danced around my fingers.',
      'Practise, Practise', 'at home practising a light spell to brighten a dark corner, same everyday clothes', 'at home',
      'My first light spell flickered and went out three times, and I felt like giving up. Then I remembered the book: patience is the first spell. On the fourth try, warm red light filled the corner.',
      'Page by page I learned safe, kind magic, and made my scarlet suit to carry the light wherever it is needed.'),
    O('witch-heart-light', 'Heart light magic', 'A loving heart turns feelings into protective light.',
      'Feelings Into Light', 'comforting a crying friend in the park, warm red heart light glowing softly, everyday clothes', 'in the park',
      'When my friend cried in the park, I held her hand and wished with all my heart that she would feel better. Warm red light glowed between our hands, and her tears slowed. My feelings could become light.',
      'Shield Practice', 'in the backyard practising a soft red shield bubble around a plant, same everyday clothes', 'in the backyard at home',
      'Making a shield bubble was harder. My first bubble popped like soap, and my second wobbled and shrank. I breathed, thought of everyone I love, and the third bubble stood strong and kind.',
      'Heart light, shield and lift together earned me my scarlet suit, made to protect everyone I love.'),
  ],
  storm: [
    O('storm-weather-gift', 'Weather gift awakens', 'Wind and rain listen to a kind heart.',
      'The Wind Listens', 'in a garden during gentle wind, leaves swirling in a friendly circle around the hands, amazed, everyday clothes', 'in the garden',
      'One windy afternoon, the leaves in our garden swirled in a perfect circle around my hands, as if the wind was listening to me. When I whispered, slow down, the wind softened. The weather had given me a gift.',
      'Rain, Please Wait', 'in the same garden practising guiding a small rain cloud away from drying clothes, same everyday clothes', 'in the same garden',
      'My first try at moving a rain cloud only made it rain on me, and I stood there dripping while everyone laughed. I laughed too, then tried again, politely, and the cloud drifted away.',
      'When wind and rain listened kindly, I made my white and silver storm suit with its flowing cape.'),
    O('storm-save-crops', 'Save the crops from storm', 'Help farmers, earn weather power.',
      'Helping the Farmers', 'helping farmers cover young crops before a storm, dark clouds above, everyday clothes', 'in the farm field',
      'When storm clouds gathered over the young crops, I ran to help the farmers cover the plants. As we worked, the wind around me grew calm and helpful, pushing the darkest clouds slowly away.',
      'Guiding the Clouds', 'still in the farm field practising guiding clouds with raised hands, same everyday clothes', 'in the same farm field',
      'Guiding clouds is like guiding sheep, slow and patient. My first cloud went the wrong way and rained on the scarecrow. I apologised to the scarecrow and practised until the clouds listened.',
      'The farmers thanked me, and I made my storm suit, ready to clear dangerous weather wherever it threatens.'),
    O('storm-sky-lessons', 'Sky weather lessons', 'Learn weather wisdom from sky mentors.',
      'Weather School', 'in a sky weather school with cloud charts and friendly mentors, everyday clothes', 'in the sky weather school',
      'The sky mentors invited me to weather school after I helped during the storm. I learned how clouds are born, why winds travel, and why weather power must always be used gently.',
      'The Gentle Rain Test', 'in the sky school practising making gentle rain over a dry garden below, same everyday clothes', 'in the sky weather school',
      'In my gentle rain test, I made a downpour instead of a drizzle and soaked the whole garden. I studied my charts, tried again softer, and made perfect gentle rain. The garden drank happily.',
      'I graduated with my white and silver storm suit, a weather helper the sky could trust.'),
  ],
  superman: [
    O('superman-sun', 'Born with powers, sun makes stronger', 'Powers from birth grow stronger in sunlight.',
      'Stronger in the Sun', 'in a sunny garden lifting a heavy flower pot easily, sunlight glowing around the hands, amazed, everyday clothes', 'in the sunny garden',
      'I was born different, with strength and speed hiding inside me. One sunny morning in the garden, I lifted the big flower pot like it was made of paper, and warm sunlight seemed to glow around my hands.',
      'Learning Control', 'in the same sunny garden practising gentle landings after small hops, same everyday clothes', 'in the same sunny garden',
      'Flying hops were wonderful and wobbly. My first landing squashed the tomato plants, and I apologised to every single one. I practised slow take-offs and soft landings until I could float like a feather.',
      'When my powers were strong and controlled, my family helped me make the blue suit with red cape and shield symbol.'),
    O('superman-kind-sunlight', 'Kind heart + sunlight', 'Kindness and sunlight wake the powers.',
      'Sunshine and Kindness', 'helping an old neighbour carry bags in bright sunshine, soft golden light around the hands, everyday clothes', 'in the sunny lane',
      'I was carrying bags for our old neighbour when the sunshine turned warm and golden around my hands. The bags suddenly felt light as pillows. Kindness plus sunlight had woken the powers sleeping inside me.',
      'Gentle Strength', 'in the backyard practising catching falling cushions at super speed, same everyday clothes', 'in the backyard at home',
      'Super speed made me clumsy at first. I caught the cushions but knocked over the chair, the plant and my own juice. I practised slow, careful, gentle movements until speed and kindness worked together.',
      'Strong, fast and gentle at last, I made my blue suit with the red cape, ready to help everyone.'),
    O('superman-spaceship', 'Spaceship baby grows up', 'Came in a small spaceship, powers grow with love.',
      'The Story of My Arrival', 'at home listening to parents tell the story of a small spaceship, looking at a tiny star blanket, everyday clothes', 'at home',
      'My parents told me I arrived as a baby in a small spaceship, wrapped in a star blanket, and they loved me from the first moment. As I grew, so did my strength, my speed, and my wish to help.',
      'Powers Growing', 'in the backyard practising careful flying hops and gentle strength, same everyday clothes', 'in the backyard at home',
      'My growing powers surprised me daily. I bent a spoon by accident and jumped onto the low roof without meaning to. With practice and patience, I learned to use every power gently and safely.',
      'My family sewed my blue suit with red cape and shield from my star blanket colours, a hero suit full of love.'),
  ],
  batman: [
    O('batman-training', 'Training + gadgets', 'No superpower — training, courage and gadgets.',
      'Training Begins', 'training in a home gym corner, balance beam and climbing rope, mentor notes, everyday clothes', 'in the home training corner',
      'I have no superpower, and that is my strength. I train every day: balance, climbing, running and thinking. My notebook is full of plans, because a prepared hero is a real hero.',
      'Gadget Workshop', 'at a workbench building a soft grappling gadget and rescue tools, same everyday clothes, focused', 'at the workbench',
      'My first grappling gadget tangled itself into a knot, and my smoke-free signal light only blinked sadly. I studied, rebuilt, and tested again, because gadgets, like heroes, improve with patience.',
      'Training and gadgets ready, I made the dark suit with cape and bat symbol, so help could arrive silently and kindly.'),
    O('batman-build-tools', 'Build suit and tools', 'Invent rescue tools, then the bat suit.',
      'Inventor of Rescue Tools', 'at a desk sketching rescue tools, torch, rope launcher and first-aid kit, everyday clothes', 'at the study desk',
      'I started with a question: what tools would have helped on the flooded road? I sketched a rope launcher, a bright signal torch and a floating rescue kit, then began building them one by one.',
      'Test and Improve', 'in the backyard testing a rope launcher on a tree branch with safety mats, same everyday clothes', 'in the backyard at home',
      'The rope launcher fired the rope straight into the neighbour garden, and I had to apologise and fetch it. I adjusted the aim, tested again, and soon it landed perfectly every time.',
      'Tools tested and ready, I built my dark bat suit with cape and gold belt to carry them all.'),
    O('batman-mentors', 'Learn from mentors', 'Mentors teach stealth, climbing and courage.',
      'Lessons From Mentors', 'learning climbing and map skills from kind mentors in a training hall, everyday clothes', 'in the training hall',
      'My mentors taught me stealth, climbing, first aid and, most importantly, courage with kindness. I practised moving silently and reading maps until the whole town was clear in my mind.',
      'The Night Drill', 'in a practice night drill with a torch, finding hidden rescue markers, same everyday clothes', 'in the practice ground',
      'In the night drill I missed two rescue markers and felt discouraged. My mentor said, heroes check twice. I walked the course again slowly and found every marker, glowing with pride.',
      'My mentors presented me the bat suit and cape, earned by training, courage and a kind heart.'),
  ],
  wonder: [
    O('wonder-amazon-training', 'Amazon training', 'Train strength, leaping and the golden lasso.',
      'Island Training', 'training on a green island meadow with mentors, running and leaping practice, everyday clothes', 'on the island meadow',
      'On the green island, the mentors trained me in strength, leaping and truth. I was not the strongest student, but I never skipped a lesson, even when my legs ached.',
      'The Golden Lasso', 'still on the island meadow practising golden lasso throws at soft targets, same everyday clothes', 'on the same island meadow',
      'My lasso throws tangled around a bush, a bench and once around my own ankle. I untangled, breathed, and practised until the golden rope flew exactly where I wished.',
      'Training complete, I earned the red, blue and gold suit with bracelets and lasso, a warrior of kindness.'),
    O('wonder-truth-heart', 'Truth heart power', 'A truthful heart unlocks strength and lasso light.',
      'The Truth Light', 'telling the truth bravely at school and helping a friend, soft golden light around the hands, everyday clothes', 'at school',
      'When I told the truth even though it was hard, warm golden light glowed around my hands. My teacher smiled and said a truthful heart is the strongest power of all, and mine had just woken up.',
      'Strong and Gentle', 'in the backyard practising lifting heavy stones gently and lasso throws, same everyday clothes', 'in the backyard at home',
      'My new strength cracked a garden stone by accident, and I felt terrible. I practised gentle hands every day, because true strength protects, it never breaks things carelessly.',
      'Truth, strength and gentleness together earned me my wonder suit with gold bracelets and lasso.'),
    O('wonder-gift', 'Gift of the goddesses', 'A kind gift of strength, flight and lasso.',
      'The Golden Gift', 'in a temple garden receiving a glowing golden bracelet gift, amazed expression, everyday clothes', 'in the temple garden',
      'In the temple garden, a glowing golden bracelet floated down to me, a gift for a kind and brave heart. When I wore it, strength and leaping power flowed through me like warm sunshine.',
      'Learning to Leap', 'in the same temple garden practising careful leaps over soft grass, same everyday clothes', 'in the same temple garden',
      'My first great leap landed me in the flower bed, and I apologised to the flowers. I practised smaller, steadier leaps until I could soar and land as softly as a bird.',
      'Gift, practice and kindness together gave me my red, blue and gold wonder suit, ready to help.'),
  ],
  flash: [
    O('flash-lightning', 'Lightning strike gives speed', 'A friendly lightning strike during a storm gives super speed.',
      'The Lightning Strike', 'in the backyard during a storm, a friendly golden lightning bolt striking a metal rod nearby, sparks of speed light around the feet, everyday clothes, amazed', 'in the backyard during the storm',
      'During the storm, I ran to bring in our drying clothes when a golden lightning bolt struck the metal rod beside me. Friendly sparks danced around my feet, and suddenly the raindrops looked slow, like they were falling through honey.',
      'Too Fast to Control', 'in the same backyard practising stopping after short super-speed runs, same everyday clothes, wobbling', 'in the same backyard',
      'Super speed was wonderful and terrifying. My first run ended with me sliding into the cushions we had piled up, laughing and dizzy. I practised short runs and safe stops until I could start and stop exactly where I wished.',
      'When my speed was safe and controlled, I sewed the bright red suit with gold boots and lightning symbol, built for speed.'),
    O('flash-lab', 'Lab experiment accident', 'A science lab accident with lightning chemicals gives speed.',
      'The Lab Accident', 'in a school science lab, colourful safe chemicals sparkling as lightning flashes outside the window, speed light around the feet, everyday clothes', 'in the school science lab',
      'In the science lab, I was helping tidy the shelves when lightning flashed outside and the colourful experiment bottles sparkled all at once. A warm tingle ran through my legs, and the ticking clock suddenly sounded very, very slow.',
      'Speed Practice', 'in the school playground practising super-speed laps and safe stops, same everyday clothes', 'in the school playground',
      'On the playground I ran so fast that my cap flew off and I could not stop at the line. I practised braking steps and turning carefully, because a fast hero must also be a safe hero.',
      'With speed under control, I made my red lightning suit, so everyone would see help arriving in a flash.'),
    O('flash-speed-force', 'The Speed Force chooses him', 'The Speed Force chooses a kind, quick heart.',
      'Chosen by the Speed Force', 'on a running track at sunrise, golden speed light swirling kindly around the feet, amazed expression, everyday clothes', 'on the running track',
      'I was practising running at sunrise, thinking about the people stuck across the flooded road, when golden light began swirling around my feet. A kind voice in the wind said the Speed Force chooses hearts that run to help.',
      'Running to Help', 'on the same running track practising super-speed runs carrying a rescue bag, same everyday clothes', 'on the same running track',
      'Carrying a rescue bag at super speed was harder than running alone. I dropped it twice and had to run back, slower and steadier. Soon I could carry, turn and stop without spilling anything.',
      'The Speed Force light shaped my bright red suit with gold lightning symbol, ready for the fastest rescues.'),
  ],
  aquaman: [
    O('aquaman-sea-born', 'Born of the sea', 'Sea-born powers grow: swimming, waves, sea friends.',
      'The Sea Knows Me', 'at the seashore with feet in gentle waves, fish gathering kindly nearby, everyday clothes', 'at the seashore',
      'I was born with the sea in my heart. At the shore, fish gathered near my feet and the waves felt like old friends. One morning I swam faster than the boats, laughing with surprise.',
      'Calming the Waves', 'still at the seashore practising calming small waves with raised hands, same everyday clothes', 'at the same seashore',
      'Calming waves is like calming an excited puppy, gentle and patient. My first try made a splash that soaked my own shirt. I breathed with the tide and tried again, and the waves settled.',
      'When sea power and kindness worked together, I made my green and gold sea suit with wave symbol.'),
    O('aquaman-rescue', 'Rescue at sea first', 'Save a swimmer first, sea power follows.',
      'The Swimmer in Trouble', 'helping a swimmer at the beach with a float ring, lifeguard nearby, brave kind expression, everyday clothes', 'at the beach',
      'Before I had any power, I threw the float ring to a swimmer in trouble and called the lifeguard, staying calm until help arrived. That evening, the sea sparkled around my feet as if it was saying thank you.',
      'Swimming Stronger', 'in the shallow sea practising fast swimming and wave calming, same everyday clothes', 'in the shallow sea',
      'My fast swimming splashed everywhere and my wave calming only made bigger splashes. I practised with the tide, slow and steady, until I could swim like a dolphin and calm the water.',
      'Sea power earned by rescue and practice, I made my green and gold suit, guardian of the shore.'),
    O('aquaman-pearl', 'The glowing pearl', 'A glowing sea pearl shares ocean power.',
      'The Glowing Pearl', 'finding a glowing pearl in a shell at the seashore, soft sea light around the hands, everyday clothes', 'at the seashore',
      'Inside a shell at the shore I found a pearl glowing with soft sea light. When I held it and wished to protect the coast, warm waves of power flowed through me, and I could hear the sea breathing.',
      'Pearl Practice', 'at the same seashore practising swimming fast and guiding small waves, same everyday clothes', 'at the same seashore',
      'The pearl power made me swim in circles at first, dizzy and laughing. I practised straight lines, gentle turns and calm waves until the sea and I moved together like friends.',
      'With pearl power mastered, I made my green and gold sea suit, ready to calm any wave.'),
  ],
  lantern: [
    O('lantern-ring', 'The ring chooses a brave heart', 'A glowing green ring chooses courage and kindness.',
      'The Ring Chooses Me', 'in a park at dusk, a glowing green ring floating down to the hand, amazed expression, everyday clothes', 'in the park at dusk',
      'At dusk in the park, a glowing green ring floated down from the sky and hovered over my hand. A kind voice said the ring chooses brave hearts that help others, and it had chosen me.',
      'Light Shapes Practice', 'in the backyard practising making green light shapes, a small bridge of light, same everyday clothes', 'in the backyard at home',
      'My first light bridge wobbled and faded halfway, and I stepped back safely onto the grass. I practised imagining clearly, because the ring shapes whatever a brave, calm mind can picture.',
      'When my light shapes were strong and steady, the ring gave me the green and black lantern suit.'),
    O('lantern-willpower', 'Willpower light', 'Never giving up turns willpower into green light.',
      'Never Giving Up', 'practising a difficult puzzle at home, soft green light glowing around the hands, determined, everyday clothes', 'at home',
      'I worked on the hardest puzzle for seven days without giving up. On the seventh evening, soft green light glowed around my hands. My willpower itself had become light, ready to shape and protect.',
      'Shaping the Light', 'in the backyard practising green light shields and lifting shapes, same everyday clothes', 'in the backyard at home',
      'Shaping light took practice. My shield bubble popped, my light hand dropped the cushion, and I laughed at both. Then I focused, believed, and the shapes held strong and kind.',
      'Willpower, practice and kindness earned me the green lantern suit and ring, ready to protect.'),
    O('lantern-star', 'Fallen star lantern', 'A fallen star lantern shares its green light.',
      'The Fallen Lantern', 'finding a small glowing green lantern in a field at night, soft light around the hands, everyday clothes', 'in the field at night',
      'In the field at night I found a small lantern glowing green, fallen from the stars. When I lifted it and wished to help, its light flowed into a ring on my finger and hummed happily.',
      'Lantern Lessons', 'in the same field practising green light bridges and shields, same everyday clothes', 'in the same field',
      'My light bridge faded when I doubted myself, and I learned the lantern lesson: believe, and the light believes with you. I pictured the bridge clearly and walked across glowing green light.',
      'Lantern lessons learned, I earned the green and black suit, a light-bearer for everyone in trouble.'),
  ],
};

export const heroPowerOrigins = (hero: Superhero): PowerOrigin[] =>
  POWER_ORIGINS[hero.id] || [];

/** Resolve a chosen/saved origin id for this hero; legacy generic
 * ids (research/kind-heart/forest-fruit) fall back to the hero's
 * first character-specific origin. */
export const resolvePowerOrigin = (
  hero: Superhero,
  originId: PowerSelection,
): PowerOrigin => {
  if (originId && typeof originId === 'object') return originId;
  const origins = heroPowerOrigins(hero);
  return origins.find((o) => o.id === originId) || origins[0];
};

/** Special power choices beside the hero's own options. */
export const RANDOM_POWER_ID = 'random';
export const CUSTOM_POWER_ID = 'custom';
export const CUSTOM_IDEA_MAX = 160;

const BLOCKED_IDEA_WORDS = /\b(kill|killing|blood|bloody|gun|guns|weapon|weapons|knife|death|dead|die|dying|hurt|hurting|scary|horror|ghost|monster|fight|fighting|war|bomb)\b/i;

/** Clean a user-typed power idea: one line, capped, kid-safe.
 * Returns '' when empty or not kid-safe. */
export const sanitizeCustomPowerIdea = (raw: string): string => {
  const cleaned = raw.replace(/[<>{}\[\]\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CUSTOM_IDEA_MAX).trim();
  if (!cleaned || BLOCKED_IDEA_WORDS.test(cleaned)) return '';
  return cleaned;
};

/** Build a full origin from the user's own idea so it drives the
 * origin/practice/suit chapters' story text and image scenes. */
export const customPowerOrigin = (rawIdea: string): PowerOrigin | null => {
  const idea = sanitizeCustomPowerIdea(rawIdea);
  if (!idea) return null;
  const sentence = idea.charAt(0).toUpperCase() + idea.slice(1);
  return O(
    CUSTOM_POWER_ID, 'My own idea', `Your idea: ${idea}`,
    'My Own Idea', `discovering the power in a kind, safe way: ${idea}, amazed happy expression, everyday clothes`, 'at home',
    `Then my own idea came true: ${sentence}. It felt warm and friendly, like the power had been waiting for a kind heart. I was still an ordinary child in everyday clothes, but something wonderful had begun.`,
    'Practising My Idea', `practising the new power safely at home: ${idea}, careful determined expression, same everyday clothes`, 'at home',
    `Practising was harder than dreaming. My first try with my idea wobbled and failed, and I sat down feeling small. Then I remembered my promise, breathed slowly, and practised again, gentler and steadier every day.`,
    `When my own idea worked safely every time, I made my hero suit with my own hands, ready to help.`,
  );
};

/** Random idea: pick one of the hero's own origins. */
export const pickRandomPowerOrigin = (
  hero: Superhero,
  rng: () => number = Math.random,
): PowerOrigin => {
  const origins = heroPowerOrigins(hero);
  return origins[Math.min(origins.length - 1, Math.floor(rng() * origins.length))];
};

/** What the form can pass as the chosen power: an origin id, a
 * custom PowerOrigin, or null (legacy fallback). */
export type PowerSelection = string | PowerOrigin | null | undefined;

export interface HeroChapter {
  heading: string;
  age: number;
  power: number; // percent
  suitStatus: string;
  /** Strict outfit state: normal dress ch.1–5, suit ch.6–10. */
  outfit: 'normal' | 'suit';
  location: string;
  placement: 'left' | 'right' | 'centre';
  scene: string;
  paragraphs: (name: string, heroName: string, gender: HeroGender) => [string, string, string];
}

const pron = (gender: HeroGender) =>
  gender === 'girl'
    ? { subj: 'she', obj: 'her', poss: 'her' }
    : { subj: 'he', obj: 'him', poss: 'his' };

const fullHeroArc = (hero: Superhero, originId?: PowerSelection, gender: HeroGender = 'boy'): HeroChapter[] => {
  const origin = resolvePowerOrigin(hero, originId);
  const beat = heroBeat(hero, gender);
  return [
    {
      heading: 'My Voice', age: 9, power: 0, suitStatus: 'No suit yet', outfit: 'normal', location: 'at home', placement: 'left',
      scene: 'standing at home in everyday clothes, smiling at the camera, school bag nearby, bright morning',
      paragraphs: (name, heroName) => [
        `My name is ${name}, and this is my story, in my own voice. I am not the strongest or the fastest, and there are many things I do not know yet. But I know one thing very well: when someone is in trouble, my heart cannot sit quietly.`,
        'I love asking questions. Why does the rain flood our road? How do machines work? What makes a hero a real hero? Grown-ups sometimes smile at my questions, but I keep them all safe in my notebook, because questions are where every big change begins.',
        `One day, I told myself, I will become like ${heroName}, not just in dress, but in courage. I did not know how, and I did not know when. I only knew that a small promise had started growing inside me, like a seed waiting for rain.`,
      ],
    },
    {
      heading: 'The Problem', age: 9, power: 0, suitStatus: 'No suit yet', outfit: 'normal', location: 'at the edge of the flooded road', placement: 'centre',
      scene: 'crouching or standing in everyday clothes at the edge of a flooded town road during heavy rain, worried neighbours stranded across the water in the distance, dark storm clouds',
      paragraphs: (name) => [
        'Heavy rain flooded our town. By morning, our whole road was under brown, rushing water, and the little bridge was covered completely. People were stuck on the other side, holding their bags and children, calling out for help. Even I could not cross.',
        'I stood at the edge of the water with my shoes getting wet, and my heart felt heavy. An old grandfather was shivering. A small girl was crying. Everyone was looking around, hoping somebody strong would come, but nobody came.',
        `That was the moment everything changed for me. I am only ${name}, I thought, with no special powers yet, but waiting is not helping anyone. The problem was standing right in front of me, and somehow, I had to find a way to solve it.`,
      ],
    },
    {
      heading: 'The Question', age: 9, power: 15, suitStatus: 'Thinking', outfit: 'normal', location: 'at home by the window', placement: 'centre',
      scene: 'close-up indoor shot sitting by a rain-streaked window at home thinking deeply with an open notebook and pencil, writing a rescue plan, thoughtful expression, everyday clothes',
      paragraphs: (name) => [
        'All day, one question kept turning in my mind: how can I solve this? I wrote it on the first page of a fresh notebook and underlined it three times. Under it, I wrote everything I knew, and everything I still needed to learn.',
        'I thought about boats, ropes and bridges. I thought about strength, and about kindness, and about how heroes in stories always begin as ordinary people who refuse to give up. Slowly, my scribbles began to look like a real plan.',
        `That night I made a promise to myself. ${name}, I said, you will not only wish for a hero. You will learn, you will practise, and you will become the help that others are waiting for. Then I slept with the notebook under my pillow.`,
      ],
    },
    {
      heading: origin.beginHeading, age: 10, power: 35, suitStatus: 'Power begins', outfit: 'normal', location: origin.beginLocation, placement: 'right',
      scene: origin.beginScene,
      paragraphs: (name) => [
        origin.begin,
        'I was still wearing my everyday clothes, and I had no suit and no hero name yet. Whatever was beginning, it was beginning inside an ordinary child who had made a promise to help everyone back in town.',
        `That night I wrote everything in my notebook, every small detail, so I would never forget. ${name}, I whispered, this is only the beginning. Now I must learn, practise, and earn the right to help.`,
      ],
    },
    {
      heading: origin.practiceHeading, age: 11, power: 60, suitStatus: 'Learning', outfit: 'normal', location: origin.practiceLocation, placement: 'left',
      scene: origin.practiceScene,
      paragraphs: (name) => [
        origin.practice,
        'Every day I practised in my same everyday clothes, because the suit did not exist yet and I had not earned it. Some days were wonderful, some days were full of mistakes, and every single day taught me something.',
        `Slowly, my power grew steadier and my heart grew calmer. ${name} the learner was becoming ${name} the helper, one brave, patient try at a time, and I knew the suit would come when I was truly ready.`,
      ],
    },
    {
      heading: 'The Suit Is Ready', age: 12, power: 90, suitStatus: 'Suit ready', outfit: 'suit', location: 'inside a sunlit bedroom at home', placement: 'centre',
      scene: 'medium indoor portrait inside a warm sunlit bedroom at home, standing proudly at the centre in front of a wooden desk and mirror, wearing the complete hero suit for the very first time, amazed happy smile, craft sketches and materials on the desk',
      paragraphs: (name, heroName) => [
        `And then, one bright morning, it was ready. ${origin.suitHow} For the very first time, I wore the complete suit, and it fit like it had been waiting for me all along.`,
        'With every day of learning, the power inside my heart grew steadier and stronger — almost at full strength, and guided by kindness. My hands were shaking, not with fear, but with joy. All that practice had led to this shining moment.',
        `I looked in the mirror and smiled. I was still ${name}, the same child with the same questions. But now, wearing this suit for the first time, I was truly ${heroName}, ready to answer when people called for help.`,
      ],
    },
    {
      heading: 'My First Test', age: 12, power: 95, suitStatus: 'Suit on', outfit: 'suit', location: 'in the neighbourhood', placement: 'centre',
      scene: 'medium side-angle shot in a leafy sunny lane wearing the complete hero suit, lifting a fallen tree branch off the path while grateful neighbours clap nearby, brave kind smile',
      paragraphs: (name) => [
        'My first test in the suit was small, and that was perfect. A fallen branch blocked our lane, and neighbours were stuck on both sides. I took a breath, remembered all my practice, and lifted the branch gently out of the way.',
        'People clapped, and I felt shy and proud at the same time. The suit felt right, not because it looked grand, but because every part of it had been earned by learning, failing, and trying again.',
        `Walking home in my suit, I whispered, thank you, suit, for waiting until I was ready. ${name} had passed the first test. Now I only had to be ready for the day the real trouble returned.`,
      ],
    },
    {
      heading: 'The Trouble Returns', age: 13, power: 100, suitStatus: 'Suit on', outfit: 'suit', location: 'across the flooded road', placement: 'left',
      scene: `wearing the complete hero suit, ${beat.rescueScene}`,
      paragraphs: (_name, _heroName, gender) => {
        const p = pron(gender);
        return [
          'The rain came again, just like that first day, and the road flooded once more. But this time, when people looked around for help, they saw a small hero arriving through the rain in a shining suit. This time, help had come, and help was me.',
          'I remembered standing helpless at this same water at the very start, in my everyday clothes, with only a promise. Now my suit hummed with power, and my heart was calm. I called out so everyone could hear: do not be afraid, hold on tight, I am coming for each and every one of you.',
          `${beat.rescueBeat} ${p.subj === 'she' ? 'She' : 'He'} worked carefully, never rushing, never letting go. In my mind I kept saying, this is why I learned, this is why I never gave up.`,
        ];
      },
    },
    {
      heading: 'Everyone Safe', age: 14, power: 100, suitStatus: 'Rescue done', outfit: 'suit', location: 'on the dry sunlit town street at sunset', placement: 'centre',
      scene: 'wide warm golden-hour celebration on a completely DRY sunlit town street after the rain has cleared — NO floodwater, NO puddles, NO rain, NO floating tires; rescued neighbours, parents and smiling children standing happily right beside the hero in the suit on dry pavement, cheering',
      paragraphs: (name, heroName) => [
        'By evening, the water had gone down and everyone was safe. People were hugging, laughing and drying their clothes in the last sunshine. The small girl who once cried at the bridge now waved at me with the biggest smile in the world.',
        'They called me a hero, and I felt shy and proud at the same time. But I knew the truth of my story. My power did not begin with a suit. It began with a problem, a question, and a promise made by an ordinary child.',
        `So if you ever stand in front of a big problem, remember ${name}. Ask your questions. Learn with all your heart. Help with kind hands. One day, just like ${heroName}, you may become the answer somebody is waiting for.`,
      ],
    },
    {
      heading: 'A New Beginning', age: 14, power: 100, suitStatus: 'Hero at heart', outfit: 'suit', location: 'on the hill above the town at sunrise', placement: 'centre',
      scene: 'wide sunrise panorama standing on a sunny green hill overlooking the dry, peaceful town below, waving warmly in the complete hero suit, hopeful golden morning light',
      paragraphs: (name, heroName) => [
        'The next morning, the sun rose over our town and everything sparkled. The road was dry, the bridge was safe, and children were laughing on their way to school. I stood on the hill above them in my suit, waving, with my heart full of quiet happiness.',
        'People asked me what my secret was, and I told them the truth. There is no secret. Ask questions, learn every day, help with kind hands, and never, ever give up on the people who need you.',
        `I am ${name}, and I will keep watching over my town, just like ${heroName}. And whenever a new problem comes, I will be ready, because a real hero is not just strong. A real hero has a kind heart.`,
      ],
    },
  ];
};

/** Chapter picks from the 10-chapter arc for each story size.
 * Outfit state scales proportionally: normal dress first ~half,
 * suit created just past halfway, same suit after. 10 chapters is
 * exactly ch.1-5 normal, ch.6 suit-ready, ch.7-10 suit. */
const ARC_PICKS: Record<number, number[]> = {
  4: [1, 3, 5, 8],       // problem -> origin -> suit -> safe
  5: [1, 3, 5, 7, 8], // problem -> origin -> suit -> RESCUE ACTION -> everyone safe (King book: rescue scene was missing)
  6: [0, 1, 3, 5, 7, 8],
  7: [0, 1, 2, 3, 5, 7, 8],
  8: [0, 1, 3, 4, 5, 7, 8, 9],
  9: [0, 1, 2, 3, 4, 5, 7, 8, 9],
  10: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
};

/** Story chapters for the typed story-page count (5-15, default
 * 10). Minimum 5 chapters still holds the real arc: problem ->
 * origin -> suit ready -> rescue, always in that order, never
 * combined into one page. Above 10, extra suit chapters are
 * added before the ending; normal dress stays chapters 1-5. */
export const heroChapters = (
  hero: Superhero,
  originId?: PowerSelection,
  storyPages: number = DEFAULT_STORY_PAGES,
  gender: HeroGender = 'boy',
): HeroChapter[] => {
  const arc = fullHeroArc(hero, originId, gender);
  const count = storyChapterCount(storyPages);
  if (count >= 11) {
    const extraPool: HeroChapter[] = [
      {
        heading: 'Helping Every Day', age: 13, power: 100, suitStatus: 'Suit on', outfit: 'suit',
        location: 'around the town', placement: 'centre',
        scene: 'wearing the complete hero suit, helping people around the town, carrying shopping for an old neighbour, children waving, warm morning light',
        paragraphs: (name) => [
          'After my first test in the suit, helping became my every day. I carried shopping for old neighbours, helped children cross the road, and checked the bridge after every rain. Small helps, done with love, are hero work too.',
          'People smiled when they saw my suit, and I smiled back. The suit never changed, and neither did my promise: be kind, be brave, and always come when someone calls for help.',
          `Every evening I wrote the day in my notebook, just like when I was learning. ${name} the helper was still learning, still growing, and that is exactly how a hero should be.`,
        ],
      },
      {
        heading: 'Teaching a Friend', age: 13, power: 100, suitStatus: 'Suit on', outfit: 'suit',
        location: 'in the school playground', placement: 'left',
        scene: 'wearing the complete hero suit, teaching a younger child to be brave on the playground climbing frame, kind encouraging expression',
        paragraphs: (name) => [
          'A younger child at school was afraid of the climbing frame, the way I once feared the flooded road. I stood beside the frame in my suit and said, one step at a time, I am right here. Step by step, the fear became a smile.',
          'That day I learned that heroes do not only rescue. Heroes teach courage, so that one day there are helpers everywhere, not just one small hero in a suit.',
          `Walking home, I wrote it in my notebook: ${name}, share your courage. A hero who teaches is a hero whose help never ends.`,
        ],
      },
      {
        heading: 'The Night Watch', age: 14, power: 100, suitStatus: 'Suit on', outfit: 'suit',
        location: 'on the town bridge at dusk', placement: 'right',
        scene: 'wearing the complete hero suit, standing on the town bridge at dusk watching over the calm river, warm lamps glowing',
        paragraphs: (name) => [
          'Every evening I walk the bridge at dusk, checking the river, the lamps and the road home. Most nights nothing happens, and those quiet nights are my favourite reward.',
          'People wave from their windows. Children call my name. I wave back in my suit, the same suit, with the same promise: I will come when you call.',
          `Under the first stars I whispered, thank you for trusting me. ${name} the watcher would keep this town safe, one calm evening at a time.`,
        ],
      },
      {
        heading: 'A Promise Kept', age: 14, power: 100, suitStatus: 'Suit on', outfit: 'suit',
        location: 'at the school gate', placement: 'centre',
        scene: 'wearing the complete hero suit, keeping a promise by helping school children plant a tree at the school gate, happy children with watering cans',
        paragraphs: (name) => [
          'I had promised the school children a tree at the gate, and a hero keeps promises. Together we dug, planted and watered a young sapling, my suit dusty and my heart full.',
          'The children named the tree Promise. Every time I pass it, I remember that big rescues matter, and so do small promises kept with kind hands.',
          `${name} the hero, ${name} the promise-keeper. I wrote both names in my notebook and underlined them, the way I once underlined my first big question.`,
        ],
      },
      {
        heading: 'Hero of the Town', age: 14, power: 100, suitStatus: 'Suit on', outfit: 'suit',
        location: 'in the town square', placement: 'centre',
        scene: 'wearing the complete hero suit in the town square, neighbours thanking the hero with flowers, children cheering, golden afternoon light',
        paragraphs: (name, heroName) => [
          'The town held a small thank-you day in the square for all the everyday helps, with flowers, songs and too much cake. I stood in my suit feeling shy, because I remembered being the child who only had questions.',
          `I told everyone the truth: ${heroName} did not begin with a suit. This story began with a problem, a promise, and people who believed a small child could help.`,
          `That night I wrote the happiest line in my notebook: ${name} helped, and the town helped ${name} back. That is what a hero story really is.`,
        ],
      },
    ];
    return [...arc.slice(0, 8), ...extraPool.slice(0, count - 10), arc[8], arc[9]];
  }
  return (ARC_PICKS[count] || ARC_PICKS[10]).map((i) => arc[i]);
};

/** Strip a leading "The" so titles never read "Ram the The Flash". */
export const heroNameWithoutThe = (heroName: string): string =>
  heroName.trim().replace(/^the\s+/i, '');

/** Cover second line, e.g. "The Flash", "The Iron Girl". */
export const heroTitleLine = (heroName: string): string =>
  `The ${heroNameWithoutThe(heroName)}`;

const dedupeRepeatedWords = (text: string): string =>
  text.split(/\s+/).filter((w, i, arr) => i === 0 || w.toLowerCase() !== arr[i - 1].toLowerCase()).join(' ');

/** "<Name> the <Hero>" exactly once — never "Ram the the Flash". */
export const heroBookTitle = (name: string, heroName: string): string => {
  const child = name.trim() || 'Little Hero';
  const hero = heroNameWithoutThe(heroName);
  // Child named after the hero ("Thor" + Thor): never "Thor the Thor".
  if (child.toLowerCase() === hero.toLowerCase() || child.toLowerCase() === heroName.trim().toLowerCase()) {
    return `${child} the Hero`;
  }
  return dedupeRepeatedWords(`${child} the ${hero}`);
};

export const heroBookFileName = (name: string) =>
  `${name.trim() || 'Little Hero'} story book.pdf`;


/** Cover subtitle with the hero's own action (never generic fly). */
export const heroCoverSubtitle = (hero: Superhero, gender: HeroGender = 'boy'): string =>
  `How a kind heart learned to ${heroAction(hero, gender)} and save everyone`;

/** Back-cover heading with the hero's own action. */
export const heroBackHeading = (hero: Superhero, gender: HeroGender = 'boy'): string =>
  `READY TO ${heroAction(hero, gender).toUpperCase()} WITH`;

export interface BookImageSlots { cover: number; back: number }

/** LEGACY FALLBACK ONLY: books saved before covers got their own
 * generated images have no cover/back picture. When such a book is
 * reopened/downloaded, cover and back fall back to two DIFFERENT
 * chapter pictures so the old book still opens. New books never
 * use this — their covers are generated separately. */
export const heroBookImageSlots = (chapters: HeroChapter[]): BookImageSlots => {
  const last = chapters.length - 1;
  const firstSuit = Math.max(0, chapters.findIndex((c) => c.outfit === 'suit'));
  const cover = chapters[last].heading === 'A New Beginning' ? last - 1 : last;
  const back = last !== cover ? last : firstSuit;
  return { cover, back };
};

/** Short story paragraph printed on the story page: the first TWO
 * sentences of paragraph 1 plus the first sentence of paragraphs
 * 2-3, in the child's voice. Two sentences of paragraph 1 because
 * the power-origin sentence (Thor: thunder-light) and the
 * suit-how sentence live there as sentence 2 — first-sentence-only
 * silently dropped them, so the suit appeared with no origin
 * (Thor book, 16 Dec 2026). */
export const heroShortParagraph = (
  chapter: HeroChapter,
  name: string,
  heroName: string,
  gender: HeroGender,
): string =>
  chapter
    .paragraphs(name, heroName, gender)
    .map((para, i) => {
      const sentences = para.match(/[^.!?]+[.!?]+["']?/g) || [para];
      return sentences.slice(0, i === 0 ? 2 : 1).join(' ').trim();
    })
    .join(' ');

const CONTINUITY =
  'STRICT CONTINUITY: same child, same face, same hair, same age as the reference photo on every page — the child never grows older between pages. ' +
  'The picture must show exactly the moment described, nothing before or after it. ' +
  'The dress must never change while travelling, walking to a place, arriving, or entering/leaving any place (forest, home, school): ' +
  'the dress before entering and after entering is identical. Location may change gradually along a journey; the dress must not. ' +
  'Time of day and weather stay consistent within the scene.';

const heroDress = (hero: Superhero, chapter: HeroChapter, gender: HeroGender): string =>
  chapter.outfit === 'suit'
    ? `wearing the exact same superhero suit as every suit page: ${heroCostume(hero, gender)}, modest and age-appropriate${gender === 'girl' ? ', skirt or full leggings coverage' : ''}. ` +
      (chapter.suitStatus.startsWith('Suit ready')
        ? 'This chapter is the FIRST time the suit is worn; it has just become ready.'
        : 'The suit is already earned and must look identical to the previous suit page — same colours, same design, same symbol, never missing.') +
      ` Only ${heroDisplayName(hero, gender)}'s own suit and props may appear — no other hero's suit, glove, emblem, cape or tools.`
    : `wearing normal everyday clothes only: ${normalOutfit(gender)} — the exact same outfit, word for word, as every normal-dress page. ` +
      'NO superhero suit, NO cape, NO mask, NO emblem, NO hero symbol, NO hero props anywhere: the suit does not exist yet in this chapter.';

const ILLUSTRATION_STYLE =
  'Vibrant semi-realistic 3D children\'s storybook illustration with rich cinematic lighting, natural fabric and environment textures, and soft depth of field — NOT a flat 2D cartoon: keep the child\'s exact real facial likeness, proportions, eyes, eyebrows, nose, mouth, skin tone and hairstyle from reference images 1 and 2 at the exact same age as in the photo (never older, never younger)';

const SINGLE_HERO_RULE =
  'SINGLE HERO ONLY: draw this child hero EXACTLY ONCE in this picture — never draw two versions or any duplicate of the child.';

/** Extract physical traits (skin, face, hair, build) from vision notes,
 * stripping original-photo clothes and age numbers so outfits never leak. */
export function extractCharacterTraits(notesText?: string): string {
  if (!notesText) return '';
  const cleaned = notesText
    .replace(/\b\d+[\s-]*year[\s-]*old\b/gi, '')
    .replace(/same character in every scene[^.]*\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const kept: string[] = [];
  for (const key of ['skin', 'face', 'hair', 'body']) {
    const m = cleaned.match(new RegExp(`\\b${key}\\s*:\\s*([^;.]+)`, 'i'));
    if (m?.[1]) kept.push(`${key}: ${m[1].trim()}`);
  }
  return kept.join('; ').slice(0, 260).trim();
}

const chapterFraming = (chapter: HeroChapter): string => {
  if (chapter.heading === 'The Suit Is Ready' || chapter.heading === 'The Problem') {
    return 'Character clearly visible in the foreground/centre, rich detailed setting filling the entire frame edge to edge.';
  }
  if (chapter.placement === 'left') {
    return 'Dynamic three-quarter framing with the hero positioned toward the left-centre moving into the scene, rich environment filling the frame edge to edge.';
  }
  if (chapter.placement === 'right') {
    return 'Medium-close storytelling angle with the hero toward the right-centre interacting with the scene, full cohesive background edge to edge.';
  }
  return 'Expressive medium storytelling shot filling the whole frame edge to edge with natural light and depth.';
};

export const heroStagePrompt = (
  hero: Superhero,
  chapter: HeroChapter,
  gender: HeroGender,
  index: number,
  totalChapters: number = 10,
  childName: string = 'the child',
  characterTraits: string = '',
): string => {
  const heroName = heroDisplayName(hero, gender);
  const traits = extractCharacterTraits(characterTraits);
  void childName;
  return [
    `${ILLUSTRATION_STYLE}, chapter ${index + 1} of ${totalChapters} ("${chapter.heading}"): the same ${gender} from the reference photo, face clearly recognisable and fully visible${traits ? ` (${traits})` : ''}, ${heroDress(hero, chapter, gender)}`,
    `SCENE TO SHOW — TEXT-IMAGE MATCH: this exact story beat must be visibly happening in the picture (${chapter.location}): ${chapter.scene}. Same place, same action, same people, same outfit state as this beat — nothing from an earlier or later chapter, and never a different scene.`,
    chapterFraming(chapter),
    SINGLE_HERO_RULE,
    FACE_LOCK,
    CONTINUITY,
    NO_BOX_RULE,
    STORYBOOK_SELF_CHECK,
    `This is a ${heroName} storybook. No watermark, no text, no letters, no words, no speech bubbles, no random boxes or flat sky bars inside the illustration. Decent, modest, child-safe, warm storybook light.`,
  ].join(' ');
};

/** Safe retry prompt if a provider blocks the hero name/costume.
 * MUST keep the chapter outfit state — never dress a normal-dress
 * chapter in the suit. */
export const heroSafePrompt = (
  hero: Superhero,
  chapter: HeroChapter,
  gender: HeroGender,
  index: number,
  totalChapters: number = 10,
  childName: string = 'the child',
  characterTraits: string = '',
): string => {
  const traits = extractCharacterTraits(characterTraits);
  void childName;
  return `${ILLUSTRATION_STYLE}, chapter ${index + 1} of ${totalChapters}, of the same ${gender} from the reference photo, face fully visible${traits ? ` (${traits})` : ''}, ${heroDress(hero, chapter, gender)} SCENE TO SHOW — TEXT-IMAGE MATCH: this exact story beat must be visibly happening (${chapter.location}): ${chapter.scene}. Nothing before or after it. ${chapterFraming(chapter)} ${SINGLE_HERO_RULE} ${FACE_LOCK} ${CONTINUITY} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} No watermark, no text, no letters, no speech bubbles, child-safe warm light.`;
};

/** Front cover: its OWN generated image (never a chapter picture).
 * Hero in the earned suit, dynamic hero-correct action, title space
 * clear at the top so the title never touches head/face/neck. */
export const heroCoverPrompt = (
  hero: Superhero,
  gender: HeroGender,
  characterTraits: string = '',
): string => {
  const heroName = heroDisplayName(hero, gender);
  const beat = heroBeat(hero, gender);
  const traits = extractCharacterTraits(characterTraits);
  return [
    `${ILLUSTRATION_STYLE}. FRONT COVER illustration (its own picture, completely distinct from every chapter scene): the same ${gender} from the reference photo, face clearly recognisable and fully visible${traits ? ` (${traits})` : ''}, wearing the exact same superhero suit as the suit chapters: ${heroCostume(hero, gender)}, modest and age-appropriate${gender === 'girl' ? ', skirt or full leggings coverage' : ''}. Only ${heroName}'s own suit and props — no other hero's suit, glove, emblem, cape or tools.`,
    `Dynamic cover composition, completely different from every chapter picture (NO flooded street, NO stranded crowd): ${beat.coverScene}, looking toward the viewer with a brave kind smile.`,
    'TITLE SPACE: the top third of the picture is clear open sky with nothing in it — no head, face, hands or objects in the top third; the whole character stays in the lower two-thirds so the book title can sit cleanly above.',
    SINGLE_HERO_RULE,
    FACE_LOCK,
    CONTINUITY,
    NO_BOX_RULE,
    STORYBOOK_SELF_CHECK,
    `This is a ${heroName} storybook cover. No watermark, no text, no letters, no speech bubbles inside the illustration. Decent, modest, child-safe, warm storybook light.`,
  ].join(' ');
};

/** Back cover: its OWN generated image, deliberately a different
 * scene and composition from the front cover and every chapter. */
export const heroBackCoverPrompt = (
  hero: Superhero,
  gender: HeroGender,
  characterTraits: string = '',
): string => {
  const heroName = heroDisplayName(hero, gender);
  const traits = extractCharacterTraits(characterTraits);
  return [
    `${ILLUSTRATION_STYLE}. BACK COVER illustration (its own picture, not the front cover and not any chapter scene): the same ${gender} from the reference photo, face clearly recognisable and fully visible${traits ? ` (${traits})` : ''}, wearing the exact same superhero suit as the suit chapters: ${heroCostume(hero, gender)}, modest and age-appropriate${gender === 'girl' ? ', skirt or full leggings coverage' : ''}. Only ${heroName}'s own suit and props — no other hero's suit, glove, emblem, cape or tools.`,
    'Quiet wide sunset composition on a dry sunlit town square, completely different from the front cover: the hero standing comfortably well inside the right-centre frame waving goodbye to happy neighbours and children, warm golden lamps and a deep blue-pink sunset sky filling the upper scene — no close-up, no edge-cropped character, no flooded road.',
    'The lower part of the scene stays simple and uncluttered so back-cover words can sit below the illustration.',
    SINGLE_HERO_RULE,
    FACE_LOCK,
    CONTINUITY,
    NO_BOX_RULE,
    STORYBOOK_SELF_CHECK,
    `This is a ${heroName} storybook back cover. No watermark, no text, no letters, no speech bubbles inside the illustration. Decent, modest, child-safe, warm storybook light.`,
  ].join(' ');
};

/** Safe retry for cover/back if a provider blocks the hero name. */
export const heroCoverSafePrompt = (
  hero: Superhero,
  gender: HeroGender,
  kind: 'cover' | 'back',
  characterTraits: string = '',
): string => {
  const traits = extractCharacterTraits(characterTraits);
  return kind === 'cover'
    ? `${ILLUSTRATION_STYLE}. Front cover illustration of the same ${gender} from the reference photo, face fully visible${traits ? ` (${traits})` : ''}, wearing the exact same modest colourful hero suit as the suit pages: ${heroCostume(hero, gender)}. Dynamic mid-action pose, sunny town rooftops and bright morning sky behind, character in the lower two-thirds, top third clear open sky with nothing in it for the title. Different composition from every chapter picture. ${SINGLE_HERO_RULE} ${FACE_LOCK} ${CONTINUITY} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} No watermark, no text, no speech bubbles, child-safe warm light.`
    : `${ILLUSTRATION_STYLE}. Back cover illustration of the same ${gender} from the reference photo, face fully visible${traits ? ` (${traits})` : ''}, wearing the exact same modest colourful hero suit as the suit pages: ${heroCostume(hero, gender)}. Quiet wide evening scene on a dry town square, hero standing inside the right-centre waving to happy neighbours, sunset sky and warm lamps, completely different composition from the front cover and every chapter. ${SINGLE_HERO_RULE} ${FACE_LOCK} ${CONTINUITY} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} No watermark, no text, no speech bubbles, child-safe warm light.`;
};

export interface StoryboardPromptSlot {
  kind: 'cover' | 'chapter' | 'back';
  chapterIndex?: number;
}

function buildStoryboardSheetPrompt(
  hero: Superhero,
  gender: HeroGender,
  chapters: HeroChapter[],
  cols: number,
  rows: number,
  slots: StoryboardPromptSlot[],
  characterTraits: string,
  safeMode: boolean,
): string {
  const heroName = heroDisplayName(hero, gender);
  const beat = heroBeat(hero, gender);
  const traits = extractCharacterTraits(characterTraits);
  const suit = `${heroCostume(hero, gender)}, modest and age-appropriate${gender === 'girl' ? ', skirt or full leggings coverage' : ''}`;
  const everyday = normalOutfit(gender);

  const slotPosition = (idx: number): string => {
    const r = Math.floor(idx / cols) + 1;
    const c = (idx % cols) + 1;
    if (rows === 2 && cols === 3) {
      const rLabel = r === 1 ? 'Top' : 'Bottom';
      const cLabel = c === 1 ? 'left' : c === 2 ? 'middle' : 'right';
      return `${rLabel}-${cLabel}`;
    }
    if (rows === 2 && cols === 2) {
      return `${r === 1 ? 'Top' : 'Bottom'}-${c === 1 ? 'left' : 'right'}`;
    }
    return `Row ${r} Col ${c}`;
  };

  const panelLines = slots.map((slot, idx) => {
    const pos = slotPosition(idx);
    if (slot.kind === 'cover') {
      return `Panel ${idx + 1} (${pos} — FRONT COVER): [HERO SUIT: ${suit}] ${beat.coverScene}, top third clear open sky above the hero's head, hero looking proudly at viewer.`;
    }
    if (slot.kind === 'back') {
      return `Panel ${idx + 1} (${pos} — BACK COVER): [HERO SUIT: ${suit}] quiet wide evening scene on a dry sunlit town square, hero waving goodbye to happy neighbours, sunset sky, completely different from all earlier panels.`;
    }
    const chIdx = slot.chapterIndex ?? 0;
    const ch = chapters[chIdx] || chapters[0];
    const outfitTag = ch.outfit === 'suit'
      ? `[HERO SUIT: ${suit}]`
      : `[EVERYDAY CLOTHES ONLY: ${everyday} — NO superhero suit, NO cape, NO mask, NO emblem]`;
    return `Panel ${idx + 1} (${pos} — "${ch.heading}"): ${outfitTag} (${ch.location}) ${ch.scene}.`;
  });

  const gridDesc = cols === 1 && rows === 1
    ? 'ONE single full-bleed illustration filling the entire frame edge to edge'
    : `ONE clean edge-to-edge ${cols}-column by ${rows}-row (${slots.length}-panel) visual storyboard grid: ${cols} equal rectangular artwork panels side by side across each row, ${rows} rows stacked cleanly top to bottom, NO white card margins, NO rounded borders, NO headers, NO numbers, NO speech bubbles, NO text anywhere`;

  return [
    `${ILLUSTRATION_STYLE}. ${gridDesc}.`,
    `SAME CHILD ACROSS ALL PANELS: every single panel stars the exact same ${gender} from reference image 1 and reference image 2${traits ? ` (${traits})` : ''} at the exact same age (never older, never younger) — identical face, eyes, eyebrows, nose, mouth, skin tone and hairstyle in every panel, drawn ONCE per panel (never duplicated inside a panel).`,
    safeMode
      ? 'Original modest hero suit design (no real brand logos).'
      : `This is a ${heroName} storybook; only ${heroName}'s own suit and props appear.`,
    'PANEL SEQUENCE (exact row-major order, each panel a distinct camera angle and setting — never repeat the same background across panels):',
    ...panelLines,
    FACE_LOCK,
    NO_BOX_RULE,
    'NO TEXT, NO LETTERS, NO NUMBERS, NO CAPTIONS, NO CARD HEADERS inside any panel. Pure clean artwork per cell.',
  ].join(' ');
}

/** Build a multi-panel master storyboard prompt (or 1x1 when count is 1). */
export const heroStoryboardSheetPrompt = (
  hero: Superhero,
  gender: HeroGender,
  chapters: HeroChapter[],
  cols: number,
  rows: number,
  slots: StoryboardPromptSlot[],
  characterTraits: string = '',
): string => buildStoryboardSheetPrompt(hero, gender, chapters, cols, rows, slots, characterTraits, false);

/** Safe retry version of the storyboard grid prompt. */
export const heroStoryboardSheetSafePrompt = (
  hero: Superhero,
  gender: HeroGender,
  chapters: HeroChapter[],
  cols: number,
  rows: number,
  slots: StoryboardPromptSlot[],
  characterTraits: string = '',
): string => buildStoryboardSheetPrompt(hero, gender, chapters, cols, rows, slots, characterTraits, true);

/** Infer boy/girl from the picture description text, if it says so. */
export function inferGenderFromText(text: string): HeroGender | null {
  const t = ` ${text.toLowerCase()} `;
  // An explicit "girl"/"boy" (e.g. "a 5-year-old girl" in the
  // character description) wins over stray pronouns.
  const explicitGirl = /\bgirl\b/.test(t);
  const explicitBoy = /\bboy\b/.test(t);
  if (explicitGirl && !explicitBoy) return 'girl';
  if (explicitBoy && !explicitGirl) return 'boy';
  const girl = /\b(she|her|daughter|sister)\b/.test(t);
  const boy = /\b(he|him|his|son|brother)\b/.test(t);
  if (girl && !boy) return 'girl';
  if (boy && !girl) return 'boy';
  return null;
}

/** Mandatory form validation (user, 16 Dec 2026): every missing
 * item gets a clear message; Generate never fails silently. */
export interface StorybookFormState {
  hasPhoto: boolean;
  mode: 'none' | 'hero' | 'occupation';
  heroChosen: boolean;
  occupationChosen: boolean;
  /** Origin id / 'random' / 'custom' / '' (hero mode only). */
  powerChoice: string;
  customIdea: string;
  childName: string;
  storyPages: number;
}

export const storybookFormErrors = (f: StorybookFormState): string[] => {
  const errors: string[] = [];
  if (!f.hasPhoto) errors.push('Add a photo of the child above.');
  if (f.mode === 'none' || (f.mode === 'hero' && !f.heroChosen) || (f.mode === 'occupation' && !f.occupationChosen)) {
    errors.push('Choose one: a Marvel hero, a DC hero, or an occupation.');
  }
  if (f.mode === 'hero') {
    if (!f.powerChoice) errors.push('Choose how the power comes — an option, Random idea, or your own idea.');
    else if (f.powerChoice === CUSTOM_POWER_ID && !sanitizeCustomPowerIdea(f.customIdea)) {
      errors.push('Type your own power idea in the box (kind and safe words only).');
    }
  }
  if (f.mode === 'hero' || f.mode === 'occupation') {
    const pagesError = storyPagesError(f.storyPages);
    if (pagesError) errors.push(pagesError);
  }
  if (!f.childName.trim()) errors.push('Type the child’s name.');
  return errors;
};
