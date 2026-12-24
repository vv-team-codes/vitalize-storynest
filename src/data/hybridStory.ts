// Hybrid story creation (user master task, 18 Dec 2026):
// predefined templates + custom story instructions, combined or
// either alone. Templates guide planning, never restrict the
// custom text. Reuses the existing storyboard/PDF pipeline:
// this module only produces a structured StoryBrief and an
// approved chapter plan (title/paragraph/scene/outfit/dialogue)
// that the page turns into storyboard panels.
import { chapterAges, emotionForChapter, expressionForChapter, type StoryboardPanel } from './storyboardFlow';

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
  /** ONE continuous story (user, 24 Dec 2026): chapters are
   * sequential scenes of the same story, never one separate
   * story per page. Carry-over state links every chapter. */
  continuity: {
    previousEnding: string; // how the previous chapter ended
    carryOver: string;      // place/people/object/outfit carried in
    nextHook: string;       // what this chapter leads into
    location: string;
    characters: string;
    objectState: string;
  };
}

/** Instruction/meta text must NEVER reach story narration
 * (24 Dec 2026: ch15 leaked "Just as requested: each of the 15
 * chapters must be unique..." from the custom instruction box). */
const META_CLAUSE = /\b(must|should|please|make sure|ensure|generate|create|design|panel|page|pages|chapter|chapters|unique|requested|instruction|dialogue|speech bubble|narration|storybook|pdf|image|picture|cover|ending scene|continuity|do not|don't|never show|always show)\b/i;
export const isMetaClause = (clause: string): boolean => META_CLAUSE.test(clause);
export function sanitizeStoryText(text: string): string {
  return text
    .replace(/Just as requested:\s*/gi, '')
    .replace(/After [^.!?]*, the same story continued\.?\s*/gi, '')
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !isMetaClause(s.replace(/^[^A-Za-z]+/, '')) || /^(Ram|The|He|She|They|It|One|Then|Soon|Now|At|In|On|After|Before|When|With)\b/.test(s.trim()) && !/\b(must|unique|requested|generate|panel|chapter)\b/i.test(s))
    .join(' ')
    .replace(/\s+/g, ' ').trim();
}

interface Beat {
  title: string;
  text: (c: string, s: string) => string;
  scene: (s: string, w: string) => string;
  dialogue: (c: string) => string;
  milestone: (c: string, s: string) => string;
  earned?: boolean;
}


// 15 unique chronological beats per story type (22 Dec 2026 fix:
// the old 6-10 beat lists CYCLED at 11-15 pages, repeating scenes
// and sending the outfit back to normal dress after the suit was
// earned, so the story check rejected every 15-page book).
// Outfit phase is monotonic in every list: normal beats first,
// earned beats after the trigger, never back.
const B = (title: string, text: Beat['text'], scene: Beat['scene'], dialogue: Beat['dialogue'], milestone: Beat['milestone'], earned = false): Beat =>
  ({ title, text, scene, dialogue, milestone, earned });

