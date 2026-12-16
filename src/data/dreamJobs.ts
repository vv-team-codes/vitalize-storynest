// Dream Job Story Book data (user, 15 Dec 2026): one new option only.
// The 39 jobs, 6 groups and 11-stage sequence are copied exactly from
// the approved test website (ekiddy-story-book-generation).

import {
  FACE_LOCK,
  NO_BOX_RULE,
  STORYBOOK_SELF_CHECK,
  bookImageCount,
  storybookCostEstimate,
  type StorybookCostEstimate,
} from './storybookImages';

export { FACE_LOCK, NO_BOX_RULE, STORYBOOK_SELF_CHECK };
export type { StorybookCostEstimate };

export interface DreamJob {
  id: string;
  title: string;
  group: string;
  /** What first sparks the dream. */
  spark: string;
  /** Subjects / skills studied along the way. */
  study: string;
  /** The big exam / selection step. */
  exam: string;
  /** Training after selection. */
  training: string;
  /** Outfit worn in the final stage picture. */
  outfit: string;
  /** Workplace in the final stage picture. */
  place: string;
  /** Who they help. */
  help: string;
  /** Closing slogan verb, e.g. "HEALING". */
  motto: string;
}

const G = 'Government & Uniform';
const M = 'Medical';
const S = 'Science & Tech';
const C = 'Creative';
const SP = 'Sports & Media';
const H = 'Helping & Community';

export const DREAM_JOB_GROUPS = [G, M, S, C, SP, H] as const;

function job(
  title: string,
  group: string,
  spark: string,
  study: string,
  exam: string,
  training: string,
  outfit: string,
  place: string,
  help: string,
  motto: string,
): DreamJob {
  return {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    title, group, spark, study, exam, training, outfit, place, help, motto,
  };
}

