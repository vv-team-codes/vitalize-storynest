// Cinematic Hero Storybook (user, 18 Dec 2026: "combine all and do a
// best one ... when user uploads the picture, generate their kid as a
// superhero, story generated and printed as an HD storybook.
// Expression should be good according to the situation. It should be
// cinematic. Keep all the code at backend.").
//
// BACKEND / CODE ONLY: no page or component imports this file. The
// pipeline (src/engines/heroStorybookPipeline.ts) and the CLI
// (scripts/hero-storybook.mjs) use it.
//
// What it combines:
//  - the superhero ORIGIN arc from the hybrid superhero templates
//    (src/data/hybridStory.ts: normal day -> discovery -> power
//    awakens -> learning -> first mission), with the suit appearing
//    only after the transformation;
//  - the Skyguard Squad RESCUE missions (src/data/rescueSquadTemplates.ts:
//    flood, thunderstorm, fire, earthquake, blizzard, tornado,
//    volcano) as the big second act;
//  - optionally, a suit from the existing superhero list
//    (src/data/superheroes.ts) instead of the original suit.
//
// Every page carries explicit ACTING notes (facial expression and
// body language for that exact moment), a camera shot and a light
// setup, so pictures read like frames from a live-action family
// superhero film, not a cartoon.
//
// Default heroes are ORIGINAL (no Marvel / DC names, suits or logos)
// so the book can be printed and sold safely. A licensed-character
// suit can still be chosen with `suitHeroId`, at the owner's risk.

import { RESCUE_SQUAD, RESCUE_TEMPLATES, findRescueTemplate, type RescueId, type RescueTemplate } from './rescueSquadTemplates';
import { SUPERHEROES, heroCostume, heroProp, type HeroGender } from './superheroes';

export type OutfitPhase = 'everyday' | 'transforming' | 'suit';

export interface HeroBookPage {
  /** 1-based story page number (covers are separate). */
  number: number;
  act: 'origin' | 'mission' | 'epilogue';
  heading: string;
  /** Narration printed under the picture. */
  narration: string;
  /** One spoken line, printed as dialogue. */
  dialogue: string;
  /** What happens in the frame (who, where, action). */
  scene: string;
  /** Facial expression + body language for this exact moment. */
  acting: string;
  /** Camera: shot size, angle, lens feel. */
  camera: string;
  /** Lighting and colour for the moment. */
  light: string;
  outfit: OutfitPhase;
  /** Short motion line, reusable for animated films. */
  motion: string;
}

export interface HeroBookPlan {
  missionId: RescueId;
  childName: string;
  gender: HeroGender;
  age: number;
  heroTitle: string;
  title: string;
  subtitle: string;
  power: string;
  suit: string;
  suitIsOriginal: boolean;
  missionLook: string;
  cover: { scene: string; acting: string; camera: string; light: string };
  back: { scene: string; acting: string; camera: string; light: string; blurb: string };
  pages: HeroBookPage[];
}

export interface HeroBookOptions {
  childName: string;
  gender?: HeroGender;
  /** Child's age in years, as in the photo (default 7). */
  age?: number;
  missionId?: RescueId;
  /** Optional id from SUPERHEROES to wear that suit instead of the original one. */
  suitHeroId?: string;
}

/** Acting + an extra narration sentence for each of the six mission
 * pages of every rescue template, written for that exact moment. */
interface MissionBeat { acting: string; extra: string; dialogue: string; camera: string; light: string;
  /** Replaces the rescue template scene when the image model refuses it. */
  scene?: string }