const CAREER_BEATS: Beat[] = [
  B('The Childhood Dream', (c,s)=>`${c} had a big dream: one day, to become a ${s}. Every day the dream came back, while playing, while eating, and while looking at the sky. It felt far away, but it never left the heart.`,
    (_s,w)=>`the child at home by a bright window dreaming, thought-bubble of the future, ${w} hinted softly outside`,
    c=>`"One day, that will be me," ${c} whispered.`, (c,s)=>`${c} first dreamed of becoming a ${s}.`),
  B('Learning Every Day', c=>`So ${c} started learning, one page and one question at a time. Some lessons were hard and some answers came slowly, but giving up was never part of the plan.`,
    ()=>'the older child studying happily at a desk with books and a lamp, focused expression',
    c=>`"I will learn this, step by step," ${c} said.`, c=>`${c} learned that hard work makes hard things easier.`),
  B('School Milestones', c=>`At school, ${c} asked questions, helped friends, and celebrated small victories. Teachers smiled and said, "Keep going." Each proud day made the dream look a little closer.`,
    ()=>'the child at school proudly holding a project, friends clapping, joyful expression',
    c=>`"I did it!" ${c} laughed.`, c=>`${c} earned the first proud school achievement.`),
  B('A Kind Mentor', (c,s)=>`A kind mentor noticed the dream and shared stories of real ${s} work. ${c} listened with shining eyes and wrote every lesson in a notebook.`,
    ()=>'the child listening to a kind mentor under a big tree, notebook open, curious expression',
    c=>`"Tell me more," ${c} asked.`, c=>`${c} found a mentor for the dream.`),
  B('Higher Studies', (c,s)=>`Years passed, and ${c} studied deeper subjects for the ${s} path. The books grew thicker and the questions grew bigger. Every chapter finished was one more step on the long road.`,
    ()=>'the teenager studying in a library with tall bookshelves, determined expression',
    c=>`"One more chapter," ${c} said softly.`, c=>`${c} kept studying even on the hard days.`),
  B('Hard Days', c=>`Some days were truly hard, and ${c} felt tired and slow. But rest, family love and the old dream notebook gave fresh courage. Hard days became teachers too.`,
    ()=>'the teenager resting by a window at dusk, then smiling with fresh courage, notebook nearby',
    c=>`"I will not give up," ${c} said.`, c=>`${c} learned to rise after hard days.`),
  B('The Entrance Exam', c=>`Then came the big entrance examination. ${c} felt nervous, took a deep breath, and remembered every page studied. When the result arrived, the whole family celebrated.`,
    ()=>'the young adult opening an exam result letter at home, surprised joyful expression, family celebrating',
    c=>`"I passed!" ${c} shouted with joy.`, c=>`${c} passed the entrance examination.`),
  B('Admission Day', (c,s)=>`Admission day felt like a new door opening. ${c} walked into the ${s} training place with a nervous, hopeful heart and a bag full of dreams.`,
    (_s,w)=>`the young adult arriving for admission, ${w}, hopeful nervous expression`,
    c=>`"A new beginning," ${c} smiled.`, c=>`${c} began professional studies.`),
  B('Professional Training', (c,s)=>`Training taught ${c} the real work of a ${s}. Watching, helping and trying again became the rhythm of every day. Mistakes became teachers, and patience became a superpower.`,
    (_s,w)=>`the young adult in professional training, ${w}, learning from a kind mentor`,
    c=>`"Show me once more," ${c} asked.`, c=>`${c} learned the real work from the inside.`),
  B('Internship Days', c=>`During internship days, ${c} helped real people under a senior's kind eye. Every small task done carefully built real skill and real confidence.`,
    (_s,w)=>`the young adult helping real people during internship, ${w}, serious caring expression`,
    c=>`"I am here to help," ${c} said.`, c=>`${c} helped real people for the first time.`),
  B('Graduation Day', (c,s)=>`Graduation day finally arrived. ${c} stood tall, remembering the small child who first dreamed of becoming a ${s}. This was not the end, but a beautiful new start.`,
    ()=>'the adult at graduation holding a certificate, proud joyful expression, confetti in sunlight',
    c=>`"This is my day," ${c} smiled.`, c=>`${c} graduated and qualified for the dream.`),
  B('The First Day', (c,s)=>`The first real day as a ${s} felt like magic. ${c} felt proud and a little shy at the same time. Every lesson from childhood stood quietly behind this moment.`,
    (_s,w)=>`the adult on the first professional day in the earned uniform, ${w}, warm confident smile`,
    c=>`"I am ready to help," ${c} said.`, c=>`${c} lived the first real day of the dream.`, true),
  B('Helping Everyone', c=>`Day after day, ${c} used every lesson to help people with a kind and serious heart. Some days were busy and some problems were tough, but helping always felt worth it.`,
    (_s,w)=>`the adult in uniform helping people warmly, ${w}, joyful grateful faces around`,
    c=>`"Do not worry, I am here to help," ${c} said.`, c=>`${c} turned the dream into help for everyone.`, true),
  B('A Difficult Day', c=>`One difficult day tested everything ${c} had learned. Calm thinking, teamwork and kindness carried everyone through safely. That night, the dream felt stronger than ever.`,
    (_s,w)=>`the adult in uniform leading calmly on a difficult day, ${w}, determined caring expression`,
    c=>`"Together, we can do this," ${c} said.`, c=>`${c} proved the dream on a difficult day.`, true),
  B('Giving Back', c=>`Now grown up, ${c} looked back at the long road with a warm, grateful smile. The child who once only dreamed had become someone others could look up to.`,
    ()=>'the adult in uniform inspiring young children who dream, sunset light, warm proud expression',
    c=>`"Your dream can come true too," ${c} said.`, c=>`${c} became the dream and shared it with others.`, true),
];

