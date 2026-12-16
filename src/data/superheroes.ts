// Superhero Adventure Story Book (user, 15 Dec 2026): tested first,
// then authorised live — the testing output must come on live for
// ANY uploaded photo. Marvel + DC dropdowns adapt boy/girl
// (Iron Man -> Iron Girl, Superman -> Supergirl, Batman -> Batgirl,
// Spider-Man -> Spider Girl). Costume colours/style only, plain
// chest, NO logo/emblem/letter anywhere. Story in the child's own
// voice: problem first, think, power path, first try fails,
// breakthrough, suit shown ready, trouble returns, rescue.

export type HeroGender = 'boy' | 'girl';
export type PowerPath = 'research' | 'kind-heart' | 'forest-fruit';

export interface Superhero {
  id: string;
  universe: 'Marvel' | 'DC';
  boyName: string;
  girlName: string;
  /** Safe costume description: colours/style, never exact logos. */
  costume: string;
  power: string;
}

export const SUPERHEROES: Superhero[] = [
  { id: 'iron', universe: 'Marvel', boyName: 'Iron Man', girlName: 'Iron Girl', costume: 'a red and gold armoured suit with a plain clean chest, glowing palm lights and gold boots', power: 'armour flight and helping hands of light' },
  { id: 'spider', universe: 'Marvel', boyName: 'Spider-Man', girlName: 'Spider Girl', costume: 'a red and blue suit with a plain clean chest and white eye lenses on the hood pushed back so the face is fully visible', power: 'climbing, swinging and super-quick rescue jumps' },
  { id: 'captain', universe: 'Marvel', boyName: 'Captain Hero', girlName: 'Captain Marvel', costume: 'a blue, red and gold suit with a plain clean chest and a red sash belt', power: 'glowing energy flight and super strength' },
  { id: 'thor', universe: 'Marvel', boyName: 'Thor', girlName: 'Thor Girl', costume: 'silver armour with a red cape and a plain clean chest plate', power: 'thunder-light flight and storm-clearing wind' },
  { id: 'hulk', universe: 'Marvel', boyName: 'Hulk', girlName: 'Hulk Girl', costume: 'a purple and green strong-hero suit with a plain clean chest', power: 'super strength to lift and clear heavy things' },
  { id: 'widow', universe: 'Marvel', boyName: 'Black Panther Hero', girlName: 'Black Widow', costume: 'a black suit with red belt details and a plain clean chest', power: 'super agility, climbing and clever gadgets' },
  { id: 'witch', universe: 'Marvel', boyName: 'Scarlet Hero', girlName: 'Scarlet Witch', costume: 'a deep red coat suit with a plain clean chest and red glowing hands', power: 'red magic light that lifts and protects' },
  { id: 'storm', universe: 'Marvel', boyName: 'Storm Hero', girlName: 'Storm', costume: 'a white and silver suit with a flowing cape and a plain clean chest', power: 'wind flight and rain-clearing weather power' },
  { id: 'superman', universe: 'DC', boyName: 'Superman', girlName: 'Supergirl', costume: 'a blue suit with a red cape, red boots, gold belt and a plain clean chest', power: 'sky flight, super strength and gentle rescue hands' },
  { id: 'batman', universe: 'DC', boyName: 'Batman', girlName: 'Batgirl', costume: 'a dark grey and black suit with a flowing cape, gold belt and a plain clean chest, cowl pushed back so the face is fully visible', power: 'gliding, climbing and clever rescue gadgets' },
  { id: 'wonder', universe: 'DC', boyName: 'Wonder Hero', girlName: 'Wonder Woman', costume: 'a red, blue and gold suit with a plain clean chest, gold bracelets and a flowing skirt over leggings', power: 'super strength, leaping flight and a golden lasso of truth' },
  { id: 'flash', universe: 'DC', boyName: 'The Flash', girlName: 'Flash Girl', costume: 'a bright red suit with gold boots and a plain clean chest', power: 'super speed to reach everyone in time' },
  { id: 'aquaman', universe: 'DC', boyName: 'Aquaman', girlName: 'Aqua Girl', costume: 'a green and gold suit with a plain clean chest', power: 'swimming super fast and calming big waves' },
  { id: 'lantern', universe: 'DC', boyName: 'Green Lantern', girlName: 'Lantern Girl', costume: 'a green and black suit with a plain clean chest and a glowing green ring', power: 'green light shapes that lift, carry and protect' },
];

