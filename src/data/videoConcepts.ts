// Ready-made video concepts (user, 10 Dec 2026): upload a picture,
// pick an idea, and a complete story script is prepared for free —
// beginning, problem, action, rescue and a happy ending, with a
// spoken dialogue line in every part. No paid credits are used to
// prepare the script; cost is only for image/video generation.
export interface ConceptBeat { action: string; dialogue: string; }
export interface VideoConcept {
  id: string; emoji: string; title: string; summary: string;
  beats: ConceptBeat[]; // 6 beats = 30s; scaled for 60/90s
}
export const VIDEO_CONCEPTS: VideoConcept[] = [
  { id:'bus-rescue', emoji:'🚌', title:'The Runaway School Bus',
    summary:'Hero spots a school bus rolling downhill, flies in, stops it safely and the children cheer — a full rescue story.',
    beats:[
      {action:'The young hero stands on a sunny city street in his hero suit, hears children shouting for help and looks up in alarm',dialogue:'Oh no — the school bus! I am coming!'},
      {action:'He runs then leaps into the air and flies fast over the street toward the rolling bus, hero suit exactly unchanged',dialogue:'Hold on, everyone! Stay in your seats!'},
      {action:'He lands in front of the bus, plants his feet and pushes gently against it as it slows down',dialogue:'Almost there... I will not let you fall!'},
      {action:'The bus stops safely at the kerb; he opens the door and helps the smiling children step down one by one',dialogue:'You are safe now. One by one, carefully.'},
      {action:'The children hug him and the driver shakes his hand while neighbours clap',dialogue:'Thank you, hero! You saved us!'},
      {action:'He waves, takes off into the golden sky over the happy street as everyone cheers below',dialogue:'Being kind is my superpower. See you soon!'},
    ]},
  { id:'kitten-roof', emoji:'🐱', title:'Kitten on the Rooftop',
    summary:'A kitten is stuck high on a roof; hero climbs/flys up, calms it, brings it down to its owner.',
    beats:[
      {action:'The hero hears a tiny meow, looks up and sees a kitten trembling on a high rooftop',dialogue:'I hear you, little one. Do not move!'},
      {action:'He flies up slowly and lands softly on the roof tiles beside the kitten',dialogue:'Easy... I am your friend.'},
      {action:'He kneels, holds out his hand and the kitten walks into his arms',dialogue:'That is it. You are safe with me.'},
      {action:'Holding the kitten gently, he floats down past the windows to the street',dialogue:'Hold tight, we are going home.'},
      {action:'He gives the kitten to its crying owner, who hugs it and smiles through tears',dialogue:'Here she is — safe and sound!'},
      {action:'Hero and owner wave as the kitten purrs; he rises into the sky smiling',dialogue:'Every little life matters. Bye for now!'},
    ]},
  { id:'kite-park', emoji:'🪁', title:'The Lost Kite',
    summary:'Wind steals a child’s kite over the park; hero chases it through the sky and returns it.',
    beats:[
      {action:'In a green park a little girl cries as her red kite breaks free and soars away; the hero kneels beside her',dialogue:'Do not cry — I will catch your kite!'},
      {action:'He launches into the sky chasing the kite between the clouds',dialogue:'Come back, kite! She needs you!'},
      {action:'The kite dives toward a tall tree; he swoops under it and catches the string',dialogue:'Got you! Just in time!'},
      {action:'He glides down in a big happy loop over the park holding the kite',dialogue:'Look below — I have it!'},
      {action:'He lands and returns the kite; the girl hugs him and they fly it together',dialogue:'Hold tight this time, hero style!'},
      {action:'Children cheer as hero and girl fly the kite high; he waves and soars away',dialogue:'Teamwork makes the wind our friend!'},
    ]},
  { id:'grandma-market', emoji:'🛍️', title:'Helping Grandma',
    summary:'Grandma’s shopping bags split in the market; hero gathers everything, carries her home and earns a blessing.',
    beats:[
      {action:'In a busy market an old grandma’s bag splits and oranges roll everywhere; the hero rushes to her',dialogue:'Grandma, wait! Let me help you!'},
      {action:'He zooms around catching every rolling orange before it is squashed',dialogue:'One, two, three — none left behind!'},
      {action:'He lifts all her heavy bags easily and walks beside her, chatting',dialogue:'You carry the flowers, I will carry the rest.'},
      {action:'They cross the street together; he stops traffic with a raised hand so she crosses safely',dialogue:'Slow and safe, Grandma. I am right here.'},
      {action:'At her door she gives him a sweet and pats his cheek lovingly',dialogue:'You are a good boy, my little hero.'},
      {action:'He waves goodbye and flies over the market rooftops smiling',dialogue:'Helping elders is hero work too!'},
    ]},
  { id:'rain-school', emoji:'🌧️', title:'Rainy Day Rescue',
    summary:'Sudden rain floods the school path; hero carries children across one by one to dry ground.',
    beats:[
      {action:'Dark clouds burst over the school; children huddle as water floods the path and the hero arrives',dialogue:'Do not worry, I will get you across!'},
      {action:'He lifts the first small child onto his shoulders and wades through the water',dialogue:'Hold my hands — splash, splash!'},
      {action:'He flies the next two children over the puddles, all laughing',dialogue:'Air hero express, coming through!'},
      {action:'He pushes a fallen branch aside so the teacher can walk through safely',dialogue:'Path clear, teacher! This way!'},
      {action:'All children safe under the shelter, they cheer and shake the rain off like puppies',dialogue:'Everyone dry? Everyone happy?'},
      {action:'Sun breaks through; a rainbow appears as he waves and flies toward it',dialogue:'After every rain, a rainbow! Bye!'},
    ]},
  { id:'lost-puppy', emoji:'🐶', title:'The Lost Puppy',
    summary:'Hero follows paw prints through the town, finds a lost puppy and reunites it with its family.',
    beats:[
      {action:'A boy shows the hero an empty leash, crying; hero spots muddy paw prints on the pavement',dialogue:'Paw prints! Follow me, we will find him!'},
      {action:'He follows the prints past shops, asking people and pointing ahead',dialogue:'Has anyone seen a little puppy?'},
      {action:'He hears whimpering from behind crates in an alley and kneels down',dialogue:'There you are! Come here, buddy.'},
      {action:'The puppy jumps into his arms licking his face as he laughs',dialogue:'Okay, okay! I missed you too!'},
      {action:'He carries the puppy back; the boy hugs them both, overjoyed',dialogue:'Family together again!'},
      {action:'Hero waves as boy and puppy run home; he takes off into the sunset',dialogue:'Best friends always find each other!'},
    ]},
  { id:'fire-helpers', emoji:'🚒', title:'Helping the Firefighters',
    summary:'A small kitchen fire frightens a family; hero guides them out and helps firefighters with water.',
    beats:[
      {action:'Smoke rises from a house window; a family calls from the balcony and the hero flies toward them',dialogue:'Stay calm! Help is here!'},
      {action:'He lands on the balcony and guides the family down the stairs safely',dialogue:'Follow me, one step at a time.'},
      {action:'Outside, he carries a heavy water hose to the firefighters',dialogue:'Here is the water, team!'},
      {action:'Together they spray the window until the smoke fades and steam rises',dialogue:'We did it — fire is out!'},
      {action:'The family hugs him; a firefighter gives him a proud salute',dialogue:'You were brave and kind. Thank you!'},
      {action:'He waves to everyone and soars over the safe, quiet street',dialogue:'Heroes work together. Stay safe!'},
    ]},
  { id:'birthday-surprise', emoji:'🎂', title:'The Birthday Surprise',
    summary:'A birthday cake is about to fall; hero saves it, then delivers balloons to make the party perfect.',
    beats:[
      {action:'At a garden party a tall birthday cake wobbles on a table; the hero dives in to steady it',dialogue:'Whoa! Not on my watch, cake!'},
      {action:'He balances the cake with one hand while children gasp then cheer',dialogue:'Safe! Every candle still standing!'},
      {action:'Wind blows the balloons away; he flies up catching them one by one',dialogue:'Balloons, come back to the party!'},
      {action:'He ties the balloons to the chairs and helps hang the banner',dialogue:'Now it looks like a real celebration!'},
      {action:'Everyone sings as the birthday girl blows out the candles; he claps loudest',dialogue:'Happy birthday! Make a big wish!'},
      {action:'He waves goodbye over the happy garden and flies into the evening sky',dialogue:'Best party ever. See you soon!'},
    ]},
  { id:'night-kitten-return', emoji:'🌙', title:'Kitten Rescue at Night',
    summary:'At night hero hears a kitten on a rooftop, rescues it gently and returns it to the waiting child.',
    beats:[
      {action:'Under moonlight the hero hears a kitten crying on a rooftop and looks up',dialogue:'I hear you, little kitten. I am coming!'},
      {action:'The hero flies/glides up through the night air and lands softly beside the kitten',dialogue:'Easy now. You are safe with me.'},
      {action:'The hero kneels, the kitten climbs into warm arms, and they look over the quiet town',dialogue:'Hold tight. Let us find your home.'},
      {action:'Carrying the kitten carefully, the hero travels over rooftops toward a lit window where a child waits',dialogue:'There is your family, little one.'},
      {action:'The hero gives the kitten to the child, who hugs it with happy tears',dialogue:'Here she is — safe and sound!'},
      {action:'Child and kitten wave as the hero rises into the starry sky',dialogue:'Good night. Kindness always finds the way!'},
    ]},
  { id:'bridge-rescue', emoji:'🌉', title:'The Wobbly Bridge',
    summary:'A small bridge wobbles as children cross; hero holds it steady and guides everyone across.',
    beats:[
      {action:'Children freeze on a wobbly footbridge over a stream as the hero arrives',dialogue:'Stay still, everyone. I have got this!'},
      {action:'The hero flies under the bridge and holds it steady with strong arms',dialogue:'Walk slowly. The bridge is safe now.'},
      {action:'One by one the children cross while the hero encourages them',dialogue:'Brave steps! Almost across!'},
      {action:'A toddler slips; the hero catches the child gently in mid-air',dialogue:'Got you! No falling today.'},
      {action:'Everyone reaches the grassy bank and cheers around the hero',dialogue:'We made it — together!'},
      {action:'The hero waves and soars over the sparkling stream',dialogue:'Courage grows when friends help. Bye!'},
    ]},
  { id:'rooftop-swing-rescue', emoji:'🕸️', title:'Rooftop Swing Rescue',
    summary:'Hero swings between buildings to rescue a stranded window cleaner and a trapped cat.',
    beats:[
      {action:'High on a building a window cleaner platform tilts; the hero spots it from a rooftop',dialogue:'Hold on! I am swinging to you!'},
      {action:'The hero shoots a shining web-line and swings in a huge arc between buildings',dialogue:'Here I come — do not look down!'},
      {action:'The hero steadies the platform and helps the worker climb to a safe balcony',dialogue:'Step here. You are safe now.'},
      {action:'A cat meows from a ledge below; the hero lowers on a web-line and scoops it up',dialogue:'Your turn, little climber.'},
      {action:'On the street the worker and cat owner thank the hero while people clap',dialogue:'Thank you, hero!'},
      {action:'The hero swings away over the city waving',dialogue:'See you on the rooftops!'},
    ]},
  { id:'armor-lights', emoji:'💡', title:'City Lights Rescue',
    summary:'Armor hero fixes a blackout, rescues families on a Ferris wheel and relights the city.',
    beats:[
      {action:'City lights go out and a Ferris wheel stops; the armor hero powers up',dialogue:'Lights out? Not for long!'},
      {action:'Jet boots flare as the hero zooms over the dark city',dialogue:'Hold on, everyone. Help is flying in!'},
      {action:'The hero repairs the broken power cable with a glowing armor tool',dialogue:'One clever fix... and power returns!'},
      {action:'Ferris wheel lights sparkle on; the hero helps families step down safely',dialogue:'One family at a time, carefully.'},
      {action:'The whole city glows and crowds cheer below the hero',dialogue:'You brought back the light!'},
      {action:'The hero rockets into the evening sky leaving a light trail',dialogue:'Bright ideas save the day!'},
    ]},
  { id:'night-lantern', emoji:'🏮', title:'Lost Lantern at Night',
    summary:'Night hero glides through moonlight, finds a lost child and lantern, and walks them home.',
    beats:[
      {action:'On a moonlit rooftop the night hero hears a child calling in the park below',dialogue:'I hear you. Stay where you are.'},
      {action:'The hero glides down silently and lands beside the frightened child',dialogue:'Do not worry. I will help you.'},
      {action:'Together they follow fireflies through the dark park searching for the lost lantern',dialogue:'Follow the little lights with me.'},
      {action:'By the pond they find the glowing lantern; the child smiles with relief',dialogue:'There it is! Now we can see the path.'},
      {action:'Lantern in hand, the hero walks the child to a warm lit front door',dialogue:'Home safe. Your family is waiting.'},
      {action:'Family hugs the child as the hero waves and vanishes into moonlight',dialogue:'Good night, brave one.'},
    ]},

];

