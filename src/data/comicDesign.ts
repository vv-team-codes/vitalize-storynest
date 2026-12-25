// Comic design (user reference 18 Dec 2026 17:04 IST: Sky
// Guardian 9-page comic + PDF). Realistic photo panels in a
// comic layout: yellow chapter banner, yellow narration box,
// white speech bubble with dialogue, black PAGE tag, dynamic
// inset sub-panels. Text is NEVER baked into the generated
// image (garbled text risk); the PDF adds every word natively
// over image-only realistic panels, so the final page matches
// the reference look with crisp, correct text.

// MASTER SYSTEM PROMPT (user, 18 Dec 2026 17:28 IST, Sky
// Guardian reference): next-generation comic generator rules
// encoded below and ordered in every generation prompt + PDF.
export const MASTER_FACE_IDENTITY =
  'FACE IDENTITY - HIGHEST PRIORITY: the family-provided reference photo is the primary and permanent facial identity reference. ' +
  'Same recognisable face every panel: face shape, eyes, eyebrows, nose, lips, ears, skin tone, hairstyle. Never a generic face, never changed proportions or identity.';
// No-garland rule (25 Dec 2026): generated pictures kept adding a
// flower garland/maala around the neck - banned in every prompt.
export const NO_GARLAND_RULE =
  'NO GARLAND: absolutely no garland, no maala, no flower necklace or flower chain around the neck of the hero or any person or animal - neck and chest stay clear of flowers in every panel/scene.';
export const OCCUPATION_LOGIC_RULE =
  'OCCUPATION LOGIC: people/animals/places must logically fit the job/story - Doctor treats HUMAN patients only in hospital/clinic, NEVER animal patients; Veterinarian treats animal patients in animal hospital; Teacher teaches human students in school; Police/Firefighter help/protect the public; Chef cooks for human guests; Farmer works fields/crops (farm animals only on farm). Animals appear ONLY where logically fitting (named in story, fantasy talking-animal world, farm/vet/nature) - never as illogical patient/client/student, never inside hospital/school/office scenes unless story names them.';
export const MASTER_EXPRESSIONS =
  'NATURAL EXPRESSIONS: expression MUST change with the story moment, clearly readable - happiness/laughing, excitement wide eyes, surprise raised brows open mouth, wide-eyed concerned look, determined frown furrowed brows intense eyes, focused determination, emotional shining eyes, strained effort/concentration, confident subtle smile, calling out bravely. Never the same neutral expression twice; identity same, expression changes.';
export const MASTER_STORY_ENGINE =
  'STORY ENGINE: original storyline for this book/genre - opening, discovery, central conflict (original gentle villain/challenge for heroes), climax, satisfying ending, original title/characters, never a repeated storyline.';
export const MASTER_VISUAL =
  'VISUAL STYLE: cartoonistic animation illustration like the reference storybook, hand-painted kids animated-film art, NOT semi-realistic/photorealistic/anime/chibi/flat cheap cartoon; rich lush magical backgrounds, people/animals only where logically fitting for the job/story (Doctor=HUMAN patients only, never animal patients; Veterinarian=animal patients); same child face/outfit every page. ' + OCCUPATION_LOGIC_RULE + ' ' + NO_GARLAND_RULE;
export const MASTER_PANELS =
  'PANEL DESIGN (user reference PDF 25 Dec 2026): each story page is ONE full-bleed rich illustration filling the frame (1-3 panels maximum: one large main scene, at most two small inset panels), NOT a 4-6 panel grid, no duplicate face, no collage. Speech bubbles at the TOP of the illustration: white rounded-rectangle bubbles, thin black border, words come out from the respective people - every bubble tail points to the exact person speaking. NO banner, NO narration box, NO title, NO page number, NO POWER percentage inside the image - chapter title and narration are printed natively in the cream strip below the picture. Cartoonistic animation illustration, NOT semi-realistic/photorealistic/anime/chibi; lush magical background, people/animals only where logically fitting, same face/outfit. ' + OCCUPATION_LOGIC_RULE + ' ' + NO_GARLAND_RULE;

export const COMIC_PAGE = { w: 595.28, h: 841.89 } as const; // A4 PORTRAIT (24 Dec 2026, sir: design not good - landscape wasted half the page around a portrait comic image; reference page is portrait)

