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
      {action:'He runs then leaps into the air and flies fast over the street toward the rolling bus, cape-free suit exactly unchanged',dialogue:'Hold on, everyone! Stay in your seats!'},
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
];

// Full prompt/script text that fills the prompt box on idea click.
export function conceptPrompt(c: VideoConcept): string {
  const lines = c.beats.map((b, i) => `Part ${i + 1}: ${b.action}. The hero says aloud: "${b.dialogue}"`).join('\n');
  return `${c.title} — a complete short story with a beginning, a problem, heroic action and a happy ending. The hero is the person in the uploaded photo: exactly the same face, dressed in the hero outfit from the photo (or a superhero suit if the photo has none), same outfit and colours throughout, speaking every line with clear lip movement.\n${lines}`;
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