export const DREAM_JOBS: DreamJob[] = [
  job('Police IPS Officer', G, 'watching police officers near the school gate', 'history, polity, geography and current affairs', 'the UPSC examination', 'the police academy, with parade drills, law classes and physical tests', 'a full IPS police uniform with stars on the shoulders', 'outside a police headquarters with the Indian flag beside them', 'the people of their district', 'PROTECTING'),
  job('IAS Officer', G, 'watching the District Collector help farmers and build schools', 'history, polity, geography and current affairs', 'the UPSC examination', 'the Lal Bahadur Shastri National Academy of Administration in Mussoorie', 'a formal suit', 'outside a District Collector office with the Indian flag flying high', 'farmers, students and families across the district', 'SERVING'),
  job('Armed Forces Officer', G, 'watching soldiers march past in perfect steps on Independence Day', 'maths, science and physical fitness', 'the NDA entrance examination', 'the National Defence Academy and then the Indian Military Academy', 'a full ceremonial armed forces uniform with medals', 'at a military headquarters', 'the nation and its people', 'HONOUR'),
  job('Police Officer', G, 'seeing a kind police officer help a lost child find the way home', 'law, physical fitness and community studies', 'the police recruitment examination', 'the police training academy', 'a neat police uniform with a cap and badge (no readable text)', 'outside a friendly police station', 'the people of their town', 'PROTECTING'),
  job('Army Officer', G, 'watching soldiers march past on Independence Day', 'maths, science and physical fitness', 'the NDA entrance examination', 'the National Defence Academy and the Indian Military Academy', 'an olive-green army officer uniform with stars on the shoulders', 'at an army headquarters', 'the nation and its people', 'HONOUR'),
  job('Navy Officer', G, 'watching great ships sail out to sea', 'maths, physics and swimming', 'the naval entrance examination', 'the Indian Naval Academy', 'a crisp white navy officer uniform', 'on the deck of a navy ship', 'the nation and its coastline', 'HONOUR'),
  job('Air Force Pilot', G, 'watching fighter jets roar across the sky', 'maths, physics and fitness', 'the Air Force entrance examination', 'the Air Force Academy', 'a flight suit with a helmet under one arm', 'beside a fighter jet on an air base', 'the nation and its skies', 'SOARING'),
  job('Firefighter', G, 'seeing firefighters rescue a family from a burning building', 'science, fitness and first aid', 'the fire service recruitment test', 'the fire training academy', 'full firefighter protective gear with a helmet', 'in front of a red fire engine', 'families in danger', 'RESCUING'),
  job('Judge', G, 'hearing how judges give justice to everyone equally', 'law, history and languages', 'the judicial services examination', 'the judicial academy', 'a black judge robe', 'inside a grand courtroom', 'everyone who seeks justice', 'JUSTICE'),
  job('Lawyer', G, 'watching a lawyer speak bravely for a poor family', 'law, history and languages', 'the law entrance examination', 'law college and courtroom practice with a senior lawyer', 'a black lawyer coat with a white band', 'inside a courtroom', 'people who need a voice', 'JUSTICE'),
  job('Train Driver', G, 'watching a long train thunder past the village', 'maths, science and railway rules', 'the railway recruitment examination', 'the railway training institute', 'a smart train driver uniform with a cap', 'in the cabin of a modern locomotive', 'thousands of passengers every day', 'JOURNEYS'),
  job('Doctor', M, 'seeing pictures of the human heart on the school wall', 'biology, chemistry and physics', 'the NEET medical entrance examination', 'medical college and hospital training under senior doctors', 'a white doctor coat with a stethoscope around the neck', 'in a modern hospital', 'patients and their families', 'HEALING'),
  job('Nurse', M, 'watching a kind nurse comfort a scared patient', 'biology and patient care', 'the nursing entrance examination', 'nursing college and hospital training', 'clean nurse scrubs with a stethoscope', 'in a bright hospital ward', 'patients and their families', 'CARING'),
  job('Veterinarian', M, 'helping an injured puppy near home', 'biology and animal science', 'the veterinary entrance examination', 'veterinary college and animal hospital training', 'a white coat with a stethoscope', 'in a friendly animal hospital', 'animals and the people who love them', 'HEALING'),
  job('Scientist', S, 'asking why the sky is blue and stars shine', 'physics, chemistry, maths and biology', 'the science entrance examinations', 'a research institute laboratory', 'a white lab coat with safety glasses', 'in a bright research laboratory', 'the whole world, with new discoveries', 'DISCOVERING'),
  job('Astronaut', S, 'looking at the Moon and dreaming of touching the stars', 'physics, maths and fitness', 'the astronaut selection programme', 'space training with simulators and zero-gravity practice', 'a white astronaut spacesuit holding a helmet', 'beside a space rocket at a launch centre', 'humanity, by exploring space', 'EXPLORING'),
  job('Pilot', S, 'watching aeroplanes take off into the clouds', 'maths, physics and geography', 'the pilot licence examinations', 'flight school with hundreds of flying hours', 'a smart pilot uniform with a cap and wings badge', 'in an aeroplane cockpit', 'passengers travelling safely', 'SOARING'),
  job('Engineer', S, 'building bridges and towers with blocks', 'maths, physics and drawing', 'the engineering entrance examination', 'engineering college and site training', 'a safety helmet and engineer vest over a shirt', 'at a great bridge construction site', 'cities and the people who live in them', 'BUILDING'),
  job('Software Developer', S, 'wondering how games and apps are made', 'maths, logic and computer science', 'the engineering entrance examination', 'computer science college and coding practice', 'a smart casual shirt with a laptop', 'in a modern software office', 'people everywhere who use their apps', 'CREATING'),
  job('Robotics Engineer', S, 'dreaming of a robot friend who helps at home', 'maths, physics, electronics and coding', 'the engineering entrance examination', 'robotics labs and engineering college', 'a lab coat beside a friendly robot', 'in a robotics laboratory', 'hospitals, factories and families', 'INVENTING'),
  job('Actor', C, 'watching a film and acting out every scene at home', 'languages, drama and dance', 'auditions and acting school selection', 'acting school and stage practice', 'an elegant film-star outfit', 'on a film set with cameras and lights', 'audiences, with stories that make them feel', 'SHINING'),
  job('Singer / Musician', C, 'singing along to every song on the radio', 'music, rhythm and languages', 'music auditions and competitions', 'music school and daily practice with a guru', 'a stylish stage outfit holding a microphone', 'on a concert stage with warm lights', 'listeners, with songs that touch hearts', 'SINGING'),
  job('Dancer', C, 'dancing to every beat at family celebrations', 'dance, rhythm and fitness', 'dance auditions and competitions', 'years of training with a dance guru', 'a beautiful classical dance costume', 'on a grand stage', 'audiences, with grace and joy', 'DANCING'),
  job('Writer / Author', C, 'filling notebooks with little stories', 'languages, reading and imagination', 'writing competitions and publishing selection', 'years of reading, writing and editing', 'a smart outfit holding their own published book', 'in a cosy library', 'readers, with stories they never forget', 'STORYTELLING'),
  job('Artist / Illustrator', C, 'drawing on every blank page they could find', 'drawing, colours and observation', 'the fine arts entrance examination', 'art college and studio practice', 'an artist apron holding a paintbrush and palette', 'in a sunny art studio', 'everyone who sees their art', 'CREATING'),
  job('Animator', C, 'watching cartoons and wondering how they move', 'drawing, computers and storytelling', 'the animation entrance examination', 'animation school and studio training', 'a creative studio outfit with a drawing tablet', 'in an animation studio', 'children everywhere who watch their cartoons', 'IMAGINING'),
  job('Game Designer', C, 'playing games and dreaming of making a better one', 'maths, art, coding and storytelling', 'the design entrance examination', 'game design school and studio practice', 'a creative outfit with a game controller', 'in a game studio with big screens', 'players around the world', 'PLAYING'),
  job('Architect', C, 'drawing houses with towers and gardens', 'maths, drawing and physics', 'the architecture entrance examination', 'architecture college and studio training', 'a smart outfit holding building plans', 'in front of a beautiful building they designed', 'families who live in their buildings', 'DESIGNING'),
  job('Chef', C, 'helping in the kitchen and tasting every dish', 'cooking, science and creativity', 'the hotel management entrance examination', 'culinary school and restaurant training', 'a white chef coat and tall chef hat', 'in a professional kitchen', 'guests, with food that makes them smile', 'COOKING'),
  job('Photographer', C, 'taking pictures of everything beautiful', 'art, light and computers', 'photography courses and portfolio selection', 'years of practice with a mentor photographer', 'a photographer vest holding a professional camera', 'at a golden-hour outdoor shoot', 'families, by keeping their memories forever', 'CAPTURING'),
  job('Fashion Designer', C, 'sketching dresses and outfits in a notebook', 'drawing, fabrics and maths', 'the fashion design entrance examination', 'fashion school and studio training', 'a stylish designer outfit with a measuring tape', 'in a fashion studio with dress forms', 'people, by making them feel confident', 'DESIGNING'),
  job('Athlete / Cricketer', SP, 'playing cricket in the street until sunset', 'fitness, practice and teamwork', 'district, state and national selections', 'years of coaching and academy training', 'a cricket team uniform holding a bat', 'in a packed cricket stadium', 'fans, with moments they never forget', 'WINNING'),
  job('YouTuber / Streamer', SP, 'watching videos and dreaming of making their own', 'speaking, editing and creativity', 'building a channel, video by video', 'years of filming, editing and learning from viewers', 'a creator outfit in front of a camera and ring light', 'in a bright creator studio', 'viewers, with videos that teach and entertain', 'CREATING'),
  job('Journalist', SP, 'reading the newspaper and asking big questions', 'languages, history and current affairs', 'the journalism entrance examination', 'journalism college and newsroom training', 'a smart outfit holding a microphone', 'in a busy news studio', 'the public, with true and important news', 'REPORTING'),
  job('Teacher', H, 'watching a favourite teacher make hard lessons easy', 'every subject, with love for children', 'the teacher training entrance examination', 'teacher training college and classroom practice', 'smart teacher clothes holding a book', 'in a cheerful classroom', 'students, by lighting up their future', 'TEACHING'),
  job('Farmer', H, 'watching green fields wave in the wind', 'science, seasons and hard work', 'agriculture training and experience', 'years of learning on the land with elders', 'a farmer outfit with a turban, standing in green fields', 'in lush green farmland at sunrise', 'everyone, by growing their food', 'GROWING'),
  job('Entrepreneur / Business Owner', H, 'selling lemonade and dreaming of a big company', 'maths, languages and people skills', 'business studies and real-world experience', 'years of learning, failing and trying again', 'a smart business suit', 'in their own modern office', 'customers and the team they employ', 'BUILDING'),
  job('Banker', H, 'counting coins and dreaming of helping families save', 'maths, economics and computers', 'the bank recruitment examination', 'bank training programmes', 'a formal banker suit', 'inside a modern bank', 'families, by keeping their money safe', 'TRUST'),
  job('Social Worker', H, 'seeing someone help a poor family without expecting anything', 'languages, civics and kindness', 'the social work entrance examination', 'social work college and field training', 'simple, kind clothes holding a folder of case files', 'in a community centre helping families', 'people in need, every single day', 'HELPING'),
];

export const FEATURED_JOB_IDS = ['police-ips-officer', 'ias-officer', 'armed-forces-officer', 'doctor', 'lawyer'];

export interface DreamStage {
  stage: string;
  age: number;
  heading: string;
}