/** Composition ordered in every generated panel so the native
 * overlays sit like the reference: main scene large, 1-2 inset
 * sub-panels (reaction close view / detail), calmer top strip
 * and corners for banner / narration / speech bubble. */
export const COMIC_COMPOSITION =
  'COMIC PAGE COMPOSITION (reference PDF): ONE full-bleed rich illustration filling the whole frame, 1-3 panels maximum - one large main scene with at most two small inset panels, no panel grid, no white gutters. ' +
  'cartoonistic animation illustration people and animals together, NOT semi-realistic, NOT photorealistic, NOT anime, NOT chibi, NOT flat cheap cartoon. Rich lush magical background. Same child face and same outfit every page, no duplicate face, no collage. ' +
  'Speech bubbles at the TOP in calmer sky/scene space: white rounded-rectangle bubbles with thin black borders, words coming out from the respective people - each bubble tail points clearly to the exact speaker. NO banner, NO narration box, NO title, NO page number, NO POWER percentage in the image; render ONLY the exact quoted bubble text given, large readable English, no other words, no gibberish. ' + NO_GARLAND_RULE;

/** Cap a dialogue line to a short readable bubble (max 12 words). */
export function shortBubbleDialogue(text: string, maxWords = 12): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  return words.slice(0, maxWords).join(' ');
}

const DIALOGUE_BY_EMOTION: Record<string, string> = {
  'Wonder': 'Wow... one day, that will be me!',
  'Curious Discovery': 'Wow! What is this...?',
  'Hopeful Beginning': 'I am ready. Let us begin!',
  'Hopeful Courage': 'I can do this. One step at a time!',
  'Focused Study': 'Just a few more tries... almost there!',
  'Surprised Discovery': 'Wow! What is happening?!',
  'Amazed Wonder': 'This is amazing!',
  'Determined Training': 'Again! I will get it right!',
  'Trying with Patience': 'One more try... I can do it!',
  'Small Mistake, Big Lesson': 'Oops! Okay, now I know.',
  'Proud Achievement': 'Yes! I did it!',
  'Tired but Focused': 'Steady... keep going.',
  'Hopeful New Beginning': 'A new beginning. I am ready!',
  'Serious and Caring': 'Do not worry. I am here to help.',
  'Surprised by a Challenge': 'I cannot just watch. I have to help!',
  'Determined Helping': 'Hold on, everyone. Help is here!',
  'Brave Protection': 'Stay behind me. I will keep you safe!',
  'Relief and Joy': 'We did it... everyone is safe!',
  'Joy of Victory': 'Yes! We did it!',
  'Grateful Heart': 'Thank you... for believing in me.',
  'Warm Giving Back': 'Your dream can come true too!',
  'Determined Anger': 'I will not let you stop us!',
  'Excited Shout': 'LOOK OUT! I am coming!',
  'Concentration': 'Focus... focus... almost there!',
  'Happiness': 'Ha ha! This is the best day!',
  'Teary Moved': 'Thank you... I will never forget this.',
  'Worried Concern': 'Oh no... I have to think fast!',
  'Confidence': 'I am ready. Watch me!',
};

/** Speech-bubble line for a panel: scene-matched, short enough
 * for a bubble, varied by emotion (reference expressions). */
export function comicDialogue(emotionLabel?: string, kind: 'cover' | 'chapter' | 'back' = 'chapter'): string {
  if (kind === 'cover') return 'This is my story. Are you ready?';
  if (kind === 'back') return 'This is just the beginning... and I am ready!';
  return DIALOGUE_BY_EMOTION[emotionLabel || ''] || 'I can do this!';
}

/** Yellow narration box text: first complete sentences of the
 * chapter paragraph, short like the reference (never cut
 * mid-sentence). */