export const POWER_PATHS: { id: PowerPath; label: string; hint: string }[] = [
  { id: 'research', label: 'Research and create the suit', hint: 'Problem, thinking, books, experiments, suit ready.' },
  { id: 'kind-heart', label: 'Kind heart, sleep and wake with power', hint: 'A good heart is rewarded with a superpower.' },
  { id: 'forest-fruit', label: 'Forest glowing fruit', hint: 'Into the forest, eat the glowing fruit, power awakens.' },
];

export const heroDisplayName = (hero: Superhero, gender: HeroGender) =>
  gender === 'girl' ? hero.girlName : hero.boyName;

export interface HeroChapter {
  heading: string;
  age: number;
  power: number; // percent
  suitStatus: string;
  /** Photo placement that fits the picture on the page. */
  placement: 'left' | 'right' | 'centre';
  scene: string;
  paragraphs: (name: string, heroName: string, gender: HeroGender) => [string, string, string];
}

const pron = (gender: HeroGender) =>
  gender === 'girl'
    ? { subj: 'she', obj: 'her', poss: 'her' }
    : { subj: 'he', obj: 'him', poss: 'his' };

const pathChapters = (path: PowerPath): HeroChapter[] => {
  if (path === 'kind-heart') {
    return [
      {
        heading: 'A Kind Heart Sleeps', age: 9, power: 25, suitStatus: 'Power stirring', placement: 'centre',
        scene: 'sleeping peacefully at home at night, soft golden light beginning to glow gently around the hands, kind dream light',
        paragraphs: (name) => [
          `That night I could not stop thinking about the people who were stuck. I am only ${name}, I told myself, but my heart would not let me forget them. Before sleeping, I shared my food, helped our neighbour carry her bags, and whispered a small prayer for everyone to be safe.`,
          'I did not know that a kind heart can be heard. As I slept, a warm golden light came quietly into my room, soft as morning sunshine. It did not frighten me at all. In my dream, a gentle voice said that helping hands are the first superpower, and mine had already begun to glow.',
          'When I opened my eyes, the light was still there, dancing around my fingers. My heart was beating fast, half with wonder and half with happiness. I looked at my glowing hands and smiled, because now I had a chance to go back and help for real.',
        ],
      },
      {
        heading: 'My First Try Fails', age: 10, power: 45, suitStatus: 'Power learning', placement: 'left',
        scene: 'trying to use new glowing power to lift a fallen tree branch, light flickering, looking determined but struggling, safe and gentle',
        paragraphs: (name) => [
          'In the morning I ran to practise behind our house. I pointed my glowing hands at a fallen branch and pushed with all my strength. The light flickered, the branch wobbled, and then everything went dim again. My first try had failed, and my eyes filled with tears.',
          `I sat down and took a slow breath, the way Amma taught me. ${name}, I said to myself, a power is like a bicycle. Nobody rides perfectly the first time. I remembered the people waiting for help, and that memory made my heart glow a little stronger.`,
          'So I tried again, slower and kinder, not pushing but guiding the light. This time the branch rose gently into the air and settled safely to the side. I laughed out loud. My power was learning, and so was I, one small brave try at a time.',
        ],
      },
    ];
  }
  if (path === 'forest-fruit') {
    return [
      {
        heading: 'Into the Forest', age: 9, power: 25, suitStatus: 'Searching', placement: 'centre',
        scene: 'walking carefully into a green forest path with a small torch, looking for a way to help, tall trees and soft sunlight',
        paragraphs: (name) => [
          'Grandmother used to tell me about the old forest behind our town, where a tree with glowing fruit grows only for children who come with a true wish to help. I packed my small torch, tied my shoes tight, and told myself, I am going to find a way, whatever it takes.',
          'The forest was quiet and green, and every leaf seemed to be listening. I followed the sound of a small stream and the sparkle of fireflies, even when the path disappeared. My legs were tired, but each time I wanted to turn back, I remembered the people who were stuck.',
          `At last, between two great trees, I saw it. A small tree stood in a circle of soft light, and its fruit glowed like tiny lamps. My heart thumped with wonder. ${name}, I whispered, this is it. This is the help I came searching for.`,
        ],
      },
      {
        heading: 'The Glowing Fruit', age: 10, power: 55, suitStatus: 'Power awakening', placement: 'left',
        scene: 'holding a glowing golden fruit in both hands in the forest, warm light spreading gently, amazed happy expression',
        paragraphs: (name) => [
          'I picked one glowing fruit with both hands and said thank you to the tree, the way Grandmother taught me. It was warm and sweet, and as I ate it, a gentle light spread through me like sunshine after rain. My whole body tingled with new strength.',
          'But when I tried to lift a big stone at once, the light flickered and the stone thumped back down. My first try had failed. I sat under the tree and breathed slowly, understanding that even a gift of power must be learned with patience.',
          `Then I tried again, gently, guiding instead of forcing. The stone rose smoothly and I set it down safely. I laughed with joy. The forest had trusted me, and now I, ${name}, would use this power only to help and protect.`,
        ],
      },
    ];
  }
  return [
    {
      heading: 'I Started Researching', age: 10, power: 30, suitStatus: 'Researching', placement: 'centre',
      scene: 'in a library and at a study table with open books, notebook sketches of a hero suit, small experiments, curious and focused',
      paragraphs: (name) => [
        'From that day, I became a researcher. I borrowed books from the library, asked my teacher a hundred questions, and filled a notebook with drawings and ideas. Some pages were full of mistakes, and I crossed them out happily, because every mistake taught me something new.',
        'I opened my old toy car to see how its motor worked, and I built tiny circuits that lit up like fireflies. My family laughed at my messy table, but they also brought me batteries, wires and hot milk. Slowly, piece by piece, my plan stopped being only a dream.',
        `At night I would look at my notebook and whisper, one day this will be real. I did not know everything yet, and that was all right. ${name} the researcher was learning, and learning was my first true power, growing stronger every single day.`,
      ],
    },
    {
      heading: 'My First Try Fails', age: 11, power: 50, suitStatus: 'Building parts', placement: 'left',
      scene: 'in a small workshop building hero suit parts, arm piece and boots on the table, a small robot beside, sparks of light, determined expression',
      paragraphs: (name) => [
        'First I built a little robot, and it rolled across the floor beeping proudly. Then I started on the suit itself, part by part: boots that could jump, gloves that could lift, and a chest plate with a power core inside. Every part took many tries, and many evenings.',
        'One evening I tested the gloves on a heavy box. The light flickered, the box wobbled, and then it thumped back down. My first real try had failed, and I cried a little. But then I wiped my eyes, opened my notebook, and wrote down exactly what went wrong.',
        `That failure became my best teacher. I fixed the wires, charged the core slowly, and tried again the next day. This time the box rose gently and stayed. I cheered so loudly that everyone came running. ${name} was not giving up, not ever.`,
      ],
    },
  ];
};

