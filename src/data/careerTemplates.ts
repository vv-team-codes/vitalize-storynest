// Career storybook templates for US families (user, 13 Dec 2026:
// "Use ChatGPT API for story book creation for uploaded picture. Have 5
// templates. US region. Doctor, Police US, Armed force, Teacher, Fashion
// Designer").
//
// How a template is used:
//  - `brief` goes to the story service (ChatGPT API first), which writes a
//    fresh story for this child on this career theme every time.
//  - `outfit` is what the child wears in every picture (the photo's face,
//    hair and skin stay exactly as uploaded; only the clothes change).
//  - `look` sets the realistic, photographic scene style for the pictures.
//  - `fallback` is a hand-written 6-page story, used only when the story
//    service can't answer, so the book is never empty.
// "{name}" is replaced with the child's name ("our hero" if none given).
//
// Safety: no weapons, no real agency logos or insignia, no readable text
// on badges or patches, nothing frightening.

import type { HeroStoryPage } from './heroStories';

export type CareerId = 'doctor' | 'police' | 'armed-forces' | 'teacher' | 'fashion-designer';

export interface CareerTemplate {
  id: CareerId;
  /** Card label, e.g. "Doctor". */
  label: string;
  /** One line under the label. */
  tagline: string;
  /** Lucide icon name used on the card (see StartBox). */
  icon: 'stethoscope' | 'shield' | 'medal' | 'graduation-cap' | 'scissors';
  /** What the child wears on every page (original design, no logos). */
  outfit: string;
  /** Picture look: where it happens and how it is lit. */
  look: string;
  /** Theme brief for the story writer. */
  brief: string;
  /** "{name} the Doctor" — used for titles. */
  heroTitle: string;
  fallback: { title: string; pages: HeroStoryPage[] };
}