export function comicNarration(paragraph: string, maxWords = 30): string {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  const sentences = clean.match(/[^.!?]+[.!?]+["']?/g)?.map((s) => s.trim()) || [clean];
  const kept: string[] = [];
  let words = 0;
  for (const s of sentences) {
    const n = s.split(/\s+/).length;
    if (kept.length && words + n > maxWords) break;
    kept.push(s); words += n;
    if (words >= maxWords) break;
  }
  return kept.join(' ');
}

/** Yellow banner line, reference style: "1. A CURIOUS BOY". */
export function comicBanner(chapterNumber: number, title: string): string {
  // Reference cream-strip chapter head: "1. The Golden Gate".
  return `${chapterNumber}. ${title.trim()}`;
}

/** Bubble kind by emotion (master prompt): rounded dialogue,
 * jagged shouting, cloud thought bubble. */
export type ComicBubbleKind = 'dialogue' | 'shout' | 'thought';
export function comicBubbleKind(emotionLabel?: string): ComicBubbleKind {
  const e = emotionLabel || '';
  if (/Shout|Determined Anger|Joy of Victory|Brave Protection|Determined Helping/.test(e)) return 'shout';
  if (/Wonder|Curious|Hopeful|Focused|Concentration|Grateful|Teary/.test(e)) return 'thought';
  return 'dialogue';
}

/** Stylized sound-effect word by emotion (native PDF burst). */
export function comicSfx(emotionLabel?: string): string {
  const e = emotionLabel || '';
  if (/Surprised|Amazed|Discovery/.test(e)) return 'WOW!';
  if (/Joy of Victory|Proud|Happiness/.test(e)) return 'YES!';
  if (/Determined|Brave|Helping|Anger/.test(e)) return 'GO!';
  if (/Wonder|Curious/.test(e)) return 'HMM...';
  if (/Relief|Grateful|Giving/.test(e)) return 'SAFE!';
  return '';
}

/** Panel layout variation per page (master prompt: never repeat
 * the same arrangement): inset side/shape + narration side. */
export function comicLayout(seed: string): { inset: 'right' | 'left' | 'none'; diagonal: boolean; narrationRight: boolean } {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h >>>= 0;
  return {
    inset: (['right', 'left', 'none'] as const)[h % 3],
    diagonal: ((h >> 4) % 2) === 0,
    narrationRight: ((h >> 6) % 3) === 0,
  };
}

/** Profession dialogue (user 18 Dec 2026 18:54 IST): Doctor
 * speaks like a doctor — kind, clear, reassuring; each job its
 * own speech style in bubbles. Varied by seed. */
const PROFESSION_DIALOGUE: Record<string, string[]> = {
  doctor: ['Do not worry. Breathe slowly, I am right here.', 'Your heartbeat sounds strong. You will feel better soon.', 'Rest well and take your medicine on time, okay?', 'Good news — you are recovering beautifully!'],
  nurse: ['Hold my hand. I will stay with you.', 'One small step at a time. You are doing great.'],
  police: ['Stay calm, everyone. I will keep this road safe.', 'Tell me what happened. I am here to help.'],
  firefighter: ['Everyone out safely — follow me, stay low!', 'Water on! We will protect your home.'],
  teacher: ['Great question! Let us find the answer together.', 'Mistakes help us learn. Try once more!'],
  chef: ['Taste this — fresh, healthy and made with love!', 'A good meal makes every heart happy.'],
  pilot: ['Seat belts on, everyone. We fly safely today!', 'Look — above the clouds, the sky is ours!'],
  farmer: ['These seeds will grow strong with care.', 'Rain, sun and patience — that is farming.'],
  scientist: ['Interesting! Let us test it and see.', 'Every experiment teaches us something new.'],
  engineer: ['Measure twice, build once — safely!', 'This bridge will carry everyone home.'],
  judge: ['Truth and kindness will guide this court.', 'Everyone deserves to be heard fairly.'],
  astronaut: ['Houston, we are floating among the stars!', 'Earth looks so beautiful from here.'],
  hero: ['Hold on, everyone. Help is here!', 'I will keep you safe. That is my promise!'],
  'police ips': ['Stay calm. Justice and safety come first.', 'Team, protect every citizen with courage.'],
  ias: ['Every village deserves good schools and roads.', 'Let us solve this for the people, fairly.'],
  'armed forces': ['Stand tall. We protect our people together.', 'Discipline, courage, honour — always.'],
  army: ['Stand tall. We protect our people together.', 'Discipline, courage, honour — always.'],
  navy: ['Steady on the waves. Everyone safe aboard!', 'The sea is calm. Full speed ahead!'],
  'air force': ['Clear skies ahead. We fly to protect!', 'Stay sharp. Safety first, always.'],
  lawyer: ['Tell me the truth. I will stand for you.', 'Justice needs courage and honest words.'],
  'train driver': ['All aboard! We reach safely, on time.', 'Signal clear. Let us roll, everyone!'],
  veterinarian: ['Easy, little one. I will make you feel better.', 'Good boy! You are healing so well.'],
  'software developer': ['Found the bug! Now the app will work.', 'Let us build something helpful for everyone.'],
  robotics: ['Robot, wave hello! See, it works!', 'Sensors ready. Let us help people safely.'],
  actor: ['Lights, camera — let the story begin!', 'Feel the character. Speak from the heart.'],
  singer: ['La la la — sing with me, everyone!', 'Music makes every heart smile.'],
  musician: ['La la la — sing with me, everyone!', 'Music makes every heart smile.'],
  dancer: ['One, two, three — dance with joy!', 'Feel the rhythm. Let your feet fly!'],
  writer: ['Once upon a time... a brave dream began.', 'Every story can change a heart.'],
  author: ['Once upon a time... a brave dream began.', 'Every story can change a heart.'],
  artist: ['Colours tell stories without words.', 'Look — imagination comes alive!'],
  illustrator: ['Colours tell stories without words.', 'Look — imagination comes alive!'],
  animator: ['Frame by frame, the character comes alive!', 'Watch — it moves, it smiles!'],
  'game designer': ['Level up! Ready for the next adventure?', 'Great game, great teamwork!'],
  architect: ['This home will be strong and full of light.', 'Every building starts with a dream.'],
  photographer: ['Smile! Perfect moment captured.', 'Light, angle, click — beautiful!'],
  'fashion designer': ['This colour will make you shine!', 'Stitch by stitch, a dream dress is ready.'],
  athlete: ['One more run. Champions never give up!', 'Teamwork wins matches!'],
  cricketer: ['One more run. Champions never give up!', 'Teamwork wins matches!'],
  youtuber: ['Hello everyone! Today we learn something amazing!', 'Thanks for watching, friends!'],
  streamer: ['Hello everyone! Today we learn something amazing!', 'Thanks for watching, friends!'],
  journalist: ['Tell me your story. The world should hear it.', 'Truth first. Let us report it fairly.'],
  entrepreneur: ['Great idea! Let us build it together.', 'Our team can solve this problem.'],
  business: ['Great idea! Let us build it together.', 'Our team can solve this problem.'],
  banker: ['Your savings are safe with us.', 'Plan today, smile tomorrow.'],
  'social worker': ['You are not alone. We will help you.', 'Kindness can change a life.'],
};
export function professionDialogue(role?: string, emotionLabel?: string, seed = ''): string {
  const r = (role || '').toLowerCase();
  const key = Object.keys(PROFESSION_DIALOGUE).find((k) => r.includes(k));
  if (!key) return comicDialogue(emotionLabel);
  // Early chapters (study/dream emotions) keep dream dialogue;
  // profession voice once working/helping.
  if (/Wonder|Curious|Focused Study|Hopeful Beginning/.test(emotionLabel || '')) return comicDialogue(emotionLabel);
  const lines = PROFESSION_DIALOGUE[key];
  let h = 0; for (const c of seed + r) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return lines[h % lines.length];
}

/** Varied helping scenes per generation (user 18:54 IST):
 * Doctor sometimes directly saving a patient — who, what kind
 * of patient varies; analogous for other occupations. */
const DOCTOR_HELPING = [
  'directly helping an elderly patient breathe easily and smile again in a bright hospital room, kind reassuring expression, family relieved nearby',
  'comforting a small child patient with fever, gentle hand on forehead, mother smiling with relief, colourful hospital room',
  'checking a happy mother and newborn baby, warm light, everyone safe and smiling',
  'bandaging a farmer patient hand carefully in a village clinic, grateful smile, medicine shelf behind',
  'helping a young athlete patient walk again with support, proud encouraging expression, bright corridor',
  'reassuring a worried family at night in a hospital, calm kind doctor voice moment, patient resting comfortably and recovering',
];
export function occupationHelpingVariant(jobTitle: string, help: string, place: string, seed: string): string {
  let h = 0; for (const c of seed) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  if (/doctor/i.test(jobTitle)) return DOCTOR_HELPING[h % DOCTOR_HELPING.length];
  const generic = [
    `directly helping ${help} in a real moment of need at ${place}, grateful faces, kind determined expression`,
    `saving the day for ${help} at ${place}, everyone safe and smiling, proud helping action`,
    `guiding ${help} step by step at ${place}, patient kind expression, people relieved and happy`,
    `working side by side with ${help} at ${place}, warm teamwork moment, joyful ending faces`,
  ];
  return generic[h % generic.length];
}