export const heroChapters = (path: PowerPath): HeroChapter[] => [
  {
    heading: 'My Voice', age: 9, power: 10, suitStatus: 'No suit yet', placement: 'left',
    scene: 'standing at home in everyday clothes, smiling at the camera, school bag nearby, bright morning',
    paragraphs: (name, heroName) => [
      `My name is ${name}, and this is my story, in my own voice. I am not the strongest or the fastest, and there are many things I do not know yet. But I know one thing very well: when someone is in trouble, my heart cannot sit quietly.`,
      'I love asking questions. Why does the rain flood our road? How do machines work? What makes a hero a real hero? Grown-ups sometimes smile at my questions, but I keep them all safe in my notebook, because questions are where every big change begins.',
      `One day, I told myself, I will become like ${heroName}, not just in dress, but in courage. I did not know how, and I did not know when. I only knew that a small promise had started growing inside me, like a seed waiting for rain.`,
    ],
  },
  {
    heading: 'The Problem', age: 9, power: 10, suitStatus: 'No suit yet', placement: 'right',
    scene: 'standing at the edge of a flooded road in everyday clothes, people stuck on the other side calling for help, heavy rain clouds, worried expression',
    paragraphs: (name) => [
      'Then the big rain came. By morning, our whole road was under brown, rushing water, and the little bridge was covered completely. People were stuck on the other side, holding their bags and children, calling out for help. Even I could not cross.',
      'I stood at the edge of the water with my shoes getting wet, and my heart felt heavy. An old grandfather was shivering. A small girl was crying. Everyone was looking around, hoping somebody strong would come, but nobody came.',
      `That was the moment everything changed for me. I am only ${name}, I thought, but waiting is also a choice, and it was not helping anyone. The problem was standing right in front of me, and somehow, I had to find a way to solve it.`,
    ],
  },
  {
    heading: 'The Question', age: 9, power: 15, suitStatus: 'Thinking', placement: 'centre',
    scene: 'sitting by a window thinking deeply with a notebook, rain outside, writing a rescue plan, thoughtful expression',
    paragraphs: (name) => [
      'All day, one question kept turning in my mind: how can I solve this? I wrote it on the first page of a fresh notebook and underlined it three times. Under it, I wrote everything I knew, and everything I still needed to learn.',
      'I thought about boats, ropes, bridges and flying. I thought about strength, and about kindness, and about how heroes in stories always begin as ordinary people who refuse to give up. Slowly, my scribbles began to look like a real plan.',
      `That night I made a promise to myself. ${name}, I said, you will not only wish for a hero. You will learn, you will practise, and you will become the help that others are waiting for. Then I slept with the notebook under my pillow.`,
    ],
  },
  ...pathChapters(path),
  {
    heading: 'The Breakthrough', age: 12, power: 80, suitStatus: 'Almost ready', placement: 'centre',
    scene: 'workshop moment of breakthrough, suit parts glowing and fitting together in golden light, amazed happy expression, plain chest with no logo',
    paragraphs: (name) => [
      'Then came the evening I will never forget. After so many tries, so many mistakes and so many small victories, every part finally worked together. The gloves lifted, the boots jumped, and the power core glowed steady and strong, like a small friendly sun.',
      'I stood in the middle of my workshop with my mouth open. The suit was not a drawing any more, and it was not only a dream. It was real, and it had grown from my own questions, my own learning and my own never-giving-up heart.',
      `I laughed and cried at the same time, the way you do when something impossible becomes possible. ${name}, I whispered, you did it. Now only one thing remained: to make the suit completely ready, and to wait for the day people would need me.`,
    ],
  },
  {
    heading: 'The Suit Is Ready', age: 13, power: 100, suitStatus: 'Suit ready', placement: 'right',
    scene: 'standing beside a complete hero suit on a stand in a workshop, suit pieces glowing with golden light, reaching out happily, suit ready to wear, plain chest with no logo',
    paragraphs: (name, heroName) => [
      'And then, one bright morning, it was ready. The suit stood complete before me, every part in its place, shining in the light from the window. I walked around it slowly, hardly believing that my notebook dreams had become real.',
      'I watched the power level rise as the core charged: ten percent, fifty percent, and then, with a soft happy hum, one hundred percent. My hands were shaking, not with fear, but with joy. All those years of learning had led to this one shining moment.',
      `I placed my palm gently on the plain chest of the suit and whispered, thank you for waiting for me. I was still ${name}, the same child with the same questions. But now, like ${heroName}, I was ready to answer when people called for help.`,
    ],
  },
  {
    heading: 'The Trouble Returns', age: 13, power: 100, suitStatus: 'Suit on', placement: 'left',
    scene: 'wearing the complete hero suit, arriving at a flooded road where people are stuck, ready to rescue, brave and kind expression, plain chest with no logo',
    paragraphs: (_name, _heroName, gender) => {
      const p = pron(gender);
      return [
        'The rain came again, just like that first day, and the road flooded once more. But this time, when people looked around for help, they saw a small hero arriving through the rain. This time, help had come, and help was me.',
        `I remembered standing helpless at this same water when I was nine. Now my suit hummed with power, and my heart was calm. I called out so everyone could hear: do not be afraid, hold on tight, I am coming for each and every one of you.`,
        `One by one, I carried people across the rushing water, children first, then the grandfather, then everyone else. ${p.subj === 'she' ? 'She' : 'He'} worked carefully, never rushing, never letting go. In my mind I kept saying, this is why I learned, this is why I never gave up.`,
      ];
    },
  },
  {
    heading: 'Everyone Safe', age: 13, power: 100, suitStatus: 'Rescue done', placement: 'centre',
    scene: 'hero suit portrait at sunset with happy rescued people waving behind, city safe, warm golden light, plain chest with no logo',
    paragraphs: (name, heroName) => [
      'By evening, the water had gone down and everyone was safe. People were hugging, laughing and drying their clothes in the last sunshine. The small girl who once cried at the bridge now waved at me with the biggest smile in the world.',
      'They called me a hero, and I felt shy and proud at the same time. But I knew the truth of my story. My power did not begin with a suit. It began with a problem, a question, and a promise made by an ordinary child.',
      `So if you ever stand in front of a big problem, remember ${name}. Ask your questions. Learn with all your heart. Help with kind hands. One day, just like ${heroName}, you may become the answer somebody is waiting for. The end, and also, the beginning.`,
    ],
  },
  {
    heading: 'A New Beginning', age: 13, power: 100, suitStatus: 'Hero at heart', placement: 'centre',
    scene: 'hero suit portrait flying gently above the town at sunrise, waving, happy people below, hopeful new day, plain chest with no logo',
    paragraphs: (name, heroName) => [
      'The next morning, the sun rose over our town and everything sparkled. The road was dry, the bridge was safe, and children were laughing on their way to school. I flew slowly above them, waving, with my heart full of quiet happiness.',
      'People asked me what my secret was, and I told them the truth. There is no secret. Ask questions, learn every day, help with kind hands, and never, ever give up on the people who need you.',
      `I am ${name}, and I will keep watching over my town, just like ${heroName}. And whenever a new problem comes, I will be ready, because a real hero is not just strong. A real hero has a kind heart.`,
    ],
  },
];