export type HeroId = 'superman' | 'spider-man' | 'iron-man' | 'batman';
// Ideas specific to the chosen hero (user flow, 10 Dec 2026).
const HERO_CONCEPT_IDS: Record<HeroId, string[]> = {
  superman: ['bus-rescue', 'night-kitten-return', 'bridge-rescue', 'grandma-market', 'kitten-roof'],
  'spider-man': ['rooftop-swing-rescue', 'kite-park', 'kitten-roof', 'rain-school', 'lost-puppy'],
  'iron-man': ['armor-lights', 'fire-helpers', 'birthday-surprise', 'bridge-rescue', 'bus-rescue'],
  batman: ['night-lantern', 'night-kitten-return', 'lost-puppy', 'kitten-roof', 'rain-school'],
};
export function conceptsForHero(heroId: HeroId | undefined): VideoConcept[] {
  if (!heroId) return VIDEO_CONCEPTS;
  const ids = HERO_CONCEPT_IDS[heroId];
  return ids.map((id) => VIDEO_CONCEPTS.find((c) => c.id === id)).filter((c): c is VideoConcept => !!c);
}

// Full prompt/script text that fills the prompt box on idea click.
export function conceptPrompt(c: VideoConcept, opts?: { heroLabel?: string; costume?: string; bodyLine?: string }): string {
  const lines = c.beats.map((b, i) => `Part ${i + 1}: ${b.action}. The hero says aloud: "${b.dialogue}"`).join('\n');
  const hero = opts?.heroLabel || 'the chosen hero';
  const costume = opts?.costume || 'the chosen hero outfit';
  const body = opts?.bodyLine || 'body proportions matching the person in the uploaded photo';
  return `${c.title} — a complete short story with a beginning, a problem, heroic action and a happy ending. The hero is the exact person in the uploaded photo dressed as ${hero}: exactly the same face shape, eyes, nose, head, hair, skin tone and age at ANY angle (front, side profile, three-quarter view, turned head) — recognisably the same person in every part, never a different or generic face, with ${body}, wearing ${costume}. The same face, body, outfit and colours stay locked throughout every part — never a different person, shirt or colour. Use pronouns matching the recognised person. The hero speaks every line aloud with clear lip movement.\n${lines}`;
}

// Scale 6 beats to any clip count (30s=6, 60s=12, 90s=18) by
// splitting beats with continuation actions, keeping dialogue.
export function conceptScenes(c: VideoConcept, count: number): ConceptBeat[] {
  if (count <= c.beats.length) return c.beats.slice(0, count);
  const out: ConceptBeat[] = [];
  const per = Math.ceil(count / c.beats.length);
  for (const b of c.beats) {
    out.push(b);
    for (let k = 1; k < per && out.length < count; k++) {
      out.push({ action: `Continuing directly from the previous moment: ${b.action.charAt(0).toLowerCase()}${b.action.slice(1)}, the action flows on naturally`, dialogue: b.dialogue });
    }
    if (out.length >= count) break;
  }
  return out.slice(0, count);
}