const MISSION_BEATS: Record<RescueId, MissionBeat[]> = {
  flood: [
    { acting: 'focused and serious, brows drawn together, eyes fixed on the glowing map, jaw set with quiet determination, one hand already pulling on a silver glove', extra: 'There was no time to be scared. People were waiting.', dialogue: '"Squad, we fly in thirty seconds!"', camera: 'medium shot, slow push-in, glowing map in the foreground', light: 'red alert lights pulsing over cool blue hologram light' },
    { acting: 'fierce excitement, eyes narrowed against the rain, lips pressed tight, hair and cape whipping back, body stretched like an arrow', extra: 'Rain stung like tiny needles, but the hero flew faster.', dialogue: '"Hold on, Riverbend, we are coming!"', camera: 'dynamic aerial tracking shot from slightly below and in front', light: 'stormy grey sky with shafts of silver light, wet reflections' },
    { acting: 'strong focused effort: brows furrowed in concentration, jaw set, eyes bright with teal light reflections, arms steady and powerful, raindrops on the cheeks', extra: 'It was the heaviest thing the hero had ever held, but the wall did not break.', dialogue: '"Not... one... more... house!"', scene: '{name} standing firmly on a rooftop above a flooded street, both hands raised, a shimmering curtain of teal light calmly holding the river water back from the houses, neighbours waving safely from upper windows', camera: 'epic low-angle medium-wide shot, the hero\'s face clear and recognisable in the foreground, the giant water wall towering behind', light: 'teal glow from the water wall lighting the face from the front, dark storm behind' },
    { acting: 'gentle and reassuring, soft kind eyes, a calm warm smile meant to comfort the scared family, one hand held out steady', extra: 'The little girl stopped crying when she saw that smile.', dialogue: '"You are safe now. I have got you."', camera: 'medium two-shot at eye level, family and hero together', light: 'soft breaking daylight, warm rim light on wet hair' },
    { acting: 'pure delight and relief, a big open-mouthed laugh, eyes crinkled, leaning forward with both arms reaching for the dog and kitten', extra: 'Even heroes laugh out loud when a tiny kitten says thank you.', dialogue: '"Comet, you are the best rescuer ever!"', camera: 'close-medium shot near water level', light: 'warm sun peeking through clouds, sparkling water droplets' },
    { acting: 'proud and beaming, chest lifted, chin up, a wide tired-but-happy smile, eyes shining as the town cheers', extra: 'The flood was gone, and in its place shone a rainbow made for heroes.', dialogue: '"We did it together, Squad!"', camera: 'grand wide heroic shot, camera rising', light: 'golden hour sunlight and a bright rainbow, clean fresh air' },
  ],
  thunderstorm: [
    { acting: 'alert and brave, eyes wide and searching the dark sky, mouth set firm, cape snapping in the wind, standing tall against the storm', extra: 'The city was dark, but the hero was not afraid of the dark.', dialogue: '"Bolt, find everyone who is in trouble!"', camera: 'wide shot from behind and to the side, skyline ahead', light: 'purple lightning flashes against a black-blue sky, rooftop puddles reflecting' },
    { acting: 'determined, leaning into the wind, eyes locked on the cable car, a brave tight-lipped half smile', extra: 'The wind howled, but the hero leapt anyway.', dialogue: '"I can reach them. Watch me!"', camera: 'dynamic action shot, hero launching toward camera', light: 'rain lit by lightning, cold blue night tones' },
    { acting: 'fierce concentration, brows down, eyes bright and steady, both arms braced behind the shield, hair standing up with static', extra: 'The lightning crackled and fizzed, then disappeared into the shield like water into a sponge.', dialogue: '"Not today, lightning!"', camera: 'close-medium shot, shield and face sharing the frame', light: 'blinding white-violet lightning bloom on the shield, rim light on the face' },
    { acting: 'calm and caring, soft focused eyes, a small encouraging smile toward the passengers, body steady and careful', extra: 'Slowly, gently, the cable car floated down like a feather.', dialogue: '"Nice and easy. Almost there."', camera: 'side tracking shot as the cable car descends', light: 'cool rain light with warm cabin glow from inside the car' },
    { acting: 'hopeful and focused, eyes on the dark hospital windows, lips parted in anticipation, glowing hands outstretched', extra: 'One window lit up, then ten, then a hundred.', dialogue: '"Power up, hospital!"', camera: 'over-the-shoulder shot toward the hospital', light: 'teal energy arcs, windows flickering warm yellow' },
    { acting: 'quiet joyful pride, a soft wide smile, eyes reflecting the city lights, relaxed shoulders after a long night', extra: 'High on the tower, the Squad watched the city wake up glowing.', dialogue: '"Goodnight, city. You are safe."', camera: 'wide shot from behind the team, city skyline glowing', light: 'clear starry sky, warm city lights below' },
  ],
  fire: [
    { acting: 'worried but brave, brows raised with concern, eyes scanning the orange smoke, fists closing with resolve', extra: 'Somewhere in that smoke, people and animals needed help.', dialogue: '"How many people are still inside the forest?"', camera: 'medium shot with the fire chief, smoke column behind', light: 'orange smoky sky, hazy backlight' },
    { acting: 'bold and fearless, a loud battle-cry shout with mouth open, eyes bright, arm pointing forward to lead the team', extra: 'The team moved as one, fast and fearless.', dialogue: '"Skyguard Squad, let\'s go!"', camera: 'low-angle running/flying action shot, team behind the hero', light: 'warm orange glow on one side, cool blue sky on the other' },
    { acting: 'deep calm focus, cheeks puffed as the hero blows, eyes narrowed and steady, hands framing the frost-wind', extra: 'Where the frost-wind touched, flames turned to harmless steam.', dialogue: '"Cool it down... cool it all down."', camera: 'side profile medium-wide shot, blue wind meeting orange flames', light: 'icy blue light meeting fire light across the face' },
    { acting: 'gentle and protective, warm soft smile, kneeling to the children\'s height, holding a small hand', extra: 'Every camper was counted, and every camper was safe.', dialogue: '"Hold my hand, we are going to the meadow."', camera: 'eye-level medium shot among the children', light: 'clean meadow daylight, smoke far behind' },
    { acting: 'tender wonder, eyes soft and shining, a quiet amazed smile, one hand on the heart as the deer family walks free', extra: 'Comet wagged so hard the whole vest wiggled.', dialogue: '"Good job, Comet. You found them!"', camera: 'medium-wide shot at the forest edge', light: 'shafts of sunlight through thinning smoke' },
    { acting: 'joyful and proud, a huge grin, arm raised for a high five, eyes sparkling with rain on the face', extra: 'Rain fell softly on the forest, and the forest seemed to say thank you.', dialogue: '"High five, everybody!"', camera: 'medium group shot with firefighters', light: 'gentle rain with sunlight breaking through' },
  ],
  earthquake: [
    { acting: 'startled then steady, wide alert eyes, body balanced low, one hand thrown out to sense the shaking', extra: 'Cars rocked and the bridge groaned like a giant waking up.', dialogue: '"The bridge! Everyone, hold on!"', camera: 'wide shot of the shaking bridge, hero in the foreground', light: 'dusty midday light, debris in the air' },
    { acting: 'enormous effort, teeth clenched, veins of glowing light along the arms, eyes squeezed half shut, feet planted firm', extra: 'The heavy steel trembled, but the hero did not let go.', dialogue: '"Drive to safety! I have got it!"', camera: 'heroic low-angle shot from the road surface', light: 'teal energy glow on the hands, dusty golden sunlight' },
    { acting: 'calm and powerful, eyes closed for a breath then opening bright, a peaceful serious face, palm pressed to the ground', extra: 'A ring of light spread out across the city, and the shaking stopped.', dialogue: '"Be still... be still now."', camera: 'top-down wide shot showing the ring of light spreading', light: 'teal shockwave light rolling over streets' },
    { acting: 'strong and reassuring, a brave smile despite the weight, shoulders straining, eyes on the children', extra: 'The children walked out in a neat line, holding their favourite books.', dialogue: '"Walk slowly, I am holding it up!"', camera: 'medium-wide shot through the library doorway', light: 'dusty sunbeams through the broken roof' },
    { acting: 'hopeful holding breath, then a huge relieved smile, kneeling with arms open toward the little boy', extra: 'The little boy was dusty but smiling, and holding a toy dinosaur.', dialogue: '"There you are, buddy. You are safe!"', camera: 'close-medium shot at child level', light: 'soft warm afternoon light' },
    { acting: 'proud and humble, a warm grateful smile, waving to the crowd, eyes a little teary with happiness', extra: 'The city would be rebuilt, stronger than before.', dialogue: '"We are all heroes today."', camera: 'wide celebration shot, crowd and rescue workers', light: 'golden late-afternoon sun' },
  ],
  blizzard: [
    { acting: 'concerned and focused, eyes squinting into the blowing snow, breath visible, brows knitted', extra: 'The passengers inside were getting colder every minute.', dialogue: '"The train is stuck. Let\'s get them moving!"', camera: 'wide shot of the snowy mountain and the little red train', light: 'cold white-blue blizzard light' },
    { acting: 'steady determination, eyes glowing warm gold, lips pressed in concentration, arms spread as warmth pours out', extra: 'Snow melted into little streams and the track shone again.', dialogue: '"Clear the way!"', camera: 'medium-wide shot ahead of the train', light: 'golden glow cutting through blue snow' },
    { acting: 'warm kind smile, gentle eyes, head tilted toward a shivering grandmother, hands glowing softly', extra: 'Cold fingers became warm fingers, and frowns became smiles.', dialogue: '"Is that better? Warm and cosy?"', camera: 'interior medium shot inside the train carriage', light: 'cosy amber glow inside, blue windows outside' },
    { acting: 'worried and alert, eyes searching the white slope, lips parted, leaning forward behind Comet', extra: 'The snow hid every footprint, but not from Comet\'s nose.', dialogue: '"Find them, Comet. Find them!"', camera: 'low tracking shot behind Comet in deep snow', light: 'flat grey storm light with swirling snow' },
    { acting: 'bright, hopeful and brave, eyes wide with relief, a big encouraging smile, arms raised high glowing like a lantern', extra: 'One by one, the skiers followed the light home.', dialogue: '"Follow my light! This way!"', camera: 'wide shot, hero glowing above the dark slope', light: 'strong warm lighthouse beam in a blue night' },
    { acting: 'cosy happiness, rosy cheeks, a sleepy contented smile, holding a mug of cocoa with both hands', extra: 'Outside, the snow fell gently now, soft as a lullaby.', dialogue: '"Best hot cocoa ever!"', camera: 'warm interior medium shot by a fireplace window', light: 'firelight amber with soft snow outside' },
  ],
  tornado: [
    { acting: 'shocked then brave, eyes widening at the twister, mouth open in a gasp, quickly turning serious', extra: 'Music stopped. Everyone looked up at the dark spinning sky.', dialogue: '"Twister! Everyone, stay calm!"', camera: 'wide shot of the fair with the tornado on the horizon', light: 'green-grey storm sky over colourful fair lights' },
    { acting: 'fearless thrill, fists forward, eyes locked upward, a determined grin while blasting off', extra: 'The hero shot up so fast that the wind went whoosh.', dialogue: '"Bolt, get everyone to the shelter!"', camera: 'low-angle shot as the hero rockets up past camera', light: 'dramatic backlight from a gap in the clouds' },
    { acting: 'total focus, eyes sharp, teeth set, then a flash of relief as the catch lands, arms wrapped firmly around the car', extra: 'Inside, two children went from scared to "Wow!" in one second.', dialogue: '"Gotcha! You are okay!"', camera: 'mid-air medium action shot, Ferris wheel behind', light: 'swirling stormy light, fair lights blurred below' },
    { acting: 'laughing out loud, eyes crinkled with fun, hands on knees watching Comet herd the animals', extra: 'Even the goats seemed to think it was a game.', dialogue: '"Go, Comet, go!"', camera: 'wide playful shot across the farmyard', light: 'windy late-day light, dust and straw in the air' },
    { acting: 'super-focused and fierce, face streaked by wind, eyes bright, body a blur of motion with a confident smile', extra: 'Around and around, faster than ever, until the twister gave up.', dialogue: '"Spin the other way!"', camera: 'swirling wide shot with motion streaks', light: 'teal motion trails against dark clouds' },
    { acting: 'happy and proud, a wide grin, arms open wide to the cheering crowd, windswept hair', extra: 'And the Ferris wheel turned again, slow and happy.', dialogue: '"Who wants cotton candy?"', camera: 'wide celebration shot at the fair at sunset', light: 'warm sunset glow and twinkling fair lights' },
  ],
  volcano: [
    { acting: 'alarmed but brave, eyes wide on the smoking volcano, brows lifted, quickly squaring the shoulders', extra: 'Smoke curled from the mountain like a dragon waking up.', dialogue: '"Squad, the island needs us!"', camera: 'wide establishing shot of the island and volcano', light: 'smoky orange sky over turquoise sea' },
    { acting: 'intense determination, teeth gritted, eyes blazing teal, both hands thrust forward, hair blown back by heat', extra: 'Hiss! The glowing lava cooled into grey stone.', dialogue: '"Stop right there, lava!"', camera: 'low-angle wide shot, lava river in front', light: 'hot orange glow below, cool teal light from the hands' },
    { acting: 'warm and encouraging, a kind smile, helping a grandmother step onto the ferry, eyes checking everyone is aboard', extra: 'Not one family was left behind.', dialogue: '"Everyone aboard, one at a time!"', camera: 'medium shot at the harbour dock', light: 'hazy sunset light on the water' },
    { acting: 'tender delight, a soft surprised laugh, eyes wide and gentle, holding out a hand for the little parrot', extra: 'The parrot hopped onto the hero\'s shoulder and would not leave.', dialogue: '"Hello, little friend. Want a ride?"', camera: 'close-medium shot under palm trees', light: 'green jungle light with warm smoky haze' },
    { acting: 'mighty effort, every muscle tense, brows furrowed, a strong shout, eyes bright with teal light', extra: 'The lava slid into the sea with a giant cloud of steam.', dialogue: '"Into the sea you go!"', camera: 'epic wide shot of the stone wall guiding lava to the ocean', light: 'huge steam cloud lit orange and teal' },
    { acting: 'joyful and proud, beaming smile, parrot on the shoulder, arm around Comet, eyes shining', extra: 'The island danced, and the parrot danced too.', dialogue: '"Coral Island is safe!"', camera: 'wide celebration shot on the beach', light: 'golden sunset, calm sea' },
  ],
};