const SUPERHERO_BEATS: Beat[] = [
  B('A Normal Day', c=>`${c} was a kind, curious child who loved helping neighbours and asking big questions. Nobody knew that an ordinary day was about to become extraordinary.`,
    (_s,w)=>`the child in normal dress helping neighbours, ${w}`,
    c=>`"I wish I could help everyone," ${c} said.`, c=>`${c} wished for a way to help everyone.`),
  B('A Wish to Help', c=>`At the park, ${c} helped a small friend who had lost a ball and comforted an old neighbour. The wish to help everyone grew stronger in the kind heart.`,
    ()=>'the child in normal dress at a park helping a small friend and an old neighbour, warm smile',
    c=>`"Helping feels like sunshine," ${c} said.`, c=>`${c} helped with a kind heart.`),
  B('The Discovery', c=>`Then ${c} discovered something glowing and mysterious. The heart beat fast with surprise and wonder. Was this the beginning of a real adventure?`,
    ()=>'the child in normal dress discovering a glowing mysterious object, surprised close-up expression, sparkles',
    c=>`"Wow! What is this?" ${c} gasped.`, c=>`${c} discovered the mysterious power source.`),
  B('The First Sign', c=>`The mysterious object sparkled brighter when ${c} came near, as if it recognised a kind heart. Still in normal dress, ${c} reached out slowly and carefully.`,
    ()=>'the child in normal dress reaching toward the sparkling power object, amazed expression, light ribbons',
    c=>`"It is shining for me," ${c} whispered.`, c=>`${c} saw the first sign of power.`),
  B('The Brave Choice', c=>`${c} could have walked away, but a brave, kind choice was made: to use any power only for helping. The moment the choice was made, warm light began to swirl.`,
    ()=>'the child in normal dress holding the power object with both hands, brave determined expression, swirling light',
    c=>`"I choose to help," ${c} said bravely.`, c=>`${c} chose kindness before power.`),
  B('The Power Awakens', c=>`A warm light surrounded ${c}, and a new power awakened. The suit appeared only now, after the power chose a kind heart.`,
    ()=>'one single transformation moment, glowing light ribbons forming the hero suit around the child, amazed expression',
    c=>`"I can feel the power!" ${c} said.`, ()=>'The power awakened and the suit appeared.', true),
  B('Learning to Control', c=>`Controlling the power was not easy. ${c} practised every day, fell down, laughed, and tried again. Slowly, the power began to listen to a calm, kind heart.`,
    ()=>'the child hero in the suit practising powers safely in a park, determined then joyful expression',
    c=>`"Again! One more try," ${c} said.`, c=>`${c} learned to control the new power.`, true),
  B('A Small Rescue', c=>`The first small rescue came soon: a frightened kitten stuck in a tree. ${c} flew up gently, spoke softly, and brought the kitten down safely.`,
    ()=>'the child hero in the suit gently rescuing a kitten from a tree, kind relieved expression',
    c=>`"You are safe now," ${c} smiled.`, c=>`${c} completed the first small rescue.`, true),
  B('Practice Makes Brave', c=>`Every morning, ${c} practised flying, landing and listening for calls for help. Practice made the power steadier and the heart braver.`,
    ()=>'the child hero in the suit practising flying over rooftops at sunrise, focused joyful expression',
    c=>`"Steady... steady... yes!" ${c} laughed.`, c=>`${c} practised until brave and steady.`, true),
  B('The First Challenge', c=>`Soon, trouble arrived and people needed help. ${c} felt nervous, remembered the practice, and stepped forward bravely. A hero helps even when nervous.`,
    (_s,w)=>`the child hero in the suit facing the first challenge, ${w}, determined expression`,
    c=>`"I will help!" ${c} called out.`, c=>`${c} faced the first challenge bravely.`, true),
  B('Helping the Town', c=>`At the busy market, ${c} helped everyone: carrying, guiding, and calming worried faces. People began to smile when the hero suit appeared.`,
    ()=>'the child hero in the suit helping people at a busy market, grateful smiling faces',
    c=>`"One by one, everyone is safe," ${c} said.`, c=>`${c} helped the whole town.`, true),
  B('The Shadow Trickster', c=>`Then the gentle villain, the Shadow Trickster, tried to stop everyone with tricks and shadows. ${c} did not fight with anger.`,
    ()=>'the child hero in the suit facing a gentle shadow trickster villain, brave expression',
    c=>`"Your tricks will not scare us," ${c} said.`, c=>`${c} faced the Shadow Trickster.`, true),
  B('The Clever Plan', c=>`Clever thinking and kindness became the strongest power of all. ${c} and friends made a plan with light, teamwork and laughter, and the shadows melted away.`,
    ()=>'the child hero in the suit and friends using light and teamwork to melt shadows, clever joyful expression',
    c=>`"Kindness wins!" ${c} said.`, c=>`${c} outsmarted the Shadow Trickster kindly.`, true),
  B('Protecting Everyone', c=>`One by one, everyone became safe again. ${c} checked on every friend and neighbour with a warm smile. The joy of victory shone brighter than any power.`,
    ()=>'the child hero in the suit protecting and comforting everyone, joy-of-victory expression',
    c=>`"Everyone is safe now," ${c} smiled.`, c=>`${c} protected everyone with kindness.`, true),
  B('A True Hero', c=>`From that day, ${c} kept helping whenever trouble came. The suit was special, but the kind heart was the real superpower. And the adventure was only beginning.`,
    ()=>'the child hero in the suit waving kindly at sunset, proud warm expression',
    c=>`"I will always help," ${c} promised.`, c=>`${c} became a true hero with a kind heart.`, true),
];

