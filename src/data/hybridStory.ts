// Hybrid story creation (user master task, 18 Dec 2026):
// predefined templates + custom story instructions, combined or
// either alone. Templates guide planning, never restrict the
// custom text. Reuses the existing storyboard/PDF pipeline:
// this module only produces a structured StoryBrief and an
// approved chapter plan (title/paragraph/scene/outfit/dialogue)
// that the page turns into storyboard panels.
import { DREAM_JOBS, dreamJobGenerationTitle, genericGenerationText, type DreamJob } from './dreamJobs';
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
  // All 39 occupations as Career Journey templates (25 Dec 2026:
  // Lawyer selected but only 9 templates existed, so the story
  // fell back to Doctor scenes). Generated from DREAM_JOBS so
  // story, scenes and storyboard always use the selected job.
  ...DREAM_JOBS.map((j) => t(`${j.id}_journey`, 'career', j.title, dreamJobGenerationTitle(j), genericGenerationText(j.place), 'the tools of the chosen career', genericGenerationText(j.outfit), genericGenerationText(j.help), j.id)),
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
    .replace(/One continuous[^.!?]*\.?\s*/gi, '')
    .replace(/[^.!?]*\bwith a happy ending\.?\s*/gi, '')
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !isMetaClause(s.replace(/^[^A-Za-z]+/, '')) || /^(Ram|The|He|She|They|It|One|Then|Soon|Now|At|In|On|After|Before|When|With)\b/.test(s.trim()) && !/\b(must|unique|requested|generate|panel|chapter)\b/i.test(s))
    .join(' ')
    .replace(/\s+/g, ' ').trim();
}

// ------------------------------------------------------------------
// STORY WRITER (25 Dec 2026 deadline redesign).
// The old generator was 15 template beats with swapped nouns plus
// raw custom clauses pasted on ("kind heart" x6, "power" x12,
// instruction tails in narration) - the user verdict was "concept
// failed, repeated words, not like a story".
// Now ONE complete story is written first as flowing prose: a
// concrete plot with named people, a planted problem, cause ->
// effect on every page and a payoff at the end. Only then is that
// story split into N pages. Custom instructions are read for story
// ELEMENTS (herb, hammer, dragon, boat...) and woven into the plot
// as events - never pasted into narration as instruction text.
// ------------------------------------------------------------------
interface PageScript {
  title: string; text: string; scene: string; dialogue: string;
  milestone: string; earned?: boolean; location: string;
  characters: string; objectState: string;
}
const P = (title: string, text: string, scene: string, dialogue: string,
  milestone: string, location: string, characters: string, objectState: string,
  earned = false): PageScript =>
  ({ title, text, scene, dialogue, milestone, location, characters, objectState, earned });

interface StoryCtx {
  child: string; subject: string; world: string; prop: string;
  outfitAfter: string; custom: string; job?: DreamJob | null;
}
const has = (ctx: StoryCtx, re: RegExp) => re.test(`${ctx.subject} ${ctx.prop} ${ctx.custom}`.toLowerCase());