export const heroBookTitle = (name: string, heroName: string) =>
  `${name.trim() || 'Little Hero'} the ${heroName}`;

export const heroBookFileName = (name: string) =>
  `${name.trim() || 'Little Hero'} story book.pdf`;

export const heroStagePrompt = (
  hero: Superhero,
  chapter: HeroChapter,
  gender: HeroGender,
  index: number,
): string => {
  const heroName = heroDisplayName(hero, gender);
  const wearing = index >= 7;
  const suitReady = index === 6;
  const dress = wearing
    ? `wearing ${hero.costume}, modest and age-appropriate${gender === 'girl' ? ', skirt or full leggings coverage' : ''}, plain clean chest with absolutely no logo, no emblem, no letter, no symbol`
    : suitReady
      ? `in everyday clothes beside the finished suit (${hero.costume}) standing ready on a stand, plain clean chest with absolutely no logo, no emblem, no letter, no symbol`
      : 'in everyday modest clothes';
  return [
    `Colourful cartoon storybook illustration, page ${index + 1}: the same child from the reference photo, age about ${chapter.age}, face clearly recognisable and fully visible, ${dress}.`,
    `Scene: ${chapter.scene}. Character in the centre of the frame, fully visible, big colourful scene filling the whole picture, clear open sky in the top quarter of the picture with nothing in it.`,
    `This is a ${heroName}-inspired original costume in matching colours only. No watermark, no text, no letters, no logos anywhere in the image. Decent, modest, child-safe, warm storybook light.`,
  ].join(' ');
};