const FANTASY_BEATS: Beat[] = [
  B('The Curious Beginning', c=>`${c} loved stories, maps and asking what lay beyond the hills. One bright morning, something sparkled where no sparkle should be.`,
    (_s,w)=>`the child discovering a sparkle of magic, ${w}, curious expression`,
    c=>`"What is that sparkle?" ${c} asked.`, c=>`${c} found the first sign of magic.`),
  B('Into the Magical World', c=>`Step by step, ${c} entered a world of glowing rivers, talking trees and friendly wonders. Everything was new, and every corner whispered a secret.`,
    (_s,w)=>`the child entering the magical world, ${w}, amazed expression`,
    c=>`"Wow, this place is real!" ${c} said.`, c=>`${c} entered the magical world.`),
  B('New Friends', c=>`Soon ${c} met new friends who needed help. They shared food, stories and a mysterious problem. Together, the journey felt braver and much more fun.`,
    ()=>'the child meeting friendly magical companions, happy surprised expression',
    c=>`"We will solve this together," ${c} said.`, c=>`${c} made magical new friends.`),
  B('The Mysterious Map', c=>`The friends unrolled a mysterious map that glowed at the edges. ${c} traced the path with one finger and memorised every twist and turn.`,
    ()=>'the child and friends studying a glowing magical map by lantern light, focused expression',
    c=>`"This way, friends," ${c} said.`, c=>`${c} read the mysterious map.`),
  B('The River of Stars', c=>`A river of stars blocked the path, sparkling and wide. ${c} built a gentle stepping-stone path so every friend could cross safely.`,
    ()=>'the child crossing a sparkling river of stars on stepping stones, careful brave expression',
    c=>`"Step by step, together," ${c} said.`, c=>`${c} crossed the river of stars.`),
  B('The Grumpy Guardian', c=>`A grumpy but gentle guardian guarded the gate and asked a riddle. ${c} listened carefully, thought cleverly, and answered with kindness.`,
    ()=>'the child solving a riddle before a grumpy but gentle guardian, concentrated expression',
    c=>`"Let me think carefully," ${c} said.`, c=>`${c} solved the guardian riddle kindly.`),
  B('The Explorer Cloak', c=>`The guardian smiled and gifted ${c} a brave explorer cloak. Wearing it, ${c} felt ready for the deeper magic ahead.`,
    ()=>'the child receiving and wearing a brave explorer cloak, proud amazed expression',
    c=>`"Thank you! I will use it kindly," ${c} said.`, c=>`${c} earned the explorer cloak.`, true),
  B('The Riddle Bridge', c=>`The riddle bridge appeared only for kind answers. ${c} and friends answered together, and the bridge glowed step by step.`,
    ()=>'the child in explorer cloak crossing a glowing riddle bridge with friends, joyful expression',
    c=>`"Kind answers open the way," ${c} laughed.`, c=>`${c} crossed the riddle bridge.`, true),
  B('Helping the Forest', c=>`The magical forest was thirsty and sad. ${c} helped friends carry water, plant seeds and sing the trees awake again.`,
    ()=>'the child in explorer cloak watering and planting in a magical forest, caring expression',
    c=>`"Grow strong, little trees," ${c} said.`, c=>`${c} helped the magical forest.`, true),
  B('The Hidden Secret', c=>`Behind a waterfall, ${c} found the hidden secret the map had promised. It was not gold, but a light that could heal the whole world.`,
    ()=>'the child in explorer cloak discovering a glowing secret light behind a waterfall, amazed expression',
    c=>`"This light can help everyone," ${c} whispered.`, c=>`${c} found the hidden secret.`, true),
  B('The Storm of Shadows', c=>`A storm of shadows tried to dim the light. ${c} held the cloak tight, remembered every friend, and stood brave and calm.`,
    ()=>'the child in explorer cloak holding the glowing light bravely in a gentle shadow storm, determined expression',
    c=>`"I will keep the light safe," ${c} said.`, c=>`${c} protected the light.`, true),
  B('The Brave Kind Choice', c=>`At the biggest moment, ${c} chose to share the light with everyone instead of keeping it. That kind choice made the magic shine brighter than ever.`,
    ()=>'the child in explorer cloak sharing glowing light with everyone, joy-of-victory expression',
    ()=>`"We did it together!" the friends laughed.`, c=>`${c} made the brave, kind choice.`, true),
  B('Magic Shines Again', _c=>`The magical world bloomed with colour again. Rivers sparkled, trees danced, and every friend cheered for the kind explorer.`,
    ()=>'the child in explorer cloak in a blooming magical world, friends cheering, joyful expression',
    c=>`"Look, everyone! Magic is back," ${c} said.`, c=>`${c} restored the magic.`, true),
  B('The Celebration', c=>`That evening, the magical friends held a celebration with songs, lanterns and sweet fruit. ${c} danced and laughed until the stars came out.`,
    ()=>'the child in explorer cloak celebrating with magical friends and lanterns at dusk, laughing expression',
    c=>`"What a wonderful day!" ${c} laughed.`, c=>`${c} celebrated with new friends.`, true),
  B('Home with a Story', c=>`${c} returned home with a heart full of wonder. The magical world was safe, the friends were smiling, and a new story was ready to be told.`,
    ()=>'the child in explorer cloak home at sunset telling the magical story, warm proud expression',
    c=>`"What an adventure!" ${c} smiled.`, c=>`${c} completed the magical journey.`, true),
];