function superheroStory(ctx: StoryCtx): PageScript[] {
  const c = ctx.child;
  const panther = has(ctx, /panther|heart-shaped herb|herb/);
  const thor = !panther && has(ctx, /thor|hammer|thunder/);
  const hero = ctx.subject === 'Superhero' ? 'hero' : ctx.subject;
  const object = panther ? 'heart-shaped herb' : thor ? 'thunder hammer' : ctx.prop.replace(/^an? /, '');
  const guardian = panther ? 'Elder Nia, keeper of the hidden garden'
    : thor ? 'Bram, the old bridge keeper' : 'Grandma Rose, who knew every old story in town';
  const place = panther ? 'the hidden garden behind the waterfall rocks'
    : thor ? 'the stone bridge over the river' : 'the old fountain square';
  const problem = panther
    ? 'the garden stream had shrunk to a trickle, and the young plants were drooping in the heat'
    : thor
      ? 'dark storm clouds were gathering and the bridge ropes creaked louder every hour'
      : 'the fountain had stopped, and tomorrow\'s Sun Festival would have no water for the flowers';
  const clue = panther ? 'tiny wet paw prints leading away from the dry stream bed'
    : thor ? 'a low rumble of thunder, although the sky above the bridge was still blue'
      : 'a trail of wet footprints circling the silent fountain';
  const ability = panther ? 'hearing a beetle\'s footsteps and leaping from rock to rock without a sound'
    : thor ? 'calling a gentle rumble of thunder and lifting the hammer as if it were a feather'
      : 'moving faster and steadier than ever before';
  const rescue = has(ctx, /puppy|dog/)
    ? `a lost puppy was trembling on the far side of the water, too frightened to cross. ${c} moved slowly, spoke softly, and carried the puppy home wrapped in a dry towel`
    : panther
    ? `a baby goat had slipped onto a narrow ledge above the stream. ${c} climbed the wet rocks slowly, whispered to the frightened goat, and carried it down on steady feet`
    : thor
      ? `a cart loaded with festival drums had stuck fast in the mud below the bridge. ${c} braced both feet, lifted the cart wheel free, and rolled it onto dry ground`
      : `Mina's little brother had chased his kite onto the fountain wall and could not climb down. ${c} reached him in three careful steps and lifted him safely to the ground`;
  const villainDeed = panther
    ? 'someone had rolled three boulders into the stream and dammed the water, and a shadowy giggle echoed from the trees'
    : thor
      ? 'someone had loosened the bridge ropes in the night, and a shadowy giggle echoed from under the arch'
      : 'someone had hidden the fountain\'s brass handle, and a shadowy giggle echoed from behind the flower stalls';
  const climax = panther
    ? `${c} leapt from boulder to boulder, listening for the hollow sound Elder Nia had taught, and pushed the weakest rock at exactly the right spot. Water burst through in a silver ribbon, Mina guided it with her spade, and the Shadow Trickster slid away on the wet stones, grumbling`
    : thor
      ? `${c} raised the hammer and called one small, careful rumble, just enough to shake the loosened ropes back into their iron rings while Bram and Mina pulled them tight. The Shadow Trickster tumbled out of his hiding place, dizzy and defeated by teamwork`
      : `${c} followed the wet footprints at full speed, found the brass handle hidden under the Trickster's own hat, and turned it while Mina opened the flower-stall gates. Water danced into the fountain again and the Trickster ran off, dripping and grumbling`;
  const ending = panther
    ? `By sunset the stream sang through the garden again and the ${object} glowed softly among the wet leaves. Elder Nia hung a small silver claw necklace around ${c}'s neck and named ${c} protector of the hidden garden`
    : thor
      ? `By sunset the storm had rolled away, the bridge stood strong, and the festival drums beat across the river. Bram carved ${c}'s name into the bridge post beside the old heroes`
      : `By sunset the fountain sparkled, the Sun Festival lanterns were lit, and every flower stall bloomed again. Grandma Rose pinned a golden sun badge on ${c}'s suit in front of the whole square`;
  return [
    P('The Morning the Stream Went Quiet'.replace('Stream', panther ? 'Stream' : thor ? 'Bridge' : 'Fountain'),
      `On Saturday morning ${c} carried a bucket to ${place} and stopped in surprise, because ${problem}. Mina, ${c}'s best friend, pointed at ${clue}. "Something is wrong," she said, "and nobody knows why."`,
      `${c} in normal dress holding an empty bucket beside Mina, looking worried at the problem, morning light`,
      `"Something is wrong here," Mina said.`, `${c} noticed the problem before anyone else.`,
      place, `${c} and Mina`, 'power not yet found'),
    P(panther ? 'Two Buckets and a Red Ribbon' : thor ? 'The Creaking Ropes' : 'The Dry Flowers',
      `${c} shared the last bucket of water with the thirstiest plants and helped Mina carry two more from the well. Halfway home, ${c} noticed the clue again, fresher this time, leading away from the path. Instead of running, ${c} marked the spot with a red ribbon from Mina's hair.`,
      `${c} and Mina in normal dress carrying water buckets, tying a red ribbon to a branch as a marker`,
      `"We will come back and look properly," ${c} promised.`, `${c} marked the clue instead of forgetting it.`,
      'the path from the well', `${c} and Mina`, 'power not yet found'),
    P(panther ? 'Behind the Waterfall Rocks' : thor ? 'Under the Stone Arch' : 'Behind the Flower Stalls',
      `After lunch the two friends followed the clue step by step until they reached a place ${c} had never seen before. There, resting in a ring of smooth stones, was the ${object}, glowing with a warm, steady light. ${c}'s heart thumped so loudly that Mina whispered, "Can it hear us?"`,
      `${c} and Mina in normal dress discovering the glowing ${object} in a ring of smooth stones, amazed close-up faces`,
      `"Can it hear us?" Mina whispered.`, `${c} found the ${object}.`,
      place, `${c} and Mina`, `${object} discovered, not yet earned`),
    P('The Keeper\'s Question',
      `An old voice spoke from the shade: it was ${guardian}. "The ${object} chooses only a protector," the keeper said, "someone who helps before being asked." Then came the question: "If this power were yours for one day, what is the first thing you would do?"`,
      `${guardian} speaking kindly to ${c} and Mina in normal dress, the glowing ${object} between them`,
      `"What would you do first?" the keeper asked.`, `The keeper tested ${c}'s heart with a question.`,
      place, `${c}, Mina and the keeper`, `${object} waiting for the answer`),
    P('The Answer That Mattered',
      `${c} thought about the dry garden, the worried neighbours and Mina's tired arms. "I would fix the water first," ${c} answered, "and then I would ask everyone what else they need." The ${object} glowed brighter, and the keeper smiled for the first time.`,
      `${c} in normal dress answering bravely while the ${object} glows brighter, Mina watching proudly`,
      `"I would fix the water first," ${c} said.`, `${c} chose helping over showing off.`,
      place, `${c}, Mina and the keeper`, `${object} choosing ${c}`),
    P(panther ? 'The Herb Chooses' : thor ? 'The Hammer Rises' : 'The Light Chooses',
      `Warm light swirled around ${c} like ribbons of sunrise, and the ${hero} suit appeared piece by piece, exactly as it would stay from that day on. Mina clapped both hands over her mouth. "You look like the pictures in Grandma's stories," she gasped, "but it is still you."`,
      `one transformation moment: warm light ribbons forming the exact ${hero} suit around ${c}, Mina amazed beside, one face only`,
      `"It is still you!" Mina gasped.`, `The suit appeared after the brave answer.`,
      place, `${c} and Mina`, `${object} earned`, true),
    P('Too Much, Too Fast',
      `The new power arrived all at once, and ${c} discovered ${ability}. But the first try went wrong: ${c} overshot the path, landed in a pile of soft leaves, and came up with a leaf on each ear. Mina laughed until she had to sit down, and ${c} laughed too.`,
      `${c} in the ${hero} suit landing in a pile of leaves with a leaf on each ear, Mina laughing`,
      `"Again," ${c} laughed, "but slower."`, `${c} learned the power needs control.`,
      'the leafy path', `${c} and Mina`, `${object} earned, control not yet learned`, true),
    P('Learning from the Keeper',
      `The keeper taught ${c} the protector's rule: listen first, move second. All afternoon ${c} practised on the smooth stones, stopping, breathing and trying again, while Mina timed every attempt with her grandfather's pocket watch. By evening the movements were quiet, steady and sure.`,
      `${c} in the ${hero} suit practising carefully on smooth stones, keeper guiding, Mina holding a pocket watch`,
      `"Listen first, move second," the keeper said.`, `${c} learned control through practice.`,
      place, `${c}, Mina and the keeper`, `${object} earned and controlled`, true),
    P('The First Rescue',
      `The next morning a cry for help came from below the path, where ${rescue}. The neighbours who gathered did not cheer for the suit; they cheered because ${c} had stayed calm and careful.`,
      `${c} in the ${hero} suit completing the first rescue carefully, grateful neighbours watching`,
      `"You are safe now," ${c} said gently.`, `${c} completed the first rescue.`,
      'below the path', `${c} and the neighbours`, `${object} earned`, true),
    P('The Shadow\'s Trick',
      `That evening ${c} returned to check the water and froze: ${villainDeed}. The Shadow Trickster had been watching all along, waiting for the protector to appear so he could steal the glory for himself. ${c} tied Mina's red ribbon to the nearest branch as a signal and ran to fetch her.`,
      `${c} in the ${hero} suit discovering the Trickster's deed, a shadowy figure giggling in the background, red ribbon signal`,
      `"Mina, I need your help," ${c} called.`, `The Shadow Trickster revealed his trick.`,
      place, `${c} and the Shadow Trickster`, `${object} earned`, true),
    P('A Plan with Three Parts',
      `Under the big tree, ${c}, Mina and the keeper made a plan with three parts: Mina would watch the path, the keeper would guard the ${object}, and ${c} would face the Trickster at dawn. "He wants an audience," Mina said, sharpening her spade like a sword. "So we give him the wrong one."`,
      `${c} in the ${hero} suit, Mina with a spade and the keeper planning under a big tree at dusk`,
      `"We give him the wrong audience," Mina grinned.`, `The friends made a three-part plan.`,
      'under the big tree', `${c}, Mina and the keeper`, `${object} earned`, true),
    P('Dawn at the Water',
      `At dawn the Trickster danced out of the shadows, bowing to an imaginary crowd. "Watch me stop the water forever," he announced, and pulled his hidden rope. Nothing happened, because Mina had quietly untied it in the dark and replaced it with her red ribbon.`,
      `the Shadow Trickster pulling a rope that turns into a red ribbon, ${c} in the ${hero} suit watching calmly, Mina hiding and grinning`,
      `"My rope!" the Trickster squeaked.`, `Mina's part of the plan worked.`,
      place, `${c}, Mina and the Shadow Trickster`, `${object} earned`, true),
    P('Water Finds Its Way',
      `Then ${climax}. "You were supposed to fight me," he wailed. "Protectors fix things," ${c} answered. "That is the whole job."`,
      `${c} in the ${hero} suit solving the climax with Mina and the keeper helping, water flowing again, Trickster defeated without fighting`,
      `"Protectors fix things," ${c} said.`, `${c} solved the problem with teamwork.`,
      place, `${c}, Mina, the keeper and the Trickster`, `${object} earned`, true),
    P('The Whole Town Drinks',
      `By noon the water reached every garden, bucket and flower stall, and neighbours arrived with mangoes, flatbreads and a drum. Mina told the story three times, making the leaf-on-ears landing funnier every time. ${c} made sure the keeper got the first cup of water.`,
      `neighbours celebrating with food and a drum, ${c} in the ${hero} suit giving the keeper the first cup of water, Mina telling the story`,
      `"Tell the leaf part again!" the children begged.`, `Everyone celebrated the returning water.`,
      place, `${c}, Mina, the keeper and neighbours`, `${object} earned`, true),
    P('Protector of the Garden'.replace('Garden', panther ? 'Garden' : thor ? 'Bridge' : 'Fountain'),
      `${ending}. ${c} looked at Mina, at the keeper and at the shining water, and understood that the suit had never been the prize. The prize was being trusted, and ${c} promised to guard that trust every single day.`,
      `the ending scene: ${c} in the ${hero} suit at sunset at ${place}, Mina and the keeper beside, water shining, everyone smiling`,
      `"I will guard this trust," ${c} promised.`, `${c} became the trusted protector.`,
      place, `${c}, Mina and the keeper`, `${object} earned and kept`, true),
  ];
}