/** Safe retry prompt if a provider blocks the hero name/costume. */
export const heroSafePrompt = (chapter: HeroChapter, gender: HeroGender): string =>
  `Colourful cartoon storybook illustration of the same ${gender === 'girl' ? 'girl' : 'boy'} from the reference photo, age about ${chapter.age}, face fully visible, modest original colourful hero costume with a plain clean chest, no logo, no emblem, no letter. Scene: ${chapter.scene}. Character centred and fully visible, big colourful scene filling the picture, clear open sky in the top quarter, no watermark, no text, child-safe warm light.`;

/** Infer boy/girl from the picture description text, if it says so. */
export function inferGenderFromText(text: string): HeroGender | null {
  const t = ` ${text.toLowerCase()} `;
  const girl = /\b(girl|she|her|daughter|sister)\b/.test(t);
  const boy = /\b(boy|he|him|his|son|brother)\b/.test(t);
  if (girl && !boy) return 'girl';
  if (boy && !girl) return 'boy';
  return null;
}

/** Short story paragraph for the 14-page book: first sentence of each
 * of the chapter's three paragraphs, in the child's voice. */
export const heroShortParagraph = (
  chapter: HeroChapter,
  name: string,
  heroName: string,
  gender: HeroGender,
): string =>
  chapter
    .paragraphs(name, heroName, gender)
    .map((para) => {
      const m = para.match(/^[^.!?]+[.!?]/);
      return (m ? m[0] : para).trim();
    })
    .join(' ');
