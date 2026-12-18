// Hybrid story creation (user master task, 18 Dec 2026):
// predefined templates + custom story instructions, combined or
// either alone. Templates guide planning, never restrict the
// custom text. Reuses the existing storyboard/PDF pipeline:
// this module only produces a structured StoryBrief and an
// approved chapter plan (title/paragraph/scene/outfit/dialogue)
// that the page turns into storyboard panels.
import { chapterAges } from './storyboardFlow';

export type StoryType = 'career' | 'superhero' | 'fantasy' | 'custom';
export type StoryLanguage = 'English'; // Website is full English only (user, 18 Dec 2026).

export interface StoryTemplate {
  id: string;
  storyType: Exclude<StoryType, 'custom'>;
  label: string;
  /** Existing occupation job id this template maps to, if any. */
  jobId?: string;
  subject: string;      // generation-facing role/world noun
  world: string;        // places/props for scenes
  prop: string;
  outfitAfter: string;  // uniform/costume after the trigger
  helping: string;
}

const t = (
  id: string, storyType: StoryTemplate['storyType'], label: string,
  subject: string, world: string, prop: string,
  outfitAfter: string, helping: string, jobId?: string,
): StoryTemplate => ({ id, storyType, label, subject, world, prop, outfitAfter, helping, jobId });

export const STORY_TEMPLATES: StoryTemplate[] = [
  // A. Career Journey (age growth child -> adult)
  t('doctor_journey', 'career', 'Doctor', 'Doctor', 'a bright modern hospital, clinic rooms and a garden outside', 'a stethoscope', 'a white doctor coat with a stethoscope', 'patients and their families', 'doctor'),
  t('police_journey', 'career', 'Police Officer', 'Police Officer', 'a friendly police station and safe town streets', 'a police cap and badge', 'a neat police uniform with cap and badge', 'the people of the town', 'police-officer'),
  t('ias_journey', 'career', 'IAS Officer', 'Civil Service Officer', 'a district office, schools and green farmland', 'a folder of plans for the district', 'a formal officer suit', 'farmers, students and families', 'ias-officer'),
  t('ips_journey', 'career', 'IPS Officer', 'Police Officer', 'a police headquarters and safe town streets', 'a police cap and badge', 'a full police uniform with stars on the shoulders', 'the people of the district', 'police-ips-officer'),
  t('engineer_journey', 'career', 'Engineer', 'Engineer', 'a great bridge site, workshops and drawing rooms', 'building plans and a safety helmet', 'a safety helmet and engineer vest', 'cities and the people who live in them', 'engineer'),
  t('pilot_journey', 'career', 'Pilot', 'Pilot', 'an airport, aeroplane cockpit and clouds above', 'a pilot cap with wings badge', 'a smart pilot uniform with cap and wings badge', 'passengers travelling safely', 'pilot'),
  t('scientist_journey', 'career', 'Scientist', 'Scientist', 'a bright research laboratory with telescopes and plants', 'safety glasses and a notebook of discoveries', 'a white lab coat with safety glasses', 'the whole world, with new discoveries', 'scientist'),
  t('astronaut_journey', 'career', 'Astronaut', 'Astronaut', 'a space training centre, rocket and starry sky', 'a white space helmet', 'a white astronaut spacesuit holding a helmet', 'humanity, by exploring space', 'astronaut'),
  t('teacher_journey', 'career', 'Teacher', 'Teacher', 'a cheerful classroom, library and school garden', 'a favourite story book', 'smart teacher clothes holding a book', 'students, by lighting up their future', 'teacher'),
  t('custom_career', 'career', 'Custom Career', 'Dream Professional', 'the workplace of the chosen career', 'the tools of the chosen career', 'the proud uniform of the chosen career', 'everyone who needs help'),
  // B. Superhero Adventure (same child age, suit after trigger)
  t('superhero_origin', 'superhero', 'Superhero Origin', 'Superhero', 'the home town, rooftops and a bright sky', 'a small glowing crystal', 'an original hero suit designed only for this story, plain chest with no other hero emblem, symbol or colours', 'everyone in the town'),
  t('hidden_powers', 'superhero', 'Discovering Hidden Powers', 'Superhero', 'the school, park and quiet streets at sunset', 'a small glowing crystal', 'an original hero suit designed only for this story, plain chest with no other hero emblem, symbol or colours', 'friends and neighbours'),
  t('magical_transformation', 'superhero', 'Magical Transformation', 'Superhero', 'a sparkling forest clearing and the home town', 'a magical glowing pendant', 'an original shining hero suit designed only for this story, plain chest with no other hero emblem, symbol or colours', 'everyone who needs help'),
  t('first_mission', 'superhero', 'First Mission', 'Superhero', 'the town bridge, market and rooftops', 'a hero communicator watch', 'an original hero suit designed only for this story, plain chest with no other hero emblem, symbol or colours', 'the people of the town'),
  t('protecting_city', 'superhero', 'Protecting the City', 'Superhero', 'city streets, a tall tower and evening lights', 'a glowing hero shield', 'an original hero suit designed only for this story, plain chest with no other hero emblem, symbol or colours', 'the whole city'),
  t('custom_superhero', 'superhero', 'Custom Superhero', 'Superhero', 'the places from the custom story', 'the hero prop from the custom story', 'the hero suit from the custom story', 'everyone who needs help'),
  // C. Fantasy Adventure (same age unless custom asks growth)
  t('magical_kingdom', 'fantasy', 'Magical Kingdom', 'Brave Explorer', 'a magical kingdom with a castle, river and talking trees', 'a golden key', 'a royal explorer cloak', 'the people of the kingdom'),
  t('dragon_adventure', 'fantasy', 'Dragon Adventure', 'Brave Explorer', 'a misty mountain, magical forest and a friendly dragon cave', 'a glowing dragon scale', 'a brave explorer cloak', 'the dragon and the forest friends'),
  t('lost_treasure', 'fantasy', 'Lost Treasure', 'Brave Explorer', 'an old map trail, waterfall and hidden cave', 'a treasure map', 'a brave explorer outfit with a satchel', 'friends and family'),
  t('secret_world', 'fantasy', 'Secret World', 'Brave Explorer', 'a secret glowing world behind a waterfall', 'a shining compass', 'a brave explorer cloak', 'the secret world friends'),
  t('time_travel', 'fantasy', 'Time Travel', 'Brave Explorer', 'a friendly time machine, old villages and future gardens', 'a pocket time watch', 'a brave explorer outfit with a satchel', 'people in every time'),
  t('custom_fantasy', 'fantasy', 'Custom Fantasy', 'Brave Explorer', 'the magical places from the custom story', 'the magical prop from the custom story', 'the explorer outfit from the custom story', 'everyone in the magical world'),
];