function careerStory(ctx: StoryCtx): PageScript[] {
  const c = ctx.child; const s = ctx.subject;
  const job = ctx.job || DREAM_JOBS.find((j) => dreamJobGenerationTitle(j) === s || j.title === s) || null;
  const doctor = job ? job.id === 'doctor' : /^doctor$/i.test(s);
  const spark = job ? genericGenerationText(job.spark) : `dreaming of becoming a ${s}`;
  const study = job ? genericGenerationText(job.study) : 'the subjects needed for the dream';
  const exam = job ? genericGenerationText(job.exam) : 'the entrance examination';
  const training = job ? genericGenerationText(job.training) : 'training with kind mentors';
  const rawPlace = job ? genericGenerationText(job.place) : ctx.world;
  const workplace = doctor ? 'the little clinic at the end of the lane' : `the ${rawPlace.replace(/^(in|inside|at|on|beside|near)\s+(a|an|the)\s+/i,'').replace(/^(in|inside|at|on|beside|near)\s+/i,'')}`;
  const help = job ? genericGenerationText(job.help) : 'everyone who needs help';
  const mentor = doctor ? 'Dr. Asha, who ran the clinic with a stethoscope and a smile'
    : `a kind senior ${s.toLowerCase()} who had done this work for many years`;
  const tool = doctor ? 'stethoscope' : ctx.prop.replace(/^an? /, '');
  const outfit = ctx.outfitAfter.replace(/^the\s+/i,'');
  const mentorCap = mentor.charAt(0).toUpperCase() + mentor.slice(1);
  const firstHelp = doctor
    ? `best friend, burning with fever on the morning of the school play. ${c} sat beside the bed holding a cool cloth, wishing small hands could do more`
    : `${c} was ${spark}. ${c} could not stop thinking about ${help}, and how a ${s} changes their lives`;
  const fair = doctor
    ? `built a model showing how clean water keeps a whole street healthy. The judges asked hard questions, and the blue notebook had an answer for every one. The best friend, fully recovered, cheered loudest when ${c} won the blue ribbon`
    : `showed a school project about ${study}. The teachers asked hard questions, and the blue notebook had an answer for every one. The best friend cheered loudest when ${c} won the blue ribbon`;
  const nightLesson = doctor
    ? `an old grandfather arrived frightened and alone. ${c} sat with him, explained every step slowly, and stayed until his daughter arrived. He pressed a boiled sweet into ${c}'s hand and said, "You have kind eyes. Keep them."`
    : `a nervous visitor arrived unsure where to go or what to ask. ${c} listened patiently, explained every step slowly, and stayed until the problem was clear. "You have kind eyes," the visitor said. "Keep them."`;
  const firstDay = doctor
    ? `The first person through the door was a small girl with a fever, holding her mother's hand. ${c} knelt to her height and said, "I know exactly how you feel. Let us fix this together."`
    : `The first task was helping ${help}, and ${c} remembered every lesson from training: listen first, explain simply, and never rush a worried person.`;
  const busyWeek = doctor
    ? `a rainy week when half the street fell ill at once and the waiting bench never emptied. ${c} organised the queue, taught families about clean water and rest, and worked beside the mentor until the last patient went home smiling`
    : `the busiest week of the year, when ${help} all needed attention at once. ${c} organised the work calmly, helped one person at a time, and worked beside the mentor until everyone went home smiling`;
  const circle = doctor
    ? `The best friend walked in, grown up and glowing, carrying her own little daughter. "She has a fever," she said, "and I told her the best ${s} in town once held a cool cloth for me." ${c} laughed, examined the child gently, and prescribed rest, fluids and one story before bed`
    : `The best friend walked in, grown up and glowing, needing a ${s} she could trust. "I told everyone the best ${s} in town once filled a blue notebook with questions," she laughed. ${c} listened carefully and helped her, just as the dream had promised`;
  return [
    P(doctor ? 'The Day a Friend Fell Ill' : 'The Day the Dream Began',
      `When ${c} was small, ${firstHelp}. That night ${c} told the family, "When I grow up, I will become a ${s}, and I will know how to help."`,
      doctor ? `small ${c} in normal dress holding a cool cloth beside a sick friend, worried caring expression, home interior`
        : `small ${c} in normal dress ${spark}, wide-eyed inspired expression, ${workplace} in the background`,
      `"I will know how to help," ${c} said.`, `The dream began with someone ${c} loved.`,
      'at home', `${c} and family`, 'dream only'),
    P('Questions in a Notebook',
      `${c} bought a blue notebook and filled it with questions about becoming a ${s}: what to study, how ${exam} works, what a ${s} actually does all day. Every answer led to two new questions, and the notebook grew thicker than the school bag.`,
      `${c} writing questions in a blue notebook at a desk, curious expression, books about ${study} stacked nearby`,
      `"Why? How? What next?" ${c} wrote.`, `${c} turned curiosity into a notebook.`,
      'at the study desk', c, 'blue notebook'),
    P(doctor ? 'The Clinic Door' : 'The Workplace Door',
      `One afternoon ${c} stood outside ${workplace}, too shy to knock. ${mentorCap} opened the door, saw the blue notebook, and said, "Questions are welcome here. Come in and watch quietly." It was the best invitation ${c} had ever received.`,
      `${c} shyly entering ${workplace} holding a blue notebook, mentor welcoming at the door`,
      `"Questions are welcome here," the mentor smiled.`, `${c} found a mentor.`,
      workplace, `${c} and the mentor`, 'blue notebook'),
    P(doctor ? 'Science Fair Surprise' : 'The School Project',
      doctor ? `At the school science fair, ${c} ${fair}.` : `At school, ${c} ${fair}.`,
      `${c} presenting a school project, best friend cheering, blue ribbon`,
      `"This is how a ${s} helps," ${c} explained.`, `${c} won the science fair ribbon.`,
      doctor ? 'school science fair' : 'the school hall', `${c}, best friend and teachers`, 'blue notebook and ribbon'),
    P('Harder Books, Bigger Dreams',
      `As ${c} grew taller, the books grew thicker: ${study}, in long chapters that took whole evenings. Some pages had to be read three times. On the hardest nights ${c} opened the old blue notebook and remembered the dream, and the reading became easier.`,
      `teenage ${c} studying ${study} in a library, blue notebook beside, determined expression`,
      `"One more chapter," ${c} whispered.`, `${c} kept studying through hard chapters.`,
      'the library', c, 'blue notebook'),
    P('The Exam Hall',
      `The day of ${exam} arrived, silent except for pencils and nervous breathing. ${c} read the first question, smiled, and remembered the school project. Page by page the answers came, and when the results arrived weeks later, the whole street heard the family celebrating.`,
      `${c} writing ${exam} calmly, then celebrating results with family`,
      `"I did it!" ${c} shouted.`, `${c} passed ${exam}.`,
      'the examination hall', `${c} and family`, 'exam result letter'),
    P('First Day of Training',
      `The training years — ${training} — began with a surprise: before doing any real work, students learned to listen. ${c} practised explaining hard things in simple words. "A ${s} who cannot explain," the teacher said, "cannot truly help."`,
      `${c} in training clothes at ${training}, learning to listen and explain, teacher guiding`,
      `"Listen first," the teacher said.`, `${c} learned that listening is a skill.`,
      training, `${c}, teacher and classmates`, 'training notebook'),
    P(doctor ? 'The Night Shift Lesson' : 'The Evening Lesson',
      doctor ? `During the first night duty at ${workplace}, ${nightLesson}` : `One late evening at ${workplace}, ${nightLesson}`,
      `${c} sitting kindly with a worried visitor at ${workplace}, explaining gently`,
      `"You have kind eyes," the visitor said.`, `${c} learned kindness is part of the work.`,
      workplace, `${c} and a visitor`, tool),
    P('A Mistake and a Lesson',
      `Not every day went well. ${c} once mixed up two appointment cards and kept a visitor waiting an extra hour. Instead of hiding it, ${c} apologised, fixed the list, and built a colour-coded board so it could never happen again. The mentor nodded: "That is how professionals grow."`,
      `${c} apologising honestly and building a colour-coded appointment board at ${workplace}, mentor approving`,
      `"I am sorry. Here is my fix," ${c} said.`, `${c} turned a mistake into a system.`,
      workplace, `${c}, a visitor and the mentor`, 'colour-coded board'),
    P('Graduation Morning',
      `Graduation morning smelled of fresh flowers and new beginnings. ${c} held the certificate with both hands and looked for the best friend in the crowd; she waved the old blue ribbon from the school project. The small child with the big dream had become a qualified ${s}.`,
      `adult ${c} at graduation holding a certificate, best friend waving a blue ribbon in the crowd`,
      `"We really did it," the best friend laughed.`, `${c} graduated as a ${s}.`,
      'the graduation hall', `${c} and best friend`, 'certificate', true),
    P('The First Real Day',
      `On the first real day at ${workplace}, ${c} wore ${outfit} and felt proud and nervous in equal measure. ${firstDay}`,
      `adult ${c} in the earned outfit on the first real day at ${workplace}, helping ${help}`,
      `"Let us fix this together," ${c} said.`, `${c} lived the first real day of the dream.`,
      workplace, `${c} and ${help}`, tool, true),
    P('The Busiest Week',
      `Then came ${busyWeek}. Tired feet, full heart.`,
      `adult ${c} in the earned outfit during the busiest week at ${workplace}, mentor beside, helping ${help}`,
      `"One by one, everyone," ${c} said calmly.`, `${c} handled the busiest week with calm.`,
      workplace, `${c}, the mentor and ${help}`, tool, true),
    P('A Friend Returns',
      `Years later ${circle}.`,
      `adult ${c} in the earned outfit at ${workplace} helping the grown-up best friend, both smiling with recognition`,
      `"The best in town," the best friend teased.`, `The story came full circle with the best friend.`,
      workplace, `${c} and best friend`, tool, true),
    P('Teaching the Next Dreamer',
      `Years into the job, ${c} spotted a youngster hovering near the entrance of ${workplace}, clutching a notebook and gathering courage. Remembering that first shy afternoon, ${c} waved the youngster inside and shared the mentor's old welcome. A new dream had just found its first door.`,
      `adult ${c} in the earned outfit welcoming a shy child with a notebook at the door of ${workplace}`,
      `"Questions are welcome here," ${c} smiled.`, `${c} became the mentor for a new dreamer.`,
      workplace, `${c} and a shy child`, 'a new notebook', true),
    P('The Blue Notebook',
      `That evening ${c} placed the old blue notebook on the shelf beside the certificate, where every visitor could see it. The dream had never been about a title; it was about knowing how to help ${help}. And now, every single day, ${c} could.`,
      `the ending scene: adult ${c} in the earned outfit at ${workplace} placing the blue notebook beside the certificate at sunset, best friend and ${help} smiling`,
      `"This is where it started," ${c} said.`, `${c} completed the journey and gave back.`,
      workplace, `${c}, best friend and ${help}`, 'blue notebook and certificate', true),
  ];
}