// Custom story: its own 15-beat arc; the user's custom clauses are
// woven chapter by chapter in planHybridChapters (never generic
// fantasy repeats ignoring the outline, 22 Dec 2026 fault).
const CUSTOM_BEATS: Beat[] = FANTASY_BEATS.map((b, i) => ({
  ...b,
  title: ['The Story Begins','A New World','Meeting Friends','The Special Clue','The First Crossing','A Tricky Test','Ready for Adventure','The Glowing Path','Helping Others','The Hidden Secret','A Stormy Moment','The Brave Choice','Everything Shines','A Happy Celebration','Home with a Story'][i],
}));

const beatsFor = (type: StoryType): Beat[] =>
  type === 'career' ? CAREER_BEATS
  : type === 'superhero' ? SUPERHERO_BEATS
  : type === 'custom' ? CUSTOM_BEATS
  : FANTASY_BEATS;

/** Pick N beats in chronological order. Lists hold 15 unique
 * beats and outfit phase is monotonic, so any N from 5 to 15
 * keeps unique scenes and never goes back to normal dress.
 * The trigger beat (first earned) and the beat before it are
 * always included so the suit/uniform is earned on-page. */
function pickBeats(beats: Beat[], n: number): Beat[] {
  const count = Math.max(1, Math.min(n, beats.length));
  if (count === beats.length) return [...beats];
  const trigger = beats.findIndex((b) => b.earned);
  const chosen = new Set<number>([0, beats.length - 1]);
  if (trigger > 0) { chosen.add(trigger - 1); chosen.add(trigger); }
  // Evenly spaced fill across the whole arc.
  for (let i = 0; chosen.size < count && i < beats.length * 2; i++) {
    chosen.add(Math.round((i / Math.max(1, count - 1)) * (beats.length - 1)) % beats.length);
    if (chosen.size >= count) break;
    // Fill remaining gaps in order (earliest first).
    for (let j = 0; j < beats.length && chosen.size < count; j++) {
      if (!chosen.has(j) && j % 2 === 0) chosen.add(j);
    }
    for (let j = 0; j < beats.length && chosen.size < count; j++) chosen.add(j);
  }
  return [...chosen].sort((a, b) => a - b).slice(0, count).map((i) => beats[i]);
}