export const DREAM_STAGES: DreamStage[] = [
  { stage: 'Grade 3', age: 9, heading: 'The Dream Begins' },
  { stage: 'Grade 5', age: 11, heading: 'A Curious Mind' },
  { stage: 'Grade 8', age: 14, heading: 'Hard Work Every Day' },
  { stage: 'Grade 10', age: 16, heading: 'When Days Were Tough' },
  { stage: 'Grade 12', age: 18, heading: 'School Complete' },
  { stage: 'College Graduation', age: 21, heading: 'A Degree Earned' },
  { stage: 'Preparation', age: 24, heading: 'The Big Preparation' },
  { stage: 'Trainee', age: 26, heading: 'Training Begins' },
  { stage: 'Dream Job', age: 27, heading: 'The Dream Come True' },
  { stage: 'Giving Back', age: 28, heading: 'Helping Others Dream' },
];

const AGE_WORDS: Record<number, string> = {
  9: 'nine', 11: 'eleven', 14: 'fourteen', 16: 'sixteen', 18: 'eighteen',
  13: 'thirteen', 21: 'twenty-one', 22: 'twenty-two', 24: 'twenty-four', 26: 'twenty-six', 27: 'twenty-seven', 28: 'twenty-eight', 29: 'twenty-nine',
};

export type DreamGender = 'boy' | 'girl';

export function dreamStoryParagraph(
  job: DreamJob,
  stageIndex: number,
  name: string,
  gender: DreamGender,
): string {
  const child = name.trim() || 'our little dreamer';
  const he = gender === 'boy' ? 'he' : 'she';
  const him = gender === 'boy' ? 'him' : 'her';
  const his = gender === 'boy' ? 'his' : 'her';
  const boyGirl = gender === 'boy' ? 'boy' : 'girl';
  const age = DREAM_STAGES[stageIndex].age;
  const ageWord = AGE_WORDS[age];
  switch (stageIndex) {
    case 0:
      return `In a small town in Tamil Nadu, a ${ageWord}-year-old ${boyGirl} named ${child} walked into the school corridor with a navy backpack and a very big dream. ${child} loved ${job.spark}, and whispered, "One day, I will become a ${job.title}." The teacher smiled and said, "Then study well, and never give up." From that day, the dream had a name.`;
    case 1:
      return `At ${ageWord}, ${child} spent free time in the school library, reading everything about becoming a ${job.title}. ${child} learned that a ${job.title} helps ${job.help}. "I want to do that one day," ${he} wrote in ${his} diary, and underlined it twice.`;
    case 2:
      return `At ${ageWord}, ${child}'s hard work in ${job.study} brought ${him} to the school stage. In front of all ${his} friends, ${he} received the first prize while ${his} parents clapped with tears of joy. The principal said, "Discipline and honesty will take you far." ${child} held the trophy tight and promised — this is only the beginning.`;
    case 3:
      return `Class 10 was not easy. While others rested, ${child} studied ${job.study} late into the night under a small lamp. Some days ${he} felt tired, but ${he} remembered ${his} promise. "Dreams do not work unless you do," ${he} told ${him}self, and opened the books again.`;
    case 4:
      return `At ${ageWord}, ${child} stood in the school auditorium with a certificate in hand. Twelve years of school were complete. Teachers blessed ${him} and friends cheered. ${child} knew the road ahead was long — college first, then ${job.exam} — but ${his} heart was steady. The little dreamer was growing up.`;
    case 5:
      return `At ${ageWord}, wearing a black gown and cap, ${child} received a degree on the university campus. ${his === 'his' ? 'His' : 'Her'} mother hugged ${him} and said, "We are so proud." But ${child} knew a degree was only one step. The real mountain was still ahead — ${job.exam}.`;
    case 6:
      return `At ${ageWord}, ${child}'s room was full of books on ${job.study}. Day after day ${he} studied, revised and practised for ${job.exam}. Friends went out; ${he} stayed with the books. When the result came and ${his} name was on the list, ${child} cried with happiness. The dream was now within reach.`;
    case 7:
      return `At ${ageWord}, ${child} began training at ${job.training}. Training was hard — early mornings, strict lessons and tough tests. But every day ${he} stood taller. The trainers taught ${him} that a true ${job.title} must be brave, honest and kind to ${job.help}.`;
    case 8:
      return `At ${ageWord}, ${child} stood proudly ${job.place}, wearing ${job.outfit}. The ${AGE_WORDS[9]}-year-old who once whispered a dream in a school corridor was now a ${job.title}, helping ${job.help}. The dream had come true — because ${child} never stopped believing.`;
    default:
      return `At ${ageWord}, ${child} went back to the same school corridor where the dream began, now as a ${job.title}. ${child} told the children, "Dream big, study well, and help others on your way." A little ${boyGirl} whispered, "One day, I will be like you." And ${child} smiled, because dreams grow best when they are shared.`;
  }
}

/** Occupations book: 10 fixed story stages + front cover + back
 * cover, each cover its OWN generated image (dedication/about
 * removed). Generated images = 12, credits ≈ $0.47. */
export const DREAM_STORY_PAGES = DREAM_STAGES.length; // 10
export const DREAM_BOOK_PAGES = DREAM_STORY_PAGES + 2; // + covers = 12
export const DREAM_BOOK_IMAGES = bookImageCount(DREAM_STORY_PAGES); // 12
export const dreamBookCostEstimate = (storyPages: number = DREAM_STORY_PAGES): StorybookCostEstimate =>
  storybookCostEstimate(storyPages);

/** Outfit state per stage: the dream-job outfit exists only from
 * the Dream Job stage (index 8); before that, school/everyday/
 * training clothes only — never the final uniform early. */
const DREAM_OUTFIT_STATES = [
  'school uniform with a navy backpack only — no job uniform or job outfit yet',
  'school uniform only — no job uniform or job outfit yet',
  'school uniform only — no job uniform or job outfit yet',
  'simple everyday home clothes only — no job uniform or job outfit yet',
  'school uniform only — no job uniform or job outfit yet',
  'black graduation gown and cap only — no job uniform or job outfit yet',
  'simple everyday study clothes only — no job uniform or job outfit yet',
  'plain trainee practice clothes only — not yet the final job outfit',
  'the final dream-job outfit, worn for the first time',
  'the exact same final dream-job outfit as the previous stage',
];

/** Realistic age-stage picture prompt; the uploaded photo is the
 * face reference. The picture must depict exactly the moment the
 * stage text describes. */