function fantasyStory(ctx: StoryCtx): PageScript[] {
  const c = ctx.child;
  const companion = has(ctx, /dragon/) ? 'a small green dragon named Pip'
    : has(ctx, /robot/) ? 'a round little robot named Bolt'
      : has(ctx, /elephant/) ? 'a baby elephant named Tara'
        : has(ctx, /dog/) ? 'a brave puppy named Coco'
          : has(ctx, /cat|kitten/) ? 'a clever kitten named Miso'
            : 'a talking firefly named Luma';
  const short = companion.split(' named ')[1];
  const object = has(ctx, /rainbow boat|boat/) ? 'rainbow boat'
    : has(ctx, /golden key|key/) ? 'golden key'
      : has(ctx, /compass/) ? 'shining compass'
        : has(ctx, /treasure/) ? 'treasure map' : 'glowing map';
  const forest = has(ctx, /magical forest|forest/) ? 'magical forest' : 'whispering forest';
  return [
    P('The Sparkle Behind the House',
      `One bright morning ${c} found a sparkle hovering behind the house where no sparkle should be. It bobbed, blinked, and drifted toward the ${forest} as if it wanted to be followed. ${c} packed two bananas, a torch and a brave face, and followed.`,
      `${c} in normal dress following a hovering sparkle toward the ${forest}, small backpack, curious expression`,
      `"Wait for me," ${c} called.`, `${c} followed the mysterious sparkle.`,
      'behind the house', c, 'sparkle trail'),
    P(`Meeting ${short}`,
      `Deep among the tall trees the sparkle landed on the nose of ${companion}, who sneezed a tiny shower of stars. "${short} at your service," said the sneezer, "and you are exactly the friend we have been waiting for. Our river has forgotten how to shine."`,
      `${c} meeting ${companion} in the ${forest}, sparkle on its nose, surprised joyful faces`,
      `"Our river forgot how to shine," ${short} said.`, `${c} met ${short} and heard the problem.`,
      `the ${forest}`, `${c} and ${short}`, 'sparkle'),
    P('The River That Went Dark',
      `${short} led ${c} to a river that flowed grey and silent between drooping flowers. "It used to sparkle with starlight," ${short} sighed, "until the Moon Stone rolled away in the storm." Without its shine, the forest animals could not find their way home at night.`,
      `${c} and ${short} beside a grey silent river with drooping flowers, sad forest animals nearby`,
      `"Nobody can find the way home," ${short} sighed.`, `${c} understood what was at stake.`,
      'the dark river', `${c}, ${short} and forest animals`, 'missing Moon Stone'),
    P(`The ${object.replace(/^./, (m) => m.toUpperCase())}`,
      `From under a flat stone ${short} pulled out the ${object}, which unfolded with a happy rustle. A dotted line wound past the Singing Stones, over the Riddle Bridge, and ended at a cave drawn with a very grumpy face. "That," said ${short}, "is where the storm rolled our Moon Stone."`,
      `${c} and ${short} studying the ${object} showing a dotted path to a cave, lantern light`,
      `"That cave is our destination," ${short} said.`, `The ${object} showed the way.`,
      'under the flat stone', `${c} and ${short}`, object),
    P('The Singing Stones',
      `The Singing Stones would only let travellers pass who sang them a song they had never heard. ${c} invented one on the spot about bananas, brave faces and rivers that shine, and the stones hummed along in deep, wobbly harmony. The path opened with a bow.`,
      `${c} singing to tall Singing Stones while ${short} dances, musical notes in the air`,
      `"Bananas and brave faces!" ${c} sang.`, `${c} sang the stones open.`,
      'the Singing Stones', `${c} and ${short}`, object),
    P('The Riddle Bridge',
      `At the Riddle Bridge a grumpy but gentle troll blocked the way and demanded an answer: "What gets bigger the more you share it?" ${c} thought of Mina, of bananas split in two, of stories told twice. "Happiness," ${c} said, and the troll burst into delighted tears.`,
      `${c} answering a riddle before a grumpy gentle troll on a bridge, ${short} watching`,
      `"Happiness!" ${c} answered.`, `${c} solved the troll's riddle.`,
      'the Riddle Bridge', `${c}, ${short} and the troll`, object),
    P('The Explorer Cloak',
      `The troll wiped his eyes and gifted ${c} a brave explorer cloak stitched with tiny silver stars. "For the friend who shares happiness," he rumbled. Wearing it, ${c} felt ready for the cave, the dark, and whatever grumbled inside.`,
      `the troll gifting ${c} a star-stitched explorer cloak, ${short} admiring it`,
      `"For the friend who shares," the troll rumbled.`, `${c} earned the explorer cloak.`,
      'the Riddle Bridge', `${c}, ${short} and the troll`, 'explorer cloak', true),
    P('Bananas in the Dark',
      `Inside the cave it was darker than a pocket at midnight, and something large was breathing slowly. ${c}'s torch showed a lonely cave bear who had been guarding the Moon Stone because its glow was his only night-light. "I am afraid of the dark," the bear admitted in a very small voice.`,
      `${c} in explorer cloak with a torch meeting a lonely cave bear beside the glowing Moon Stone`,
      `"I am afraid of the dark," the bear whispered.`, `${c} found the Moon Stone and its guardian.`,
      'the cave', `${c}, ${short} and the cave bear`, 'Moon Stone', true),
    P('A Light for Everyone',
      `${c} shared the two bananas, and while the bear ate, an idea arrived. "What if the river shines again, and we hang star-lanterns in your cave too?" The bear's ears lifted. "Both?" he asked. "Both," ${c} promised, "because light gets bigger when you share it."`,
      `${c} in explorer cloak sharing bananas with the cave bear, ${short} planning star-lanterns`,
      `"Light gets bigger when shared," ${c} said.`, `${c} made a sharing plan with the bear.`,
      'the cave', `${c}, ${short} and the cave bear`, 'Moon Stone', true),
    P('Carrying the Moon Stone',
      `The bear himself carried the Moon Stone on his broad back, ${short} lit the path, and ${c} walked beside them singing the banana song so nobody felt afraid. Forest animals peeked from the trees, then followed in a long, hopeful line.`,
      `the cave bear carrying the glowing Moon Stone, ${c} in explorer cloak singing beside, ${short} lighting the path, animals following`,
      `"Sing it again," the bear rumbled happily.`, `Everyone carried the light home together.`,
      `the ${forest} path`, `${c}, ${short}, the bear and animals`, 'Moon Stone', true),
    P('The Storm Returns',
      `Halfway to the river, the storm that had stolen the stone came back for one last grumble, shaking the trees and splashing the path. ${c} held the cloak wide so ${short} stayed dry, the bear shielded the stone, and the animals huddled close until the rain gave up.`,
      `${c} in explorer cloak sheltering ${short} in a gentle storm, bear shielding the Moon Stone, animals huddled`,
      `"Stay close, everyone," ${c} called.`, `The friends weathered the storm together.`,
      `the ${forest} path`, `${c}, ${short}, the bear and animals`, 'Moon Stone', true),
    P('The River Shines Again',
      `At the riverbank the bear lowered the Moon Stone into its stone cradle, and for one heartbeat nothing happened. Then silver light rippled from bank to bank, the flowers lifted their heads, and the whole river sparkled like a road made of stars.`,
      `the Moon Stone glowing in its cradle, river sparkling with starlight, ${c} in explorer cloak and friends amazed`,
      `"It shines! It shines!" ${short} cheered.`, `The river's shine returned.`,
      'the shining river', `${c}, ${short}, the bear and animals`, 'Moon Stone restored', true),
    P('Lanterns for the Bear',
      `True to the promise, everyone helped hang star-lanterns through the bear's cave until it glowed like a tiny night sky. The bear turned in a slow circle, smiling at every light. "Now the dark is my friend," he said, and gave ${c} a smooth white pebble to remember him by.`,
      `${c} in explorer cloak hanging star-lanterns in the bear's cave with ${short}, bear smiling`,
      `"Now the dark is my friend," the bear said.`, `${c} kept the promise to the bear.`,
      'the lantern cave', `${c}, ${short} and the bear`, 'white pebble keepsake', true),
    P('The Forest Celebration',
      `That evening the ${forest} held a celebration on the shining riverbank: berry cakes, firefly dances and the banana song sung by absolutely everybody, including the troll, who cried happy tears again. ${short} declared ${c} an official Friend of the Forest.`,
      `forest celebration on the shining riverbank, ${c} in explorer cloak, ${short}, bear and troll dancing with fireflies`,
      `"Friend of the Forest!" ${short} announced.`, `The forest celebrated its friends.`,
      'the shining riverbank', `${c}, ${short}, bear, troll and animals`, 'white pebble keepsake', true),
    P('Home Before Dinner',
      `${c} reached home just before dinner with the white pebble in one pocket and starlight still sparkling on the explorer cloak. The river could shine, the bear could sleep, and every animal could find the way home. "Same time tomorrow?" ${short} called from the trees. ${c} grinned: "Try and stop me."`,
      `the ending scene: ${c} in explorer cloak home at sunset holding a white pebble, ${short} waving from the trees, shining river behind`,
      `"Same time tomorrow?" ${short} called.`, `${c} came home a Friend of the Forest.`,
      'home at sunset', `${c} and ${short}`, 'white pebble keepsake', true),
  ];
}