const MISSION_HEADINGS: Record<RescueId, string[]> = {
  flood: ['The Alarm', 'Into the Storm', 'The Wall of Water', 'Rooftop Rescue', 'A Tiny Survivor', 'Rainbow Over Riverbend'],
  thunderstorm: ['Night of Lightning', 'The Leap', 'The Storm Shield', 'Gently Down', 'Lights On', 'The City Glows'],
  fire: ['Smoke on the Horizon', 'Squad, Go!', 'The Frost-Wind', 'Camp Rescue', 'Forest Friends', 'The Gentle Rain'],
  earthquake: ['The Rumble', 'Holding the Bridge', 'Be Still', 'The Library Roof', 'Safe and Sound', 'Stronger Together'],
  blizzard: ['The Stuck Train', 'A Golden Path', 'Warm Hearts', 'Lost on the Slope', 'The Living Lighthouse', 'Cocoa and Stars'],
  tornado: ['Twister!', 'Blast Off', 'The Big Catch', 'Farmyard Hero', 'Spin It Back', 'The Fair Lights Up'],
  volcano: ['The Mountain Wakes', 'Stone From Fire', 'All Aboard', 'The Little Parrot', 'Into the Sea', 'Island Safe'],
};

const fill = (s: string, name: string) => s.replace(/\{name\}/g, name);