/** Split custom instructions into story clauses, in order, so
 * each chapter can carry a different requested element. */
export function customClauses(custom: string): string[] {
  return custom
    .split(/[.;\n]+|,\s+(?=(?:then|and then|after that)\b)/i)
    .map((s) => s.trim().replace(/^(?:then|and then|after that)\s+/i, ''))
    .filter((s) => s.split(/\s+/).length >= 3 && !isMetaClause(s))
    .slice(0, 15);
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
  void seed; const beats = pickBeats(beatsFor(brief.storyType), brief.chapterCount);
  const growth = brief.storyType === 'career'
    || /grow up|grown|adult|older/.test(brief.customInstructions.toLowerCase());
  const ages = growth ? chapterAges(brief.chapterCount) : undefined;
  const clauses = customClauses(brief.customInstructions);
  return beats.map((beat, i) => {
    const earned = Boolean(beat.earned); // monotonic: never forced, never back
    // Each requested clause appears once, spread across the book
    // in the order given (never repeated chapter after chapter).
    const clauseAt = clauses.findIndex((_, k) =>
      Math.round((k * Math.max(1, brief.chapterCount - 1)) / Math.max(1, clauses.length - 1 || 1)) === i
      || (clauses.length === 1 && i === 1));
    const clause = clauseAt >= 0 ? clauses[clauseAt] : '';
    // Custom story element woven as a story sentence, never as
    // an instruction ("Just as requested:" leaked 24 Dec 2026).
    const clauseSentence = clause
      ? ` ${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, '')}.`
      : '';
    const prev = i > 0 ? beats[i - 1] : null;
    const next = i < beats.length - 1 ? beats[i + 1] : null;
    // Continuity lives in the internal ledger only. The old
    // link-in sentence ("After X, the same story continued.")
    // was printed as narration and baked into panel captions
    // (Ram Black Panther v2, 24 Dec 2026) - never visible text.
    const linkIn = '';
    const endingMessage = i === beats.length - 1 && /inspiring message/.test(brief.customInstructions.toLowerCase())
      ? ` ${child} shared an inspiring message with every dreaming child.` : '';
    const paragraph = sanitizeStoryText(linkIn + beat.text(child, subject) + clauseSentence + endingMessage);
    return {
      heading: beat.title,
      paragraph,
      scene: `${beat.scene(subject, world)}${clause ? `; showing: ${clause}` : ''}${earned ? `; prop: ${prop}` : ''}; same face identity from the uploaded photo${ages ? `; age stage ${ages[i]}` : '; same child age throughout'}`, // prop only after earned: hammer in Ch1 broke story fit (sir, 24 Dec 2026)
      outfit: earned ? outfitAfter : 'normal everyday clothes only — the special outfit comes only after its story trigger',
      outfitPhase: earned ? 'earned' as const : 'normal' as const,
      dialogue: beat.dialogue(child),
      milestone: beat.milestone(child, subject),
      age: ages?.[i],
      prop,
      continuity: {
        previousEnding: prev ? prev.milestone(child, subject) : 'The story begins here.',
        carryOver: `${child} continues in the same story world (${world}); outfit state: ${earned ? outfitAfter : 'normal everyday clothes'}; ${earned ? `prop in hand: ${prop}` : 'power/prop not yet earned'}.`,
        nextHook: next ? `This leads directly into: ${next.title}.` : 'This is the story ending; the cover shows this ending scene.',
        location: world,
        characters: child,
        objectState: earned ? `${prop} earned and kept` : `${prop} not yet earned`,
      },
    };
  });
}