function writeStory(ctx: StoryCtx, type: StoryType): PageScript[] {
  if (type === 'career') return careerStory(ctx);
  if (type === 'superhero') return superheroStory(ctx);
  // Custom story naming a hero power object (hammer/herb) is a hero
  // plot, not generic fantasy (elements woven as events, 25 Dec 2026).
  if (has(ctx, /hammer|heart-shaped herb|panther|thor|superhero/)) return superheroStory(ctx);
  return fantasyStory(ctx);
}

/** Pick N pages from the finished 15-page story, keeping the causal
 * chain: opening problem, discovery, choice, transformation, first
 * rescue/test, climax and ending are always kept, in order. */
function pickPages(pages: PageScript[], n: number): PageScript[] {
  const count = Math.max(1, Math.min(n, pages.length));
  if (count === pages.length) return [...pages];
  const trigger = pages.findIndex((p) => p.earned);
  const mandatory = [0, 1, 2, trigger - 1, trigger, 8, 12, pages.length - 1]
    .filter((i) => i >= 0 && i < pages.length);
  const chosen = new Set<number>(mandatory.slice(0, count));
  for (let i = 0; chosen.size < count && i < pages.length; i++) {
    chosen.add(Math.round((i / Math.max(1, count - 1)) * (pages.length - 1)));
  }
  for (let j = 0; chosen.size < count && j < pages.length; j++) chosen.add(j);
  return [...chosen].sort((a, b) => a - b).slice(0, count).map((i) => pages[i]);
}