/** Resolve the hero suit: original Skyguard suit by default, or an
 * existing superhero suit when `suitHeroId` names one. */
export function resolveSuit(gender: HeroGender, suitHeroId?: string): { suit: string; original: boolean } {
  const hero = suitHeroId ? SUPERHEROES.find((h) => h.id === suitHeroId) : undefined;
  if (!hero) return { suit: RESCUE_SQUAD.suit, original: true };
  return { suit: `${heroCostume(hero, gender)}; prop: ${heroProp(hero, gender)}; face fully visible`, original: false };
}

export const HERO_BOOK_MISSIONS: { id: RescueId; label: string; heroTitle: string }[] =
  RESCUE_TEMPLATES.map((t) => ({ id: t.id, label: t.label, heroTitle: t.heroTitle }));

/** Origin act (5 pages) — suit appears only on page 3. */
function originPages(t: RescueTemplate, n: string): HeroBookPage[] {
  return [
    {
      number: 1, act: 'origin', outfit: 'everyday',
      heading: 'Just an Ordinary Day',
      narration: `${n} was the kind of kid who always noticed when someone needed help: a heavy shopping bag, a lost ball, a puppy that could not find its way home. On this quiet golden evening, ${n} was helping the neighbours, just like always. Nobody knew the sky was about to change everything.`,
      dialogue: '"Let me carry that for you!"',
      scene: `${n} in everyday clothes on a friendly neighbourhood street at golden hour, happily carrying a shopping bag for an elderly neighbour, children playing in the background, a faint teal shooting star in the sky`,
      acting: 'relaxed and warm, a natural easy smile, kind bright eyes looking at the neighbour, shoulders loose, mid-step with a little bounce',
      camera: 'medium-wide shot at eye level, 35mm lens feel, shallow depth of field',
      light: 'warm golden-hour sunlight, long soft shadows, gentle lens flare',
      motion: `${n} walks beside the neighbour carrying the bag, then glances up at a streak of light`,
    },
    {
      number: 2, act: 'origin', outfit: 'everyday',
      heading: 'The Falling Star',
      narration: `That night, a streak of teal light crashed softly into the park. ${n} crept closer, heart thumping. In the grass lay a crystal, glowing and humming, as if it had been waiting for the right person.`,
      dialogue: '"Whoa... it is glowing!"',
      scene: `${n} kneeling in the grass of a quiet park at night, leaning toward a small glowing teal crystal in a tiny smoking crater, fireflies and tall trees around`,
      acting: 'awe and wonder: eyes very wide with teal light reflected in them, eyebrows raised high, mouth slightly open, one hand reaching out slowly and carefully',
      camera: 'intimate close-up, slightly low angle from the crystal\'s side, background softly blurred',
      light: 'the crystal\'s teal glow lighting the face from below, deep blue night, soft bokeh',
      motion: 'the crystal pulses, the child reaches out slowly, light grows brighter',
    },
    {
      number: 3, act: 'origin', outfit: 'transforming',
      heading: 'The Power Awakens',
      narration: `The moment ${n} touched it, light wrapped around like a hug made of stars. Ribbons of teal shimmered into a brand-new suit, and a strange warm power rushed through every finger: ${n} ${t.power}. The crystal had chosen a kind heart.`,
      dialogue: '"What is happening to me?!"',
      scene: `${n} lifted slightly off the ground in the night park, arms spread, as swirling ribbons of teal light wrap the body and form the hero suit, half everyday clothes and half suit, leaves and sparks spinning around`,
      acting: 'astonished delight: a gasp turning into a huge grin, eyes wide and sparkling, eyebrows up, hair lifted by an energy wind, fingers spread in amazement',
      camera: 'dramatic low-angle wide shot, energy vortex filling the frame',
      light: 'brilliant teal energy light from all around, rim light, glowing particles',
      motion: 'light ribbons spiral up the body, the suit forms piece by piece, the child rises',
    },
    {
      number: 4, act: 'origin', outfit: 'suit',
      heading: 'Learning to Be a Hero',
      narration: `Powers are not easy. At sunrise ${n} practised in the empty field, wobbling, tumbling into the hay, and laughing every time. Then two strangers appeared: a silver robot named Bolt and a golden rescue dog named Comet. "We have been looking for you," said Bolt.`,
      dialogue: '"Okay... one more try!"',
      scene: `${n} in the hero suit practising powers in a misty farm field at sunrise, a little off balance with hay flying, Bolt the friendly silver rescue robot and Comet the golden retriever rescue dog in an orange vest arriving in the background`,
      acting: 'determined concentration with a playful edge: biting the lower lip, eyes narrowed in focus, a small grin escaping, arms out for balance',
      camera: 'medium-wide shot, three-quarter angle, sunrise behind',
      light: 'soft misty sunrise, warm backlight, glowing dust in the air',
      motion: 'the child wobbles, tumbles into hay, laughs, then rises steadily',
    },
    {
      number: 5, act: 'origin', outfit: 'suit',
      heading: 'Welcome to the Skyguard Squad',
      narration: `Bolt and Comet led ${n} to Skyguard Tower, high on a hill above the city. "The crystal chooses only one leader," Bolt beeped. "From today, you are ${t.heroTitle.replace(/^the /, 'The ')}." ${n} looked out over the city lights and made a promise.`,
      dialogue: '"I will protect everyone. I promise."',
      scene: `${n} in the hero suit standing on the rooftop landing pad of ${RESCUE_SQUAD.base}, Bolt the silver robot and Comet the rescue dog at each side, the whole city below at dusk`,
      acting: 'proud and moved: standing tall with chin lifted, eyes shining with emotion, a small serious smile, one hand on the glowing chest light',
      camera: 'heroic low-angle medium-wide shot, city skyline behind',
      light: 'blue-hour dusk sky, warm city lights below, teal rim light from the chest light',
      motion: 'camera circles slowly around the team as the city lights twinkle on',
    },
  ];
}