export function dreamStagePrompt(
  job: DreamJob,
  stageIndex: number,
  gender: DreamGender,
  childName: string = 'the child',
): string {
  const stage = DREAM_STAGES[stageIndex];
  const person = gender === 'boy' ? 'boy' : 'girl';
  const adult = gender === 'boy' ? 'man' : 'woman';
  const scenes = [
    `a ${stage.age}-year-old Indian school ${person} in a school uniform with a navy backpack, standing in a bright school corridor, dreaming of becoming a ${job.title}`,
    `an ${stage.age}-year-old Indian school ${person} in a school library reading a big book about becoming a ${job.title}`,
    `a ${stage.age}-year-old Indian school ${person} on a school stage receiving a first prize trophy, proud parents clapping, Indian flag behind`,
    `a ${stage.age}-year-old Indian ${person} studying ${job.study} late at night under a small lamp, books open on the desk`,
    `an ${stage.age}-year-old Indian ${person} in a school auditorium holding a school completion certificate, teachers and friends cheering`,
    `a ${stage.age}-year-old Indian young ${adult} in a black graduation gown and cap holding a degree certificate on a university campus`,
    `a ${stage.age}-year-old Indian young ${adult} preparing for ${job.exam} at a desk full of books on ${job.study}`,
    `a ${stage.age}-year-old Indian young ${adult} in training at ${job.training}, learning from a senior mentor`,
    `a proud ${stage.age}-year-old Indian ${job.title} wearing ${job.outfit}, standing ${job.place}, smiling at the camera`,
    `a kind ${stage.age}-year-old Indian ${job.title} wearing ${job.outfit}, visiting a school and inspiring young children, children smiling and listening`,
  ];
  const pageText = dreamStoryParagraph(job, stageIndex, childName, gender);
  return (
    `Colourful cartoon storybook illustration, story page ${stageIndex + 1} of ${DREAM_STORY_PAGES} (${stage.stage}, age ${stage.age}): ${scenes[stageIndex]}. ` +
    `TEXT-IMAGE MATCH: the text printed on this page says: "${pageText}" The picture must depict exactly that same moment — same place, same action, same people, same outfit state — nothing from an earlier or later stage. ` +
    `OUTFIT STATE: wearing ${DREAM_OUTFIT_STATES[stageIndex]}. The dress never changes while travelling, arriving, or entering/leaving a place. ` +
    `Only a ${job.title}'s own outfit and props may appear where the outfit state allows them — no other job's uniform, tools or emblem. ` +
    `The same person as the reference photo — the same ${gender === 'boy' ? 'boy, grown into a young man' : 'girl, grown into a young woman'} — face recognised and carried realistically and age-appropriately to age ${stage.age} (age progression: older than earlier stages, younger than later ones): ` +
    `same face, same hair, same skin tone, natural ageing. Modest, decent, professional. ` +
    `${FACE_LOCK} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} ` +
    `Big colourful scene filling the whole picture, character centred and fully visible, clear open sky or plain wall in the top quarter of the picture with nothing in it, warm light, portrait orientation, no text, no watermark.`
  );
}

/** Safe retry prompt for a stage (keeps outfit state + text match). */
export function dreamStageSafePrompt(
  job: DreamJob,
  stageIndex: number,
  gender: DreamGender,
  childName: string = 'the child',
): string {
  return dreamStagePrompt(job, stageIndex, gender, childName);
}

/** Front cover: its OWN generated image (never a stage picture).
 * Grown-up dream job achieved, title space clear at the top. */
export function dreamCoverPrompt(job: DreamJob, gender: DreamGender): string {
  const adult = gender === 'boy' ? 'man' : 'woman';
  return (
    `Colourful cartoon storybook FRONT COVER illustration (its own picture, not any story-stage scene): ` +
    `the same person as the reference photo grown to age 27, a proud Indian ${adult} ${job.title} wearing ${job.outfit}, ` +
    `in mid-action helping ${job.help} ${job.place}, seen slightly from below, bright morning sky behind, brave kind smile toward the viewer. ` +
    `Only a ${job.title}'s own outfit and props — no other job's uniform, tools or emblem. ` +
    `TITLE SPACE: the top third of the picture is clear open sky with nothing in it — no head, face, hands or objects in the top third; the whole character stays in the lower two-thirds so the book title can sit in the sky above. ` +
    `Same face, same hair, same skin tone as the reference photo, natural ageing to 27. Modest, decent, professional. ` +
    `${FACE_LOCK} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} ` +
    `Big colourful scene filling the picture, warm light, portrait orientation, no text, no watermark.`
  );
}

/** Back cover: its OWN generated image, a different scene and
 * composition from the front cover and every stage picture. */
export function dreamBackCoverPrompt(job: DreamJob, gender: DreamGender): string {
  const adult = gender === 'boy' ? 'man' : 'woman';
  return (
    `Colourful cartoon storybook BACK COVER illustration (its own picture, not the front cover and not any story-stage scene): ` +
    `the same person as the reference photo grown to age 28, a kind Indian ${adult} ${job.title} wearing the exact same outfit as the final stages (${job.outfit}), ` +
    `quiet wide composition, completely different from the front cover: early evening in a school garden, the ${job.title} standing small at the right side planting a young tree with happy school children, deep blue-pink sunset sky and warm lamps filling most of the picture, seen from a distance — no close-up, no mid-action pose, no from-below framing. ` +
    `Only a ${job.title}'s own outfit and props — no other job's uniform, tools or emblem. ` +
    `The lower part of the scene stays simple and uncluttered so back-cover words can sit below the illustration. ` +
    `Same face, same hair, same skin tone as the reference photo, natural ageing to 28. Modest, decent, professional. ` +
    `${FACE_LOCK} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} ` +
    `Big colourful scene filling the picture, warm light, portrait orientation, no text, no watermark.`
  );
}

/** LEGACY FALLBACK ONLY: books saved before covers got their own
 * generated images. Cover/back fall back to two DIFFERENT stage
 * pictures so old books still open; new books never use this. */
export const DREAM_BOOK_IMAGE_SLOTS = { cover: 8, back: 9 };

export function dreamBookTitle(job: DreamJob): string {
  return `Little Dreamer to ${job.title}`;
}

export function dreamBookSubtitle(job: DreamJob): string {
  return `From Grade 3 to ${job.title} — a dream storybook`;
}

export function dreamSlogan(job: DreamJob): string {
  return `A LITTLE DREAM TODAY.\nA LIFETIME OF ${job.motto} TOMORROW.`;
}

/** Closing-page line, shared by the reader and the PDF so spacing is identical. */
export function dreamClosingLine(job: DreamJob): string {
  return `Every great ${job.title.toLowerCase()} was once a little dreamer.`;
}

/**
 * Download file name from the child's entered name, exactly as the user
 * asked (15 Dec 2026): "Vijay" -> "Vijay story book.pdf".
 * Only characters that are unsafe in a file name are removed; the name
 * stays readable as entered.
 */