export const templateById = (id: string): StoryTemplate | null =>
  STORY_TEMPLATES.find((x) => x.id === id) || null;

export interface StoryBrief {
  storyType: StoryType;
  templateId: string | null;
  customInstructions: string;
  language: StoryLanguage;
  audienceAge: number;
  chapterCount: number;
  characterName: string;
  characterAge: number | null;
  tone: string;
  mustInclude: string[];
  mustAvoid: string[];
}

const INCLUDE_KEYWORDS = [
  'dragon', 'magical forest', 'magic', 'robot', 'spaceship', 'treasure',
  'castle', 'friend', 'dog', 'cat', 'elephant', 'train', 'boat', 'rainbow',
  'crystal', 'hammer', 'cape', 'hospital', 'school', 'village', 'city',
  'funny', 'adventure', 'inspiring', 'kind', 'brave',
];

export function buildStoryBrief(args: {
  storyType: StoryType;
  templateId?: string | null;
  customInstructions?: string;
  language?: StoryLanguage;
  chapterCount: number;
  characterName: string;
}): StoryBrief {
  const custom = (args.customInstructions || '').trim().slice(0, 1200);
  const lower = custom.toLowerCase();
  const mustInclude = INCLUDE_KEYWORDS.filter((k) => lower.includes(k));
  const mustAvoid: string[] = [];
  const avoidMatch = lower.match(/(?:no|without|avoid|don'?t include)\s+([a-z ]{3,30})/);
  if (avoidMatch) mustAvoid.push(avoidMatch[1].trim());
  const tone = /funny|comedy|laugh/.test(lower) ? 'funny and adventurous'
    : /inspir/.test(lower) ? 'inspiring' : 'inspiring and adventurous';
  return {
    storyType: args.storyType,
    templateId: args.storyType === 'custom' ? null : (args.templateId || null),
    customInstructions: custom,
    language: 'English',
    audienceAge: 6,
    chapterCount: args.chapterCount,
    characterName: args.characterName.trim(),
    characterAge: null,
    tone,
    mustInclude,
    mustAvoid,
  };
}

export function briefErrors(brief: StoryBrief): string[] {
  const errors: string[] = [];
  if (!brief.characterName) errors.push("Add the child's name.");
  if (brief.chapterCount < 5 || brief.chapterCount > 15) errors.push('Type 5 to 15 story pages.');
  if (brief.storyType === 'custom' && !brief.customInstructions) {
    errors.push('Describe your custom story in the text box, or choose a template.');
  }
  if (brief.storyType !== 'custom' && !brief.templateId && !brief.customInstructions) {
    errors.push('Choose a story template, or describe your own story in the text box.');
  }
  return errors;
}

export interface HybridChapter {
  heading: string;
  paragraph: string;
  scene: string;
  outfit: string;
  outfitPhase: 'normal' | 'earned';
  dialogue: string;
  milestone: string;
  age?: number;
  prop: string;
}

interface Beat {
  title: string;
  text: (c: string, s: string) => string;
  scene: (s: string, w: string) => string;
  dialogue: (c: string) => string;
  milestone: (c: string, s: string) => string;
  earned?: boolean;
}

const CAREER_BEATS: Beat[] = [
  { title: 'The Childhood Dream',
    text: (c, s) => `${c} had a big dream: one day, to become a ${s}. Every day the dream came back, while playing, while eating, and while looking at the sky. It felt far away, but it never left the heart.`,
    scene: (_s, w) => `the child at home by a bright window dreaming, thought-bubble of the future, ${w} hinted softly outside`,
    dialogue: (c) => `"One day, that will be me," ${c} whispered.`,
    milestone: (c, s) => `${c} first dreamed of becoming a ${s}.` },
  { title: 'Learning Every Day',
    text: (c) => `So ${c} started learning, one page and one question at a time. Some lessons were hard and some answers came slowly, but giving up was never part of the plan. Little by little, the hard things began to feel possible.`,
    scene: () => 'the older child studying happily at a desk with books and a lamp, focused expression',
    dialogue: (c) => `"I will learn this, step by step," ${c} said.`,
    milestone: (c) => `${c} learned that hard work makes hard things easier.` },
  { title: 'School Milestones',
    text: (c) => `At school, ${c} asked questions, helped friends, and celebrated small victories. Teachers smiled and said, "Keep going." Each proud day made the dream look a little closer.`,
    scene: () => 'the child at school proudly holding a project, friends clapping, joyful expression',
    dialogue: (c) => `"I did it!" ${c} laughed.`,
    milestone: (c) => `${c} earned the first proud school achievement.` },
  { title: 'Higher Studies',
    text: (c, s) => `Years passed, and ${c} studied deeper subjects for the ${s} path. The books grew thicker and the questions grew bigger. Every chapter finished was one more step on the long road.`,
    scene: () => 'the teenager studying in a library with tall bookshelves, determined expression',
    dialogue: (c) => `"One more chapter," ${c} said softly.`,
    milestone: (c) => `${c} kept studying even on the hard days.` },
  { title: 'The Entrance Exam',
    text: (c) => `Then came the big entrance examination. ${c} felt nervous, took a deep breath, and remembered every page studied. When the result arrived, the whole family celebrated with happy tears.`,
    scene: () => 'the young adult opening an exam result letter at home, surprised joyful expression, family celebrating',
    dialogue: (c) => `"I passed!" ${c} shouted with joy.`,
    milestone: (c) => `${c} passed the entrance examination.` },
  { title: 'Professional Training',
    text: (c, s) => `Training taught ${c} the real work of a ${s}. Watching, helping and trying again became the rhythm of every day. Mistakes became teachers, and patience became a superpower.`,
    scene: (_s, w) => `the young adult in professional training, ${w}, learning from a kind mentor`,
    dialogue: (c) => `"Show me once more," ${c} asked.`,
    milestone: (c) => `${c} learned the real work from the inside.` },
  { title: 'Graduation Day',
    text: (c, s) => `Graduation day finally arrived. ${c} stood tall, remembering the small child who first dreamed of becoming a ${s}. This was not the end of the journey, but a beautiful new start.`,
    scene: () => 'the adult at graduation holding a certificate, proud joyful expression, confetti in sunlight',
    dialogue: (c) => `"This is my day," ${c} smiled.`,
    milestone: (c) => `${c} graduated and qualified for the dream.` },
  { title: 'The First Day',
    text: (c, s) => `The first real day as a ${s} felt like magic. ${c} felt proud and a little shy at the same time. Every lesson from childhood stood quietly behind this moment.`,
    scene: (_s, w) => `the adult on the first professional day, ${w}, warm confident smile`, earned: true,
    dialogue: (c) => `"I am ready to help," ${c} said.`,
    milestone: (c) => `${c} lived the first real day of the dream.` },
  { title: 'Helping Everyone',
    text: (c) => `Day after day, ${c} used every lesson to help people with a kind and serious heart. Some days were busy and some problems were tough, but helping always felt worth it. The dream was no longer only about one person.`,
    scene: (_s, w) => `the adult helping people warmly, ${w}, joyful grateful faces around`, earned: true,
    dialogue: (c) => `"Do not worry, I am here to help," ${c} said.`,
    milestone: (c) => `${c} turned the dream into help for everyone.` },
  { title: 'Giving Back',
    text: (c) => `Now grown up, ${c} looked back at the long road with a warm, grateful smile. The child who once only dreamed had become someone others could look up to. And the story was ready to inspire the next little dreamer.`,
    scene: () => 'the adult inspiring young children who dream, sunset light, warm proud expression', earned: true,
    dialogue: (c) => `"Your dream can come true too," ${c} said.`,
    milestone: (c) => `${c} became the dream and shared it with others.` },
];

const SUPERHERO_BEATS: Beat[] = [
  { title: 'A Normal Day',
    text: (c) => `${c} was a kind, curious child who loved helping neighbours and asking big questions. Nobody knew that an ordinary day was about to become extraordinary.`,
    scene: (_s, w) => `the child in normal dress helping neighbours, ${w}`,
    dialogue: (c) => `"I wish I could help everyone," ${c} said.`,
    milestone: (c) => `${c} wished for a way to help everyone.` },
  { title: 'The Discovery',
    text: (c) => `Then ${c} discovered something glowing and mysterious. The heart beat fast with surprise and wonder. Was this the beginning of a real adventure?`,
    scene: () => 'the child discovering a glowing mysterious object, surprised close-up expression, sparkles',
    dialogue: (c) => `"Wow! What is this?" ${c} gasped.`,
    milestone: (c) => `${c} discovered the mysterious power source.` },
  { title: 'The Power Awakens',
    text: (c) => `A warm light surrounded ${c}, and a new power awakened. It felt exciting and a little scary at the same time. The suit appeared only now, after the power chose a kind heart.`,
    scene: () => 'transformation moment, glowing light ribbons forming the hero suit around the child, amazed expression', earned: true,
    dialogue: (c) => `"I can feel the power!" ${c} said.`,
    milestone: () => `The power awakened and the suit appeared.` },
  { title: 'Learning to Control',
    text: (c) => `Controlling the power was not easy. ${c} practised every day, fell down, laughed, and tried again. Slowly, the power began to listen to a calm, kind heart.`,
    scene: () => 'the child hero practising powers safely in a park, determined then joyful expression', earned: true,
    dialogue: (c) => `"Again! One more try," ${c} said.`,
    milestone: (c) => `${c} learned to control the new power.` },
  { title: 'The First Challenge',
    text: (c) => `Soon, trouble arrived and people needed help. ${c} felt nervous, remembered the practice, and stepped forward bravely. A hero is not someone without fear, but someone who helps anyway.`,
    scene: (_s, w) => `the child hero facing the first challenge, ${w}, determined expression`, earned: true,
    dialogue: (c) => `"I will help!" ${c} called out.`,
    milestone: (c) => `${c} faced the first challenge bravely.` },
  { title: 'The Big Conflict',
    text: (c) => `The gentle villain, the Shadow Trickster, tried to stop everyone with tricks and shadows. ${c} did not fight with anger. Clever thinking and kindness became the strongest power of all.`,
    scene: () => 'the child hero outsmarting a gentle shadow trickster villain with light, brave expression', earned: true,
    dialogue: (c) => `"Kindness wins!" ${c} said.`,
    milestone: (c) => `${c} outsmarted the Shadow Trickster kindly.` },
  { title: 'Protecting Everyone',
    text: (c) => `One by one, everyone became safe again. ${c} checked on every friend and neighbour with a warm smile. The joy of victory shone brighter than any power.`,
    scene: () => 'the child hero protecting and comforting everyone, joy-of-victory expression', earned: true,
    dialogue: (c) => `"Everyone is safe now," ${c} smiled.`,
    milestone: (c) => `${c} protected everyone with kindness.` },
  { title: 'A True Hero',
    text: (c) => `From that day, ${c} kept helping whenever trouble came. The suit was special, but the kind heart was the real superpower. And the adventure was only beginning.`,
    scene: () => 'the child hero waving kindly at sunset, proud warm expression', earned: true,
    dialogue: (c) => `"I will always help," ${c} promised.`,
    milestone: (c) => `${c} became a true hero with a kind heart.` },
];

const FANTASY_BEATS: Beat[] = [
  { title: 'The Curious Beginning',
    text: (c) => `${c} loved stories, maps and asking what lay beyond the hills. One bright morning, something sparkled where no sparkle should be. The adventure had found its hero.`,
    scene: (_s, w) => `the child discovering a sparkle of magic, ${w}, curious expression`,
    dialogue: (c) => `"What is that sparkle?" ${c} asked.`,
    milestone: (c) => `${c} found the first sign of magic.` },
  { title: 'Into the Magical World',
    text: (c) => `Step by step, ${c} entered a world of glowing rivers, talking trees and friendly wonders. Everything was new, and every corner whispered a secret.`,
    scene: (_s, w) => `the child entering the magical world, ${w}, amazed expression`,
    dialogue: (c) => `"Wow, this place is real!" ${c} said.`,
    milestone: (c) => `${c} entered the magical world.` },
  { title: 'New Friends',
    text: (c) => `Soon ${c} met new friends who needed help. They shared food, stories and a mysterious problem. Together, the journey felt braver and much more fun.`,
    scene: () => 'the child meeting friendly magical companions, happy surprised expression',
    dialogue: (c) => `"We will solve this together," ${c} said.`,
    milestone: (c) => `${c} made magical new friends.` },
  { title: 'The Challenge',
    text: (c) => `The path grew tricky, with riddles, rivers and a grumpy guardian. ${c} listened carefully, thought cleverly, and chose kindness over rushing.`,
    scene: () => 'the child solving a riddle before a grumpy but gentle guardian, concentrated expression', earned: true,
    dialogue: (c) => `"Let me think carefully," ${c} said.`,
    milestone: (c) => `${c} solved the tricky challenge kindly.` },
  { title: 'The Big Moment',
    text: (c) => `At the biggest moment, ${c} remembered every friend and every lesson. A brave, kind choice made the magic shine again. Everyone cheered with joy.`,
    scene: () => 'the magical climax with shining light and cheering friends, joy-of-victory expression', earned: true,
    dialogue: (c) => `"We did it together!" ${c} laughed.`,
    milestone: (c) => `${c} made the brave, kind choice.` },
  { title: 'Home with a Story',
    text: (c) => `${c} returned home with a heart full of wonder. The magical world was safe, the friends were smiling, and a new story was ready to be told again and again.`,
    scene: () => 'the child home at sunset telling the magical story, warm proud expression', earned: true,
    dialogue: (c) => `"What an adventure!" ${c} smiled.`,
    milestone: (c) => `${c} completed the magical journey.` },
];

const beatsFor = (type: StoryType): Beat[] =>
  type === 'career' ? CAREER_BEATS : type === 'superhero' ? SUPERHERO_BEATS : FANTASY_BEATS;

/** Pick N beats in chronological order from the strategy list. */
function pickBeats(beats: Beat[], n: number, seed: number): Beat[] {
  if (n >= beats.length) {
    // Repeat middle beats with variation handled by caller text.
    const out = [...beats];
    let i = 1;
    while (out.length < n) { out.splice(out.length - 1, 0, beats[1 + ((i + seed) % (beats.length - 2))]); i++; }
    return out.slice(0, n);
  }
  const idx = Array.from({ length: n }, (_, i) => Math.round((i / (n - 1)) * (beats.length - 1)));
  return idx.map((i) => beats[i]);
}

/** Selected Marvel/DC hero override: exact suit/prop/world must
 * replace the generic template suit (Thor got a Flash-like suit
 * 18 Dec 2026 because the generic template suit was sent). */
export interface HybridHeroOverride {
  subject: string;
  world: string;
  prop: string;
  outfitAfter: string;
}

export function planHybridChapters(brief: StoryBrief, seed = 0, heroOverride?: HybridHeroOverride): HybridChapter[] {
  const template = brief.templateId ? templateById(brief.templateId) : null;
  const child = brief.characterName || 'the child';
  const subject = heroOverride?.subject || template?.subject || (brief.storyType === 'career' ? 'Dream Professional' : brief.storyType === 'superhero' ? 'Superhero' : 'Brave Explorer');
  const world = heroOverride?.world || template?.world || 'the places from the custom story';
  const prop = heroOverride?.prop || template?.prop || 'a special keepsake from the story';
  const outfitAfter = heroOverride?.outfitAfter || template?.outfitAfter || 'the proud outfit from the story';
  const beats = pickBeats(beatsFor(brief.storyType), brief.chapterCount, seed);
  const growth = brief.storyType === 'career'
    || /grow up|grown|adult|older/.test(brief.customInstructions.toLowerCase());
  const ages = growth ? chapterAges(brief.chapterCount) : undefined;
  const customSentence = brief.customInstructions
    ? ` In this story, ${brief.mustInclude.join(', ') || 'the special idea'} plays an important part, just as requested.`
    : '';
  return beats.map((beat, i) => {
    const earned = Boolean(beat.earned) || i >= Math.ceil(brief.chapterCount * 0.75);
    const paragraph = beat.text(child, subject)
      + (i === 1 || (brief.chapterCount <= 5 && i === 0) ? customSentence : '')
      + (i === brief.chapterCount - 1 && /inspir|message|end/.test(brief.customInstructions.toLowerCase())
        ? ' In the end, every dreaming child received an inspiring message.'
        : '');
    return {
      heading: beat.title,
      paragraph,
      scene: `${beat.scene(subject, world)}; prop: ${prop}; same face identity from the uploaded photo${ages ? `; age stage ${ages[i]}` : '; same child age throughout'}`,
      outfit: earned ? outfitAfter : 'normal everyday clothes only — the special outfit comes only after its story trigger',
      outfitPhase: earned ? 'earned' as const : 'normal' as const,
      dialogue: beat.dialogue(child),
      milestone: beat.milestone(child, subject),
      age: ages?.[i],
      prop,
    };
  });
}

export function validateHybridChapters(chapters: HybridChapter[], brief: StoryBrief): string[] {
  const problems: string[] = [];
  if (chapters.length !== brief.chapterCount) problems.push('Chapter count does not match the story pages.');
  chapters.forEach((c, i) => {
    if (!c.heading.trim() || c.paragraph.trim().length < 40) problems.push(`Chapter ${i + 1} needs a title and a fuller paragraph.`);
  });
  if (brief.storyType === 'superhero' && chapters[0]?.outfitPhase === 'earned') {
    problems.push('The superhero costume must not appear before the transformation.');
  }
  const ages = chapters.map((c) => c.age).filter((a): a is number => typeof a === 'number');
  for (let i = 1; i < ages.length; i++) {
    if (ages[i] < ages[i - 1]) problems.push('Ages must grow in order.');
  }
  return problems;
}

export const HYBRID_PLACEHOLDER =
  'Describe the story you want to create. Tell us what the character should become, what adventures they should experience, or how the story should end.';

export function hybridTitle(brief: StoryBrief): string {
  const template = brief.templateId ? templateById(brief.templateId) : null;
  const child = brief.characterName || 'Little Hero';
  return template ? `${child} the ${template.subject}` : `${child} and the Big Adventure`;
}