/** Mission act (6 pages) from the rescue template + acting notes. */
function missionPages(t: RescueTemplate, n: string): HeroBookPage[] {
  const beats = MISSION_BEATS[t.id];
  const heads = MISSION_HEADINGS[t.id];
  return t.fallback.pages.slice(0, 6).map((p, i) => ({
    number: 6 + i,
    act: 'mission' as const,
    outfit: 'suit' as const,
    heading: heads[i],
    narration: `${fill(p.text, n)} ${beats[i].extra}`,
    dialogue: beats[i].dialogue,
    // Flood page 3 scene was refused twice by the image model's safety
    // system (18 Dec 2026 test), so its beat carries a calmer scene.
    scene: fill(beats[i].scene || p.scene, n),
    acting: beats[i].acting,
    camera: beats[i].camera,
    light: beats[i].light,
    motion: fill(p.motion, n),
  }));
}

function epiloguePage(t: RescueTemplate, n: string, number: number): HeroBookPage {
  return {
    number, act: 'epilogue', outfit: 'everyday',
    heading: 'The Hero Next Door',
    narration: `That night, back home in everyday clothes, ${n} looked up at the stars. Nobody at school would know. But under the t-shirt, a little teal light glowed softly, like a heartbeat. Being ${t.heroTitle} was not about the suit. It was about a kind heart that always shows up.`,
    dialogue: '"Whenever someone needs help... I will be there."',
    scene: `${n} in everyday clothes sitting by an open bedroom window at night looking at the stars, a faint teal glow under the shirt on the chest, Comet the rescue dog curled up asleep nearby, city lights far away`,
    acting: 'quiet contentment: a soft sleepy smile, peaceful half-lidded eyes looking up at the sky, chin resting on folded arms',
    camera: 'gentle medium shot from inside the room, window framing the stars',
    light: 'cool moonlight with a soft teal glow from the chest, warm bedside lamp',
    motion: 'the chest light pulses softly, a shooting star crosses the sky',
  };
}