export function dreamBookFileName(childName: string): string {
  const safe = childName
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 60)
    .trim();
  return `${safe || 'Little Dreamer'} story book.pdf`;
}

// ------------------------------------------------------------------
// Occupation path options + typed story pages (user, 16 Dec 2026):
// Occupations work like Marvel/DC heroes. Just as heroes ask
// "How does the superhero get the power?", occupations ask
// "How does the child reach this job?" with 3-4 options specific
// to the CHOSEN job (Doctor options fit a doctor's journey),
// plus Random idea, plus a custom type box. One choice is
// mandatory, nothing preselected. The chosen path drives the
// story arc, and story pages are typed 5-15 like heroes (front
// cover + story + back cover, covers each their own picture).
// ------------------------------------------------------------------

export const RANDOM_JOB_PATH_ID = 'random';
export const CUSTOM_JOB_PATH_ID = 'custom';
export const JOB_PATH_IDEA_MAX = 160;

const BLOCKED_PATH_WORDS = /\b(kill|killing|blood|bloody|gun|guns|weapon|weapons|knife|death|dead|die|dying|hurt|hurting|scary|horror|ghost|monster|fight|fighting|war|bomb)\b/i;

/** Clean a user-typed path idea: one line, capped, kid-safe. */
export const sanitizeCustomJobPathIdea = (raw: string): string => {
  const cleaned = raw.replace(/[<>{}\[\]\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, JOB_PATH_IDEA_MAX).trim();
  if (!cleaned || BLOCKED_PATH_WORDS.test(cleaned)) return '';
  return cleaned;
};

export interface DreamPathOption {
  id: string;
  label: string;
  hint: string;
  /** Heading of the chapter where this path begins. */
  stepHeading: string;
  /** Story text for the path-beginning chapter. */
  stepText: (job: DreamJob, child: string, he: string, his: string, him: string) => string;
  /** Picture scene for the path-beginning chapter (normal dress). */
  stepScene: (job: DreamJob, person: string, age: number) => string;
  /** Story text for the later practising-the-path chapter. */
  practiceText: (job: DreamJob, child: string, he: string, his: string, him: string) => string;
  /** Picture scene for the practising chapter (normal dress). */
  practiceScene: (job: DreamJob, person: string, age: number) => string;
}

const firstSubject = (job: DreamJob): string => job.study.split(/,| and /)[0].trim();

/** Path options for ONE chosen occupation — never generic options
 * shared by every job: labels, hints, story text and scenes are
 * built from this job's own study subjects, spark, training,
 * workplace and who they help. */
export function dreamPathOptions(job: DreamJob): DreamPathOption[] {
  return [
    {
      id: 'study-hard',
      label: `Study ${firstSubject(job)} hard`,
      hint: `${job.title} path: study ${job.study} every day at school, then ${job.exam}.`,
      stepHeading: 'The Study Path',
      stepText: (j, child, he, his) =>
        `${child} chose the study path. Every morning before school, ${he} opened ${his} books and studied ${j.study} with a pencil, a notebook and a very big dream. "A ${j.title} must learn step by step," ${his} teacher said. ${child} nodded and wrote the goal on the first page: ${j.exam}.`,
      stepScene: (j, person, age) =>
        `a ${age}-year-old Indian school ${person} in a school uniform studying ${j.study} at a desk with open books and a notebook, morning light through the window, determined happy face`,
      practiceText: (j, child, _he, _his) =>
        `Years of studying ${j.study} made ${child} strong in every subject. ${child} revised notes, solved practice questions and helped friends understand hard lessons. Each page turned was one step closer to becoming a ${j.title}.`,
      practiceScene: (j, person, age) =>
        `a ${age}-year-old Indian young ${person} in simple everyday clothes revising ${j.study} notes and practice questions at a library table, helping a friend understand a lesson`,
    },
    {
      id: 'kind-mentor',
      label: `A kind ${job.title} mentor`,
      hint: `${job.title} path: a kind senior ${job.title} guides the child, step by step.`,
      stepHeading: 'The Kind Mentor',
      stepText: (j, child, _he, _his) =>
        `One day ${child} met a kind ${j.title} who smiled and said, "I was once a small dreamer like you." From that day, the mentor guided ${child} — what to study, how to practise, and how a true ${j.title} helps ${j.help} with honesty and a kind heart.`,
      stepScene: (j, person, age) =>
        `a ${age}-year-old Indian school ${person} in a school uniform listening with wonder to a kind senior ${j.title} mentor wearing ${j.outfit}, ${j.place}, warm encouraging moment`,
      practiceText: (j, child, _he, _his, _him) =>
        `${child}'s mentor set small tasks every week — reading about ${j.study}, watching real work from a safe place, and learning good habits. "Slow and steady," the mentor said. ${child} followed every lesson, and the dream grew clearer each year.`,
      practiceScene: (j, person, age) =>
        `a ${age}-year-old Indian young ${person} in simple everyday clothes learning beside a kind senior ${j.title} mentor, notebook in hand, watching and asking questions`,
    },
    {
      id: 'school-project',
      label: `A ${job.title} school project`,
      hint: `${job.title} path: a school project and competition about becoming a ${job.title} starts the journey.`,
      stepHeading: 'The School Project',
      stepText: (j, child, he, _his) =>
        `For the school project day, ${child} made a big project about becoming a ${j.title} — charts, pictures and everything ${he} had learned from ${j.spark}. Teachers and parents clapped, and ${child} won a prize. "This is only the beginning," ${he} whispered, holding the trophy tight.`,
      stepScene: (j, person, age) =>
        `a ${age}-year-old Indian school ${person} in a school uniform proudly showing a school project about becoming a ${j.title} at a school exhibition, charts and a model on the table, teachers clapping`,
      practiceText: (j, child, he, _his) =>
        `After the project prize, ${child} joined every competition and club connected to ${j.study}. Some days ${he} won, some days ${he} learned. Every project taught ${child} something new about the road to becoming a ${j.title}.`,
      practiceScene: (j, person, age) =>
        `a ${age}-year-old Indian young ${person} in simple everyday clothes presenting a bigger project on ${j.study} at a competition, judges and students watching with interest`,
    },
    {
      id: 'helping-practice',
      label: 'Practise by helping others',
      hint: `${job.title} path: practise kindness by helping ${job.help}, the way a ${job.title} does.`,
      stepHeading: 'Helping Hands',
      stepText: (j, child, he, _his) =>
        `${child} began practising the most important ${j.title} skill of all — helping. At school and in the neighbourhood, ${he} helped ${j.help} in small, kind ways, just as ${he} had seen while ${j.spark}. "A true ${j.title} helps first," ${child} said.`,
      stepScene: (j, person, age) =>
        `a ${age}-year-old Indian school ${person} in a school uniform kindly helping ${j.help} in a small everyday way, gentle smile, friends watching and learning`,
      practiceText: (j, child, _he, _his) =>
        `Year after year, ${child} kept helping and kept learning ${j.study} side by side. People began to say, "One day this child will become a wonderful ${j.title}." ${child} smiled — the helping hands were getting ready.`,
      practiceScene: (j, person, age) =>
        `a ${age}-year-old Indian young ${person} in simple everyday clothes volunteering and kindly helping ${j.help}, notebook of ${j.study} lessons tucked under one arm`,
    },
  ];
}

/** Build a full path from the user's own typed idea. */
export function customDreamPath(rawIdea: string): DreamPathOption | null {
  const idea = sanitizeCustomJobPathIdea(rawIdea);
  if (!idea) return null;
  const sentence = idea.charAt(0).toUpperCase() + idea.slice(1);
  return {
    id: CUSTOM_JOB_PATH_ID,
    label: 'My own idea',
    hint: `Your idea: ${idea}`,
    stepHeading: 'My Own Idea',
    stepText: (j, child, he, his) =>
      `${child} had an idea of ${his} own: ${sentence}. Step by step, in a kind and safe way, ${he} began the journey toward becoming a ${j.title} exactly as ${he} had imagined it.`,
    stepScene: (j, person, age) =>
      `a ${age}-year-old Indian school ${person} in a school uniform beginning a kind, safe journey toward becoming a ${j.title}: ${idea}, amazed happy expression`,
    practiceText: (j, child, he, _his) =>
      `Practising was harder than dreaming. ${child}'s own idea needed patience: ${sentence}. Some days were slow, but ${he} kept going, learning ${j.study} along the way, one brave step at a time.`,
    practiceScene: (j, person, age) =>
      `a ${age}-year-old Indian young ${person} in simple everyday clothes practising the journey toward becoming a ${j.title}: ${idea}, careful determined expression`,
  };
}

/** Random idea: pick one of this job's own path options. */
export const pickRandomDreamPath = (
  job: DreamJob,
  rng: () => number = Math.random,
): DreamPathOption => {
  const options = dreamPathOptions(job);
  return options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
};

/** What the form can pass as the chosen path. */
export type DreamPathSelection = string | DreamPathOption | null | undefined;

/** Resolve a selection to a real path option for this job.
 * Unknown/legacy ids fall back to the study path. */
export function resolveDreamPath(job: DreamJob, selection: DreamPathSelection): DreamPathOption {
  if (selection && typeof selection === 'object') return selection;
  const options = dreamPathOptions(job);
  return options.find((o) => o.id === selection) || options[0];
}

export interface DreamChapter {
  beat: string;
  stage: string;
  age: number;
  heading: string;
  /** 'normal' until the uniform is earned, then 'uniform' always. */
  outfit: 'normal' | 'uniform';
  outfitState: string;
  /** Legacy 10-stage index when this is an old saved book. */
  legacyIndex?: number;
  paragraph: (name: string, gender: DreamGender) => string;
  scene: (gender: DreamGender) => string;
}

interface BeatDef {
  beat: string;
  stage: string;
  age: number;
  heading: string;
  outfit: 'normal' | 'uniform';
  outfitState: string;
  /** Lower = kept first when the book is shorter. */
  keep: number;
  paragraph: (job: DreamJob, path: DreamPathOption, child: string, he: string, his: string, him: string, boyGirl: string) => string;
  scene: (job: DreamJob, path: DreamPathOption, person: string, adult: string, age: number) => string;
}

const NORMAL_SCHOOL = 'school uniform only — no job uniform or job outfit yet';
const NORMAL_EVERYDAY = 'simple everyday clothes only — no job uniform or job outfit yet';
const UNIFORM_FIRST = 'the final dream-job outfit, worn for the first time — earned after training';
const UNIFORM_SAME = 'the exact same final dream-job outfit as the uniform-ready page';

/** Full 15-beat arc: dream -> chosen path steps -> training ->
 * uniform ready (first time) -> helping people -> giving back.
 * Shorter books keep the mandatory beats (keep 0-4) and drop the
 * rest in order; the uniform never appears before it is earned. */
const DREAM_BEATS: BeatDef[] = [
  {
    beat: 'dream', stage: 'Grade 3', age: 9, heading: 'The Dream Begins', outfit: 'normal', outfitState: 'school uniform with a navy backpack only — no job uniform or job outfit yet', keep: 0,
    paragraph: (j, _p, child, _he, _his, _him, boyGirl) =>
      `In a small town in Tamil Nadu, a nine-year-old ${boyGirl} named ${child} walked into the school corridor with a navy backpack and a very big dream. ${child} loved ${j.spark}, and whispered, "One day, I will become a ${j.title}." The teacher smiled and said, "Then study well, and never give up." From that day, the dream had a name.`,
    scene: (j, _p, person, _a, age) =>
      `a ${age}-year-old Indian school ${person} in a school uniform with a navy backpack, standing in a bright school corridor, dreaming of becoming a ${j.title}`,
  },
  {
    beat: 'curious', stage: 'Grade 5', age: 11, heading: 'A Curious Mind', outfit: 'normal', outfitState: NORMAL_SCHOOL, keep: 6,
    paragraph: (j, _p, child, he, his) =>
      `At eleven, ${child} spent free time in the school library, reading everything about becoming a ${j.title}. ${child} learned that a ${j.title} helps ${j.help}. "I want to do that one day," ${he} wrote in ${his} diary, and underlined it twice.`,
    scene: (j, _p, person, _a, age) =>
      `an ${age}-year-old Indian school ${person} in a school library reading a big book about becoming a ${j.title}`,
  },
  {
    beat: 'path-step', stage: 'Grade 7', age: 13, heading: '', outfit: 'normal', outfitState: NORMAL_SCHOOL, keep: 1,
    paragraph: (j, p, child, he, his, him) => p.stepText(j, child, he, his, him),
    scene: (j, p, person, _a, age) => p.stepScene(j, person, age),
  },
  {
    beat: 'hard-work', stage: 'Grade 8', age: 14, heading: 'Hard Work Every Day', outfit: 'normal', outfitState: NORMAL_SCHOOL, keep: 8,
    paragraph: (j, _p, child, he, his, him) =>
      `At fourteen, ${child}'s hard work in ${j.study} brought ${him} to the school stage. In front of all ${his} friends, ${he} received the first prize while ${his} parents clapped with tears of joy. The principal said, "Discipline and honesty will take you far." ${child} held the trophy tight and promised — this is only the beginning.`,
    scene: (_j, _p, person, _a, age) =>
      `a ${age}-year-old Indian school ${person} on a school stage receiving a first prize trophy, proud parents clapping, Indian flag behind`,
  },
  {
    beat: 'tough-days', stage: 'Grade 10', age: 16, heading: 'When Days Were Tough', outfit: 'normal', outfitState: NORMAL_EVERYDAY, keep: 12,
    paragraph: (j, _p, child, he, his, him) =>
      `Class 10 was not easy. While others rested, ${child} studied ${j.study} late into the night under a small lamp. Some days ${he} felt tired, but ${he} remembered ${his} promise. "Dreams do not work unless you do," ${he} told ${him}self, and opened the books again.`,
    scene: (j, _p, person, _a, age) =>
      `a ${age}-year-old Indian ${person} studying ${j.study} late at night under a small lamp, books open on the desk`,
  },
  {
    beat: 'school-complete', stage: 'Grade 12', age: 18, heading: 'School Complete', outfit: 'normal', outfitState: NORMAL_SCHOOL, keep: 10,
    paragraph: (j, _p, child, _he, his, him) =>
      `At eighteen, ${child} stood in the school auditorium with a certificate in hand. Twelve years of school were complete. Teachers blessed ${him} and friends cheered. ${child} knew the road ahead was long — college first, then ${j.exam} — but ${his} heart was steady. The little dreamer was growing up.`,
    scene: (_j, _p, person, _a, age) =>
      `an ${age}-year-old Indian ${person} in a school auditorium holding a school completion certificate, teachers and friends cheering`,
  },
  {
    beat: 'degree', stage: 'College Graduation', age: 21, heading: 'A Degree Earned', outfit: 'normal', outfitState: 'black graduation gown and cap only — no job uniform or job outfit yet', keep: 11,
    paragraph: (j, _p, child, _he, his, him) =>
      `At twenty-one, wearing a black gown and cap, ${child} received a degree on the university campus. ${his === 'his' ? 'His' : 'Her'} mother hugged ${him} and said, "We are so proud." But ${child} knew a degree was only one step. The real mountain was still ahead — ${j.exam}.`,
    scene: (_j, _p, _person, adult, age) =>
      `a ${age}-year-old Indian young ${adult} in a black graduation gown and cap holding a degree certificate on a university campus`,
  },
  {
    beat: 'path-practice', stage: 'Practice Years', age: 22, heading: 'Practising the Path', outfit: 'normal', outfitState: NORMAL_EVERYDAY, keep: 9,
    paragraph: (j, p, child, he, his, him) => p.practiceText(j, child, he, his, him),
    scene: (j, p, person, _a, age) => p.practiceScene(j, person, age),
  },
  {
    beat: 'preparation', stage: 'Preparation', age: 24, heading: 'The Big Preparation', outfit: 'normal', outfitState: NORMAL_EVERYDAY, keep: 7,
    paragraph: (j, _p, child, he, his) =>
      `At twenty-four, ${child}'s room was full of books on ${j.study}. Day after day ${he} studied, revised and practised for ${j.exam}. Friends went out; ${he} stayed with the books. When the result came and ${his} name was on the list, ${child} cried with happiness. The dream was now within reach.`,
    scene: (j, _p, _person, adult, age) =>
      `a ${age}-year-old Indian young ${adult} preparing for ${j.exam} at a desk full of books on ${j.study}`,
  },
  {
    beat: 'training', stage: 'Trainee', age: 26, heading: 'Training Begins', outfit: 'normal', outfitState: 'plain trainee practice clothes only — not yet the final job outfit', keep: 2,
    paragraph: (j, _p, child, he, _his, him) =>
      `At twenty-six, ${child} began training at ${j.training}. Training was hard — early mornings, strict lessons and tough tests. But every day ${he} stood taller. The trainers taught ${him} that a true ${j.title} must be brave, honest and kind to ${j.help}.`,
    scene: (j, _p, _person, adult, age) =>
      `a ${age}-year-old Indian young ${adult} in plain trainee practice clothes in training at ${j.training}, learning from a senior mentor`,
  },
  {
    beat: 'uniform-ready', stage: 'Dream Job', age: 27, heading: 'The Dream Come True', outfit: 'uniform', outfitState: UNIFORM_FIRST, keep: 3,
    paragraph: (j, _p, child) =>
      `At twenty-seven, ${child} stood proudly ${j.place}, wearing ${j.outfit} for the very first time. The nine-year-old who once whispered a dream in a school corridor was now a ${j.title}, ready to help ${j.help}. The dream had come true — because ${child} never stopped believing.`,
    scene: (j, _p, _person, _a, age) =>
      `a proud ${age}-year-old Indian ${j.title} wearing ${j.outfit} for the first time, standing ${j.place}, smiling at the camera`,
  },
  {
    beat: 'helping', stage: 'Helping People', age: 27, heading: 'Helping People', outfit: 'uniform', outfitState: UNIFORM_SAME, keep: 5,
    paragraph: (j, _p, child, he, _his) =>
      `Now ${child} did the work ${he} had dreamed of since childhood — helping ${j.help} every single day. People smiled when they saw ${child} coming, because a true ${j.title} works with skill, honesty and a kind heart. This was the day the dream was for.`,
    scene: (j, _p, _person, _a, age) =>
      `a kind ${age}-year-old Indian ${j.title} wearing ${j.outfit}, in mid-action helping ${j.help} ${j.place}, grateful smiling faces around`,
  },
  {
    beat: 'giving-back', stage: 'Giving Back', age: 28, heading: 'Helping Others Dream', outfit: 'uniform', outfitState: UNIFORM_SAME, keep: 4,
    paragraph: (j, _p, child, _he, _his, _him, boyGirl) =>
      `At twenty-eight, ${child} went back to the same school corridor where the dream began, now as a ${j.title}. ${child} told the children, "Dream big, study well, and help others on your way." A little ${boyGirl} whispered, "One day, I will be like you." And ${child} smiled, because dreams grow best when they are shared.`,
    scene: (j, _p, _person, _a, age) =>
      `a kind ${age}-year-old Indian ${j.title} wearing ${j.outfit}, visiting a school and inspiring young children, children smiling and listening`,
  },
  {
    beat: 'mentor-now', stage: 'Guiding Others', age: 28, heading: 'Guiding Young Dreamers', outfit: 'uniform', outfitState: UNIFORM_SAME, keep: 13,
    paragraph: (j, _p, child, he, _his) =>
      `${child} began guiding young dreamers the way ${he} had once been guided — answering questions, sharing books on ${j.study}, and reminding every child that a ${j.title} is made by patience, practice and kindness.`,
    scene: (j, _p, _person, _a, age) =>
      `a kind ${age}-year-old Indian ${j.title} wearing ${j.outfit}, sitting with a small circle of school children sharing books and answering their questions in a school garden`,
  },
  {
    beat: 'celebration', stage: 'A Life of Service', age: 29, heading: 'A Life of Service', outfit: 'uniform', outfitState: UNIFORM_SAME, keep: 14,
    paragraph: (j, _p, child, _he, _his) =>
      `At twenty-nine, ${child} looked back at the long road — the school corridor, the books, the training, the first day in ${j.outfit}. Every step had been worth it. ${child} was a ${j.title}, helping ${j.help}, and the little dreamer inside still smiled every morning.`,
    scene: (j, _p, _person, _a, age) =>
      `a proud ${age}-year-old Indian ${j.title} wearing ${j.outfit}, standing ${j.place} at golden sunrise, looking toward a bright future, people helped smiling nearby`,
  },
];

const pronouns = (gender: DreamGender) => ({
  he: gender === 'boy' ? 'he' : 'she',
  him: gender === 'boy' ? 'him' : 'her',
  his: gender === 'boy' ? 'his' : 'her',
  boyGirl: gender === 'boy' ? 'boy' : 'girl',
  person: gender === 'boy' ? 'boy' : 'girl',
  adult: gender === 'boy' ? 'man' : 'woman',
});

/** Chapters for an occupations book: typed story pages (5-15),
 * driven by the chosen path. Legacy saved books (no path chosen,
 * 10 pages) keep the exact old 10 stages/text so they still open
 * matching their saved pictures. */
export function dreamChapters(
  job: DreamJob,
  pathSelection: DreamPathSelection,
  storyPages: number = DREAM_STORY_PAGES,
): DreamChapter[] {
  const pages = Math.min(15, Math.max(5, Math.round(storyPages) || DREAM_STORY_PAGES));
  if (!pathSelection && pages === DREAM_STORY_PAGES) {
    return DREAM_STAGES.map((stage, i) => ({
      beat: `legacy-${i}`,
      stage: stage.stage,
      age: stage.age,
      heading: stage.heading,
      outfit: i >= 8 ? 'uniform' as const : 'normal' as const,
      outfitState: DREAM_OUTFIT_STATES[i],
      legacyIndex: i,
      paragraph: (name, gender) => dreamStoryParagraph(job, i, name, gender),
      scene: () => '',
    }));
  }
  const path = resolveDreamPath(job, pathSelection);
  const chosen = [...DREAM_BEATS]
    .sort((a, b) => a.keep - b.keep)
    .slice(0, pages)
    .sort((a, b) => DREAM_BEATS.indexOf(a) - DREAM_BEATS.indexOf(b));
  return chosen.map((b) => ({
    beat: b.beat,
    stage: b.stage,
    age: b.age,
    heading: b.beat === 'path-step' ? path.stepHeading : b.heading,
    outfit: b.outfit,
    outfitState: b.outfitState,
    paragraph: (name, gender) => {
      const pr = pronouns(gender);
      return b.paragraph(job, path, name.trim() || 'our little dreamer', pr.he, pr.his, pr.him, pr.boyGirl);
    },
    scene: (gender) => {
      const pr = pronouns(gender);
      return b.scene(job, path, pr.person, pr.adult, b.age);
    },
  }));
}

/** Image prompt for one occupations chapter (typed pages + path).
 * Text scene = image scene; normal dress until the uniform is
 * earned, then the exact same uniform on every later page. */
export function dreamChapterPrompt(
  job: DreamJob,
  chapter: DreamChapter,
  index: number,
  total: number,
  gender: DreamGender,
  childName: string = 'the child',
): string {
  if (chapter.legacyIndex !== undefined) {
    return dreamStagePrompt(job, chapter.legacyIndex, gender, childName);
  }
  const pageText = chapter.paragraph(childName, gender);
  return (
    `Colourful cartoon storybook illustration, story page ${index + 1} of ${total} (${chapter.stage}, age ${chapter.age}): ${chapter.scene(gender)}. ` +
    `TEXT-IMAGE MATCH: the text printed on this page says: "${pageText}" The picture must depict exactly that same moment — same place, same action, same people, same outfit state — nothing from an earlier or later stage. ` +
    `OUTFIT STATE: wearing ${chapter.outfitState}. ${chapter.outfit === 'normal'
      ? 'The job uniform/outfit does not exist yet in this page — never show it early.'
      : 'This is the earned job outfit — the exact same outfit, colours and props on every uniform page.'} ` +
    `The dress never changes while travelling, arriving, or entering/leaving a place. ` +
    `Only a ${job.title}'s own outfit and props may appear where the outfit state allows them — no other job's uniform, tools or emblem. ` +
    `The same person as the reference photo, face recognised and carried realistically and age-appropriately to age ${chapter.age} (age progression: older than earlier stages, younger than later ones): ` +
    `same face, same hair, same skin tone, natural ageing. Modest, decent, professional. ` +
    `${FACE_LOCK} ${NO_BOX_RULE} ${STORYBOOK_SELF_CHECK} ` +
    `Big colourful scene filling the whole picture, character centred and fully visible, clear open sky or plain wall in the top quarter of the picture with nothing in it, warm light, portrait orientation, no text, no watermark.`
  );
}

/** Safe retry prompt for a chapter (keeps outfit state + text match). */
export function dreamChapterSafePrompt(
  job: DreamJob,
  chapter: DreamChapter,
  index: number,
  total: number,
  gender: DreamGender,
  childName: string = 'the child',
): string {
  return dreamChapterPrompt(job, chapter, index, total, gender, childName);
}

/** Occupations form validation (mandatory path + typed pages),
 * mirroring the hero power-idea validation. */
export function dreamFormErrors(f: {
  hasPhoto: boolean;
  pathChoice: string;
  customIdea: string;
  childName: string;
  storyPages: number;
}): string[] {
  const errors: string[] = [];
  if (!f.hasPhoto) errors.push('Add a photo of the child above.');
  if (!f.pathChoice) {
    errors.push('Choose how the child reaches this job — an option, Random idea, or your own idea.');
  } else if (f.pathChoice === CUSTOM_JOB_PATH_ID && !sanitizeCustomJobPathIdea(f.customIdea)) {
    errors.push('Type your own idea in the box (kind and safe words only).');
  }
  if (!Number.isInteger(f.storyPages) || f.storyPages < 5 || f.storyPages > 15) {
    errors.push('Type how many story pages you want (5 to 15).');
  }
  if (!f.childName.trim()) errors.push('Type the child’s name.');
  return errors;
}