export function validateHybridChapters(chapters: HybridChapter[], brief: StoryBrief): string[] {
  const problems: string[] = [];
  if (chapters.length !== brief.chapterCount) problems.push('Chapter count does not match the story pages.');
  chapters.forEach((c, i) => {
    if (!c.heading.trim() || c.paragraph.trim().length < 40) problems.push(`Chapter ${i + 1} needs a title and a fuller paragraph.`);
  });
  if (chapters[0]?.outfitPhase === 'earned') {
    problems.push('The suit/uniform must not appear before it is earned.');
  }
  const firstEarned = chapters.findIndex((c) => c.outfitPhase === 'earned');
  if (firstEarned === -1) problems.push('The suit/uniform is never earned.');
  if (firstEarned > 0 && chapters.slice(firstEarned).some((c) => c.outfitPhase !== 'earned')) {
    problems.push('Outfit goes back to normal dress after the suit/uniform is earned.');
  }
  const scenes = chapters.map((c) => c.scene.trim().toLowerCase());
  if (new Set(scenes).size !== scenes.length) problems.push('Two chapters share the same scene.');
  const headings = chapters.map((c) => c.heading.trim().toLowerCase());
  if (new Set(headings).size !== headings.length) problems.push('Two chapters share the same title.');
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
  const child = (brief.characterName || 'Little Hero').trim();
  if (!template) return `${child} and the Big Adventure`;
  const subject = template.subject.trim();
  // Never duplicated titles: "Thor the Thor" / "Thor the Superhero"
  // when the child is named for the hero - one clean title only.
  if (child.toLowerCase() === subject.toLowerCase()) return `${child} the Hero`;
  if (brief.storyType === 'superhero') return `${child} the Hero`;
  const words = `${child} the ${subject}`.split(/\s+/);
  return words.filter((w, i) => i === 0 || w.toLowerCase() !== words[i - 1].toLowerCase()).join(' ');
}