export const CAREER_TEMPLATES: CareerTemplate[] = [
  {
    id: 'doctor',
    label: 'Doctor',
    tagline: 'Caring for patients at a US children’s hospital',
    icon: 'stethoscope',
    outfit:
      'a child-size white doctor’s coat over light-blue scrubs, a stethoscope around the neck and a plain blank name badge clipped to the coat (no readable text, no hospital logos)',
    look: 'a bright, modern American children’s hospital with clean hallways, a colourful pediatric ward and friendly nurses',
    heroTitle: 'the Doctor',
    brief:
      '{name} spends one busy, happy day as a doctor at a children’s hospital in an American town. Morning rounds with a kind senior doctor and nurses, listening to a heartbeat with the stethoscope, helping a nervous little patient feel brave about a check-up, fixing a teddy bear’s “broken arm” with a pretend cast, a quick lunch with the team in the cafeteria, and a proud ending when a patient goes home healthy and waves goodbye. Values: kindness, listening, courage, teamwork. No needles close-up, no blood, nothing scary.',
    fallback: {
      title: 'Dr. {name} Saves the Day',
      pages: [
        {
          text: 'Good morning, Dr. {name}! Today is a big day at Maple Grove Children’s Hospital.',
          scene: '{name} walking through the sliding glass doors of a bright American children’s hospital in the morning, coat on, stethoscope around the neck, smiling; wide shot',
          motion: 'the doors slide open, {name} strides in confidently, camera tracks alongside',
        },
        {
          text: 'Dr. {name} joins the nurses for morning rounds and checks on every patient with a gentle smile.',
          scene: '{name} with two friendly nurses reviewing a tablet at a nurses’ station on a colourful pediatric ward; medium shot',
          motion: 'nurses point at the tablet, {name} nods and looks toward the rooms',
        },
        {
          text: 'Little Maya is worried about her check-up. “Want to hear your own heartbeat?” asks Dr. {name}.',
          scene: '{name} kneeling beside a small girl sitting on an exam bed, holding the stethoscope to her ear so she can listen, her mom smiling nearby; close-up',
          motion: 'the girl’s worried face turns into a big surprised smile',
        },
        {
          text: 'Next comes a very special patient: a teddy bear with a wobbly arm. Dr. {name} wraps it in a bright blue cast.',
          scene: '{name} carefully wrapping a teddy bear’s arm in a small blue cast at a play table while a boy watches excitedly; mid-shot',
          motion: '{name} finishes the wrap and lifts the bear, the boy claps',
        },
        {
          text: 'At lunch, the whole team laughs together in the cafeteria. Good doctors are good teammates.',
          scene: '{name} sharing lunch trays with doctors and nurses at a sunny hospital cafeteria table, everyone laughing; wide shot',
          motion: 'friendly laughter, a nurse passes an apple to {name}',
        },
        {
          text: 'At the end of the day, Maya goes home healthy and waves goodbye. Dr. {name} waves back, proud and happy.',
          scene: '{name} at the hospital entrance at golden sunset waving to a smiling girl leaving with her parents; wide shot',
          motion: 'everyone waves, the sun glows, camera slowly pulls back',
        },
      ],
    },
  },
  {
    id: 'police',
    label: 'Police Officer',
    tagline: 'Keeping an American hometown safe and friendly',
    icon: 'shield',
    outfit:
      'a child-size navy-blue police officer uniform with a navy peaked cap, a shiny silver star-shaped badge with no readable words, and a radio on the shoulder (no weapons, no real department patches or logos)',
    look: 'a friendly small American town with tree-lined streets, a brick police station, a park and an elementary school',
    heroTitle: 'the Police Officer',
    brief:
      '{name} spends one day as a friendly community police officer in an American hometown. Roll call at the station with a kind sergeant, helping children cross safely as a school crossing helper, finding a lost puppy and returning it to its owner, giving a fun bike-safety talk at a park, and a proud ending when the town says thank you. Values: helping, honesty, safety, community. Absolutely no weapons, no arrests, no chases, nothing scary.',
    fallback: {
      title: 'Officer {name} and the Lost Puppy',
      pages: [
        {
          text: 'Officer {name} buttons up the uniform and pins on the shiny badge. Time to help the town!',
          scene: '{name} in the uniform standing proudly in front of a red-brick small-town police station on a sunny morning; wide shot',
          motion: '{name} adjusts the cap and smiles, flag waves gently',
        },
        {
          text: 'First stop: the school crosswalk. Officer {name} helps every child cross the street safely.',
          scene: '{name} holding up a hand at a crosswalk beside a yellow school bus as smiling children cross; medium wide shot',
          motion: 'children walk across, {name} waves them on',
        },
        {
          text: 'Then a little boy runs up, sniffling. “My puppy Biscuit is lost!”',
          scene: '{name} kneeling to listen to a worried boy on a tree-lined sidewalk; close-up',
          motion: '{name} puts a kind hand on the boy’s shoulder and nods',
        },
        {
          text: 'Officer {name} looks high and low, and hears a tiny “woof” from behind the park slide.',
          scene: '{name} peeking behind a playground slide in a sunny park and finding a golden puppy wagging its tail; mid-shot',
          motion: 'the puppy bounds out, {name} laughs',
        },
        {
          text: 'Biscuit is home! The boy hugs his puppy, and his whole family says thank you.',
          scene: '{name} handing the happy puppy to the boy in front of a house with a porch, parents smiling; medium shot',
          motion: 'the boy hugs the puppy, parents clap',
        },
        {
          text: 'As the sun sets, Officer {name} smiles. Helping people is the best part of the job.',
          scene: '{name} waving goodbye beside a police car at sunset on a quiet main street; wide shot',
          motion: 'golden light, {name} salutes with a smile, camera rises',
        },
      ],
    },
  },
  {
    id: 'armed-forces',
    label: 'Armed Forces',
    tagline: 'Serving with honor, teamwork and courage',
    icon: 'medal',
    outfit:
      'a child-size US military-style camouflage field uniform with a matching cap and a small American flag patch on the shoulder (no weapons, no rank insignia, no unit or branch logos, no name tape text)',
    look: 'a sunny US military base with a parade field, flags, trucks and helicopters, plus a hometown welcome-home scene',
    heroTitle: 'the Service Member',
    brief:
      '{name} spends one day serving in the US Armed Forces. Morning flag-raising on base, teamwork training on an obstacle course, loading supplies onto a helicopter to help a town after a big storm (disaster relief), handing out water and blankets to grateful families, and a proud homecoming ending with family hugs and a thank-you to veterans. Values: honor, service, teamwork, courage, helping others. Absolutely no weapons, no combat, no fighting, nothing scary.',
    fallback: {
      title: '{name} Serves with Honor',
      pages: [
        {
          text: 'At sunrise on the base, {name} stands tall as the American flag goes up the pole.',
          scene: '{name} in uniform saluting beside other service members as the US flag rises at sunrise on a parade field; wide shot',
          motion: 'the flag rises and ripples, {name} holds a proud salute',
        },
        {
          text: 'Training time! {name} and the team climb, crawl and cheer each other on.',
          scene: '{name} climbing a cargo net on an obstacle course while teammates cheer; dynamic low-angle shot',
          motion: '{name} reaches the top and high-fives a teammate',
        },
        {
          text: 'A big storm has hit a nearby town. “Let’s help!” says {name}.',
          scene: '{name} carrying a box of supplies to a helicopter with the team, rotor blades still, clouds clearing; medium wide shot',
          motion: 'the team passes boxes hand to hand into the helicopter',
        },
        {
          text: 'In the town, {name} hands out water, food and warm blankets to families.',
          scene: '{name} giving a blanket to a smiling grandmother at a relief tent beside a town street, families in line; medium shot',
          motion: 'the grandmother hugs the blanket and smiles',
        },
        {
          text: 'A little girl gives {name} a drawing that says thank you without any words: a big red heart.',
          scene: '{name} kneeling to receive a child’s crayon drawing of a red heart, both smiling; close-up',
          motion: '{name} holds the drawing to the heart',
        },
        {
          text: 'Back home, {name}’s family runs for a big welcome-home hug. Serving others makes {name} proud.',
          scene: '{name} hugging family in front of a house with a small American flag on the porch at golden hour; wide shot',
          motion: 'family rushes in for a hug, camera circles slowly',
        },
      ],
    },
  },
  {
    id: 'teacher',
    label: 'Teacher',
    tagline: 'Leading a joyful class at an American school',
    icon: 'graduation-cap',
    outfit:
      'smart teacher clothes: a soft cardigan over a collared shirt, neat trousers or skirt, and a plain lanyard with a blank ID card (no readable text)',
    look: 'a cheerful American elementary school classroom with big windows, cubbies, a reading rug, a globe and a chalkboard',
    heroTitle: 'the Teacher',
    brief:
      '{name} spends one day as the teacher of a lively second-grade class at an American elementary school. Welcoming students at the door, a fun science experiment (a baking-soda volcano or growing bean plants), story time on the reading rug, helping a shy new student make a friend at recess, and a proud ending when the class gives their teacher a handmade card. Values: curiosity, patience, kindness, belonging.',
    fallback: {
      title: 'Teacher {name}’s Amazing Day',
      pages: [
        {
          text: '“Good morning, class!” Teacher {name} greets every student at the classroom door with a high-five.',
          scene: '{name} at a classroom doorway high-fiving smiling children with backpacks in a bright school hallway; medium shot',
          motion: 'children file in one by one, each high-fiving {name}',
        },
        {
          text: 'Science time! Teacher {name} mixes baking soda and vinegar, and the volcano bubbles over.',
          scene: '{name} at a table with a small paper volcano foaming over while excited kids in safety goggles lean in; mid-shot',
          motion: 'foam bubbles up, kids gasp and cheer',
        },
        {
          text: 'On the reading rug, everyone listens as Teacher {name} reads a story about a brave little owl.',
          scene: '{name} sitting in a reading chair holding a picture book open toward children on a colourful rug, sunlight through big windows; wide shot',
          motion: '{name} turns a page, children lean forward',
        },
        {
          text: 'At recess, Teacher {name} sees Sam, the new student, standing alone.',
          scene: '{name} kneeling beside a shy boy at the edge of a sunny playground, other kids playing behind; medium shot',
          motion: '{name} smiles and gestures toward the playing kids',
        },
        {
          text: 'With a little help, Sam joins a game of tag and makes a brand-new friend.',
          scene: 'Sam laughing and running with another child while {name} watches happily nearby on the playground; wide shot',
          motion: 'kids run and laugh, {name} gives a thumbs-up',
        },
        {
          text: 'At the end of the day, the class gives Teacher {name} a big handmade card. What a wonderful day!',
          scene: '{name} receiving a large colourful handmade card from the whole class gathered around in the classroom; wide shot',
          motion: 'the class cheers, {name} hugs the card',
        },
      ],
    },
  },
  {
    id: 'fashion-designer',
    label: 'Fashion Designer',
    tagline: 'Designing a collection for a New York runway',
    icon: 'scissors',
    outfit:
      'a stylish designer outfit: a tailored black blazer over a crisp white top, a yellow measuring tape draped around the neck and a pin cushion on the wrist (no brand logos)',
    look: 'a sunny New York City design studio with tall windows, dress forms, fabric rolls and sketches, then a glamorous runway show',
    heroTitle: 'the Fashion Designer',
    brief:
      '{name} spends one day as a fashion designer in a New York City studio, getting ready for a big runway show. Sketching an idea inspired by the city skyline, choosing colourful fabrics, measuring and pinning a dress on a dress form with a friendly team, a little problem (a torn hem) solved creatively at the last minute, and a proud ending walking out on the runway to applause. Values: creativity, hard work, teamwork, confidence. No brand names or logos.',
    fallback: {
      title: '{name} and the Big Runway Show',
      pages: [
        {
          text: 'In a sunny New York City studio, designer {name} sketches a brand-new idea.',
          scene: '{name} at a drafting table drawing colourful dress sketches, tall windows showing the city skyline behind; medium shot',
          motion: 'pencil moves quickly, {name} smiles at the sketch',
        },
        {
          text: '{name} picks the perfect fabrics: sky blue, sunset orange and sparkling silver.',
          scene: '{name} holding up a roll of bright fabric in front of shelves full of colourful fabric rolls; mid-shot',
          motion: 'fabric unrolls and shimmers in the light',
        },
        {
          text: 'With the team, {name} measures, cuts and pins the dress on the dress form.',
          scene: '{name} pinning fabric on a dress form with two smiling assistants, measuring tape around the neck; medium shot',
          motion: '{name} steps back to admire the dress, team nods',
        },
        {
          text: 'Oh no! Just before the show, a hem tears. {name} thinks fast and adds a silver ribbon.',
          scene: '{name} backstage quickly sewing a silver ribbon onto a dress hem while a model waits calmly; close-up',
          motion: 'needle and thread flash, the ribbon sparkles',
        },
        {
          text: 'The lights come up, the music plays, and the models walk the runway in {name}’s designs.',
          scene: 'models walking a bright runway in colourful dresses while an audience watches, {name} peeking happily from backstage; wide shot',
          motion: 'models glide down the runway, cameras flash softly',
        },
        {
          text: 'Then {name} walks out to take a bow. The whole room cheers. Dreams come true with hard work!',
          scene: '{name} walking down the runway waving as the audience stands and applauds; wide shot',
          motion: 'applause, {name} takes a bow, confetti drifts down',
        },
      ],
    },
  },
];

export function findCareer(id: string | undefined | null): CareerTemplate | undefined {
  return CAREER_TEMPLATES.find((c) => c.id === id);
}

/** Replace "{name}" with the child's name. */
export function fillCareerText(text: string, name: string): string {
  return text.replace(/\{name\}/g, name || 'our hero');
}