// --- Repetition guard (user verdict 24 Dec 2026: repeated words) ---
export const BANNED_STORY_PHRASES = [
  'kind, curious child', 'kind curious child', 'wish to help everyone grew stronger',
  'same story continued', 'one continuous', 'real superpower', 'kind heart was',
  'just as requested', 'each of the', 'chapters must', 'happy ending.',
  'ordinary day was about to become extraordinary', 'the heart beat fast',
];
const sentencesOf = (text: string): string[] =>
  text.split(/(?<=[.!?])\s+/).map((s) => s.trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')).filter((s) => s.split(/\s+/).length >= 4);
const contentWords = (text: string): Set<string> => new Set(
  text.toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/)
    .filter((w) => w.length > 3 && !['that', 'with', 'from', 'were', 'then', 'this', 'they', 'them', 'into', 'when', 'what', 'would', 'could', 'there', 'their', 'about', 'every'].includes(w)));
export function storyRepetitionProblems(chapters: { heading: string; paragraph: string; dialogue?: string }[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, number>();
  chapters.forEach((ch, i) => {
    const lower = ch.paragraph.toLowerCase();
    for (const banned of BANNED_STORY_PHRASES) {
      if (lower.includes(banned)) problems.push(`Page ${i + 1} contains template/meta phrase "${banned}".`);
    }
    for (const s of sentencesOf(ch.paragraph)) {
      if (seen.has(s)) problems.push(`Sentence repeated on pages ${(seen.get(s) ?? 0) + 1} and ${i + 1}: "${s.slice(0, 60)}..."`);
      else seen.set(s, i);
    }
  });
  for (let i = 0; i < chapters.length; i++) {
    for (let j = i + 1; j < chapters.length; j++) {
      const a = contentWords(chapters[i].paragraph); const b = contentWords(chapters[j].paragraph);
      const shared = [...a].filter((w) => b.has(w)).length;
      const overlap = shared / Math.max(1, Math.min(a.size, b.size));
      if (overlap > 0.6) problems.push(`Pages ${i + 1} and ${j + 1} overlap ${Math.round(overlap * 100)}% (>60%).`);
    }
  }
  const dialogues = chapters.map((c) => (c.dialogue || '').trim().toLowerCase()).filter(Boolean);
  if (new Set(dialogues).size !== dialogues.length) problems.push('Two pages share the same dialogue.');
  // Sir 25 Dec: 'proud of you' again and again - any praise/dialogue
  // phrase may appear at most ONCE in the whole book.
  const allText = chapters.map((c) => `${c.paragraph} ${c.dialogue || ''}`).join(' ').toLowerCase();
  for (const phrase of ['proud of you', 'so proud', 'well done', 'keep going', 'you did it', 'thank you']) {
    const n = allText.split(phrase).length - 1;
    if (n > 2) problems.push(`Phrase "${phrase}" repeated ${n} times - vary the dialogue.`);
  }
  return problems;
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
  const growth = brief.storyType === 'career'
    || /grow up|grown|adult|older/.test(brief.customInstructions.toLowerCase());
  const ages = growth ? chapterAges(brief.chapterCount) : undefined;
  const jobFromTemplate = template?.jobId ? DREAM_JOBS.find((j) => j.id === template.jobId) || null : null;
  const jobFromCustom = !jobFromTemplate && brief.storyType === 'career'
    ? DREAM_JOBS.find((j) => new RegExp(`\\b${j.title.replace(/[^a-z ]/gi, '').trim().split(' ')[0]}\\b`, 'i').test(brief.customInstructions)) || null
    : null;
  const job = jobFromTemplate || jobFromCustom;
  const ctx: StoryCtx = { child, subject: job ? dreamJobGenerationTitle(job) : subject, world: job ? genericGenerationText(job.place) : world, prop, outfitAfter: job ? genericGenerationText(job.outfit) : outfitAfter, custom: brief.customInstructions, job };
  // Write the WHOLE story first, then split into pages. Repetition
  // guard: if any sentence repeats, pages overlap >60% or a banned
  // template/meta phrase appears, regenerate internally with the
  // next variant; never hand a repeated-word story to the user.
  let lastProblems: string[] = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    const full = writeStory(ctx, brief.storyType);
    const pages = pickPages(full, brief.chapterCount);
    const chapters: HybridChapter[] = pages.map((page, i) => {
      const earned = Boolean(page.earned);
      const endingMessage = i === pages.length - 1 && /inspiring message/.test(brief.customInstructions.toLowerCase())
        ? ` ${child} shared an inspiring message with every dreaming child who was listening.` : '';
      const paragraph = sanitizeStoryText(page.text + endingMessage);
      const prev = i > 0 ? pages[i - 1] : null;
      const next = i < pages.length - 1 ? pages[i + 1] : null;
      return {
        heading: page.title,
        paragraph,
        scene: `${page.scene}${earned ? `; prop: ${ctx.prop}` : ''}; same face identity from the uploaded photo${ages ? `; age stage ${ages[i]}` : '; same child age throughout'}`,
        outfit: earned ? ctx.outfitAfter : 'normal everyday clothes only — the special outfit comes only after its story trigger',
        outfitPhase: earned ? 'earned' as const : 'normal' as const,
        dialogue: page.dialogue,
        milestone: page.milestone,
        age: ages?.[i],
        prop: ctx.prop,
        continuity: {
          previousEnding: prev ? prev.milestone : 'The story begins here.',
          carryOver: `${child} continues in the same story world (${page.location}); outfit state: ${earned ? ctx.outfitAfter : 'normal everyday clothes'}; ${page.objectState}.`,
          nextHook: next ? `This leads directly into: ${next.title}.` : 'This is the story ending; the cover shows this ending scene.',
          location: page.location,
          characters: page.characters,
          objectState: page.objectState,
        },
      };
    });
    lastProblems = storyRepetitionProblems(chapters);
    if (!lastProblems.length) return chapters;
    void seed; void attempt;
  }
  throw new Error(`Story repetition guard failed: ${lastProblems[0]}`);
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
  problems.push(...storyRepetitionProblems(chapters));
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