/** ONE story object, created first (user, 24 Dec 2026):
 * beginning -> middle -> ending, chapters sequential scenes of
 * the SAME story. Preview, storyboard, HD prompts and PDF
 * narration/titles all read from this object - single source
 * of truth, no second narration generator. Cover = ENDING
 * scene (hero in final outfit at the ending place) + title. */
export interface ContinuousStory {
  title: string;
  beginning: string;
  middle: string;
  ending: string;
  endingScene: string;
  coverScene: string;
  coverOutfit: string;
  backScene: string;
  chapters: HybridChapter[];
}
export function buildContinuousStory(brief: StoryBrief, seed = 0, heroOverride?: HybridHeroOverride): ContinuousStory {
  const chapters = planHybridChapters(brief, seed, heroOverride);
  const child = brief.characterName || 'the child';
  const last = chapters[chapters.length - 1];
  const title = hybridTitle(brief);
  const endingScene = `the story ENDING scene: ${child} in the final earned outfit (${last.outfit}) at the ending place, victorious and kind, exactly as in the final chapter "${last.heading}" - ${cleanEndingScene(last.scene)}`;
  return {
    title,
    beginning: chapters[0]?.paragraph || '',
    middle: chapters[Math.floor(chapters.length / 2)]?.paragraph || '',
    ending: last?.paragraph || '',
    endingScene,
    coverScene: endingScene,
    coverOutfit: last.outfit,
    backScene: `after the ending: ${child} in the final earned outfit (${last.outfit}) giving back and waving kindly to everyone helped, sunset light, one single clean scene`,
    chapters,
  };
}
const cleanEndingScene = (scene: string): string =>
  scene.replace(/;\s*prop:[^;]*/gi, '').replace(/;\s*same face identity[^;]*/gi, '')
    .replace(/;\s*(?:age stage \d+|same child age throughout)/gi, '').trim();

/** Panels from the APPROVED (possibly user-edited) chapters -
 * the single source for storyboard, HD prompts and PDF.
 * Scene is derived from the approved paragraph itself, so an
 * edited chapter (e.g. herb added in preview) can never keep a
 * stale template scene (glowing box/helmet) in the picture
 * (Ram Black Panther v2, 24 Dec 2026). */
export function approvedStoryPanels(args: {
  chapters: HybridChapter[]; title: string; childName: string;
  hasBackPanel: boolean; backOutfit: string;
}): StoryboardPanel[] {
  const { chapters, title, childName, hasBackPanel, backOutfit } = args;
  const last = chapters[chapters.length - 1];
  return [
    { kind: 'cover', banner: '',
      expression: 'warm confident smile, brave young hero',
      title: title.toUpperCase(),
      paragraph: `The story of ${childName}, a dream, and a brave kind heart.`,
      scene: `the story ENDING scene: the same character in the final earned outfit at the ending place, victorious and kind, exactly as in the final chapter "${last?.heading}" - ${last?.paragraph || ''}`,
      outfit: last?.outfit || 'final earned outfit',
      footer: `A storybook starring ${childName}` },
    ...chapters.map((c, i) => ({
      kind: 'chapter' as const, age: c.age,
      expression: expressionForChapter(i, chapters.length),
      emotion: emotionForChapter(i, chapters.length).label,
      banner: `CHAPTER ${i + 1}`,
      title: c.heading, paragraph: c.paragraph,
      scene: `exact approved story moment, draw only this: ${c.paragraph}`,
      outfit: c.outfit, dialogue: c.dialogue, milestone: c.milestone,
      continuity: c.continuity,
      footer: `${title} - Story page ${i + 1} of ${chapters.length}`,
    })),
    ...(hasBackPanel ? [{ kind: 'back' as const, banner: 'THE END',
      expression: 'warm confident smile, giving back',
      title: `The Story of ${childName}`,
      paragraph: 'Dream, practise, be kind — that is the real superpower.',
      scene: 'the same character in the earned hero suit or uniform waving kindly to everyone helped, sunset light, one single clean scene, one face only',
      outfit: backOutfit, footer: 'ekiddy.com' }] : []),
  ];
}