/** Plan the whole cinematic book: cover + 12 story pages + back cover. */
export function planHeroBook(opts: HeroBookOptions): HeroBookPlan {
  const t = findRescueTemplate(opts.missionId || 'flood') || RESCUE_TEMPLATES[0];
  const name = (opts.childName || '').trim().replace(/[^\x20-\x7E]/g, '') || 'Our Hero';
  const gender: HeroGender = opts.gender === 'girl' ? 'girl' : 'boy';
  const age = Math.min(14, Math.max(2, Math.round(opts.age || 7)));
  const { suit, original } = resolveSuit(gender, opts.suitHeroId);
  const pages = [...originPages(t, name), ...missionPages(t, name)];
  pages.push(epiloguePage(t, name, pages.length + 1));
  const heroTitleCap = t.heroTitle.replace(/^the /, 'The ');
  return {
    missionId: t.id,
    childName: name,
    gender,
    age,
    heroTitle: t.heroTitle,
    title: `${name}: ${heroTitleCap}`,
    subtitle: `A Skyguard Squad Adventure - ${t.label}`,
    power: t.power,
    suit,
    suitIsOriginal: original,
    missionLook: t.look,
    cover: {
      scene: `${name} in the hero suit as the hero of a movie poster, hovering above ${t.look}, Bolt the silver rescue robot and Comet the golden retriever rescue dog in an orange vest at the sides, powers glowing teal`,
      acting: 'confident heroic look straight into the lens, a determined half smile, brave bright eyes, chin slightly raised',
      camera: 'hero key-art composition, low angle, hero centred in the upper two thirds, full body or three-quarter body',
      light: 'epic backlight with volumetric rays, teal and amber movie-poster grade',
    },
    back: {
      scene: `${name} in the hero suit seen from behind three-quarter, sitting on the edge of the Skyguard Tower roof at sunset with Bolt and Comet, looking over the peaceful city`,
      acting: 'peaceful and proud, a soft smile in profile, relaxed shoulders, cape moving in the breeze',
      camera: 'wide calm shot from behind and to the side',
      light: 'warm sunset with long rays, calm sky',
      blurb: `When a glowing star falls from the sky, ${name} discovers a power to protect everyone. Now ${name} leads the Skyguard Squad with Bolt the robot and Comet the rescue dog, on a mission no one will ever forget. Every hero starts as a kid with a kind heart.`,
    },
    pages,
  };
}
