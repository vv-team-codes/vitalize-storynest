import type {
  AgeGroup,
  AnimationMotion,
  AnimationScene,
  ArtStyle,
  BookPageItem,
  CharacterBible,
  ComicPanel,
  MusicScene,
  StoryChapter,
  StoryGenre,
} from '../types/ekiddy';
import { generateIllustrationSvg } from './illustrationEngine';

interface StoryGenInput {
  idea: string;
  ageGroup: AgeGroup;
  genre: StoryGenre;
  language: string;
  count: number;
  heroName: string;
}

const LANG_PREFIX: Record<string, { chapterWord: string; opening: string; closing: string }> = {
  English: { chapterWord: 'Chapter', opening: 'Once upon a bright morning,', closing: 'happily ever after.' },
  Tamil: { chapterWord: 'அத்தியாயம்', opening: 'ஒரு இனிய விடியற்காலையில்,', closing: 'எல்லோரும் மகிழ்ச்சியுடன் வாழ்ந்தனர்.' },
  Hindi: { chapterWord: 'अध्याय', opening: 'एक सुनहरी सुबह की बात है,', closing: 'और सब खुशी-खुशी रहने लगे।' },
  Spanish: { chapterWord: 'Capítulo', opening: 'Érase una mañana luminosa,', closing: 'con mucha alegría en el corazón.' },
  French: { chapterWord: 'Chapitre', opening: 'Il était un matin plein de lumière,', closing: 'avec un doux sourire.' },
  Arabic: { chapterWord: 'الفصل', opening: 'في صباحٍ مشرقٍ وجميل،', closing: 'وعاش الجميع بسعادةٍ وهناء.' },
  Chinese: { chapterWord: '章节', opening: '在一个阳光温柔的清晨，', closing: '大家快乐地笑着。' },
  Japanese: { chapterWord: 'チャプター', opening: 'やさしい朝の木漏れ日のなか、', closing: 'みんな笑顔になりました。' },
};

function cleanHero(name: string): string {
  return name.trim() || 'Superman';
}

function summarizeIdea(idea: string, hero: string, genre: StoryGenre): string {
  const trimmed = idea.trim();
  if (trimmed) return trimmed;
  return `${hero} embarks on a heartwarming ${genre.toLowerCase()} adventure filled with curiosity and kindness.`;
}

function buildBeatArc(count: number, hero: string, topic: string, genre: StoryGenre, ageGroup: AgeGroup, lang: string): { title: string; text: string }[] {
  const lp = LANG_PREFIX[lang] || LANG_PREFIX.English;
  const simpleTone = ageGroup === '0-3' || ageGroup === '4-6';

  const beats = [
    {
      title: `Meet ${hero}`,
      text: simpleTone
        ? `${lp.opening} ${hero} woke up smiling. Today was special: ${topic} ${hero} packed a small lantern and hopped outside!`
        : `${lp.opening} ${hero} felt a gentle tingle of wonder in the air. The adventure began right here: ${topic} With bright eyes and steady courage, ${hero} stepped onto the sunlit path.`,
    },
    {
      title: 'The First Discovery',
      text: simpleTone
        ? `Along the winding trail, ${hero} spotted shimmering clues hiding behind tall daisies and singing leaves.`
        : `Beyond the garden gate, ${hero} found glowing footprints weaving around moss-covered stones—an invitation tailored for a ${genre.toLowerCase()} quest.`,
    },
    {
      title: 'A Helpful Friend Arrives',
      text: simpleTone
        ? `Soon a friendly companion bounced over to help. "Let's explore together!" they cheered softly.`
        : `Just as a gentle puzzle blocked the bridge, a new friend stepped forward with a bright idea. Working together made the tricky crossing feel effortless.`,
    },
    {
      title: 'The Heart of the Mystery',
      text: simpleTone
        ? `Up at the crest of the hill, everything twinkled like warm gold! ${hero} listened closely and shared a kind smile.`
        : `At the center of the clearing, colors swirled softly like painted glass. ${hero} remembered that patience and kindness unlock doors that haste never could.`,
    },
    {
      title: 'A Brave Moment',
      text: simpleTone
        ? `One tiny gust of wind blew across the lanterns, so ${hero} held steady and cheered everyone on.`
        : `When a sudden swirl of mist hid the trail, ${hero} raised the lantern high—guiding every friend safely across the stepping stones.`,
    },
    {
      title: 'Home Under Starlight',
      text: simpleTone
        ? `With warm hearts and happy memories, ${hero} waved goodnight to the sky—${lp.closing}`
        : `As twilight painted the hills in indigo and coral, ${hero} returned home carrying a story worth sharing—${lp.closing}`,
    },
  ];

  const results: { title: string; text: string }[] = [];
  for (let i = 0; i < count; i++) {
    const template = beats[Math.min(i, beats.length - 1)];
    if (i > 0 && i < count - 1 && i >= beats.length - 1) {
      results.push({
        title: `Scene ${i + 1}: New Horizons`,
        text: `${hero} discovered another sparkling corner of the ${genre.toLowerCase()} world, gathering warmth and wonder before the final chapter.`,
      });
    } else if (i === count - 1) {
      results.push(beats[beats.length - 1]);
    } else {
      results.push(template);
    }
  }
  return results;
}

export function generateStoryChapters(input: StoryGenInput): StoryChapter[] {
  const hero = cleanHero(input.heroName);
  const topic = summarizeIdea(input.idea, hero, input.genre);
  const count = Math.max(3, Math.min(6, input.count));
  const lp = LANG_PREFIX[input.language] || LANG_PREFIX.English;
  const beats = buildBeatArc(count, hero, topic, input.genre, input.ageGroup, input.language);

  return beats.map((beat, idx) => ({
    id: `chap-${Date.now()}-${idx + 1}`,
    number: idx + 1,
    title: `${lp.chapterWord} ${idx + 1}: ${beat.title}`,
    text: beat.text,
  }));
}

export function generatePictureBookPages(
  input: StoryGenInput & { style: ArtStyle; character?: CharacterBible | null; manuscript?: string }
): BookPageItem[] {
  const hero = cleanHero(input.heroName || input.character?.name || 'Superman');
  const count = Math.max(4, Math.min(12, input.count));
  const manuscriptParagraphs = (input.manuscript || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const beats = buildBeatArc(
    count,
    hero,
    summarizeIdea(input.idea, hero, input.genre),
    input.genre,
    input.ageGroup,
    input.language
  );

  return beats.map((beat, idx) => {
    const text = manuscriptParagraphs[idx] || beat.text;
    const prompt = `${input.style} of ${hero}${input.character?.kind ? ` the ${input.character.kind}` : ''} — ${beat.title}: ${text.slice(0, 90)}`;
    return {
      id: `pg-${Date.now()}-${idx + 1}`,
      pageNumber: idx + 1,
      title: beat.title,
      text,
      illustrationPrompt: prompt,
      illustrationSvgDataUrl: generateIllustrationSvg({
        prompt,
        style: input.style,
        character: input.character,
        seed: (idx + 1) * 97 + hero.length * 13,
        label: `Page ${idx + 1} · ${input.style}`,
      }),
      seed: (idx + 1) * 97 + hero.length * 13,
    };
  });
}

export function generateAnimationStoryboard(params: {
  idea: string;
  scenesCount: number;
  totalDurationSec: number;
  motion: AnimationMotion;
  characterName: string;
  style: ArtStyle;
}): AnimationScene[] {
  const hero = cleanHero(params.characterName);
  const count = Math.max(3, Math.min(8, params.scenesCount));
  const perScene = Math.max(4, Math.round(params.totalDurationSec / count));
  const topic = params.idea.trim() || `${hero} discovers a rainbow treehouse full of friendly forest wonders`;

  const lines = [
    { title: 'Opening Spark', dialogue: `Hi! I'm ${hero}! Ready for an adventure?`, cue: 'Wide welcoming shot, soft golden light' },
    { title: 'Curious Discovery', dialogue: 'Look over there — something is glowing!', cue: 'Slow zoom toward shimmering trail' },
    { title: 'Playful Motion', dialogue: 'Whoa, follow me across the stepping stones!', cue: 'Dynamic tracking camera, cheerful bounce' },
    { title: 'Teamwork Moment', dialogue: 'Together we can make the whole sky shine!', cue: 'Warm close-up, expressive smile' },
    { title: 'Magical Finale', dialogue: 'Yay! Look at all those twinkling stars!', cue: 'Celebration crane shot with sparkles' },
    { title: 'Cozy Outro', dialogue: 'See you next storytime, friend!', cue: 'Gentle fade into sunset hills' },
  ];

  return Array.from({ length: count }).map((_, i) => {
    const preset = lines[i % lines.length];
    return {
      id: `scene-${Date.now()}-${i + 1}`,
      index: i + 1,
      title: `${preset.title} (${i + 1})`,
      dialogue: preset.dialogue,
      narration: `${topic} — Scene ${i + 1}: ${preset.cue}.`,
      visualPrompt: `${params.style}, consistent character ${hero}, action: ${params.motion}, ${preset.cue}`,
      durationSec: perScene,
      motion: params.motion,
      seed: (i + 1) * 131 + hero.length * 17,
    };
  });
}

export function generateMusicLyricsAndScenes(params: {
  topic: string;
  language: string;
  genre: string;
}): MusicScene[] {
  const topic = params.topic.trim() || 'Brush, wash, smile — brushing teeth';
  const langTag = params.language !== 'English' ? ` (${params.language} edition)` : '';

  return [
    {
      id: `mu-1-${Date.now()}`,
      section: `Verse 1 · ${params.genre}${langTag}`,
      lyrics: `Wake up with a sunny grin,\nTime for bright new fun to begin!\n${topic} — step by step we go,\nSparkling from our head to toe!`,
      visualCue: 'Morning sunlight streaming through bedroom curtains with smiling character',
      seed: 211,
    },
    {
      id: `mu-2-${Date.now()}`,
      section: 'Chorus · Sing-Along Hook',
      lyrics: `La la la, swirl and shine,\nHappy rhythm, yours and mine!\nBounce and clap, one-two-three,\nBright and joyful as can be!`,
      visualCue: 'Musical notes floating around dancing friends in rainbow bubbles',
      seed: 317,
    },
    {
      id: `mu-3-${Date.now()}`,
      section: 'Verse 2 · Playful Bridge',
      lyrics: `Bubbles floating in the air,\nKindness, laughter everywhere!\nShare a smile and pass it on,\nLike a golden morning song!`,
      visualCue: 'Woodland & puppy pals clapping along in a sunlit meadow',
      seed: 421,
    },
    {
      id: `mu-4-${Date.now()}`,
      section: 'Outro · Big Smile Finish',
      lyrics: `One last sparkle, hip-hooray,\nReady for a wonderful day!`,
      visualCue: 'Starburst confetti & rainbow arch over cozy treehouse',
      seed: 523,
    },
  ];
}

export function generateComicPanels(params: {
  idea: string;
  count: number;
  heroName?: string;
}): ComicPanel[] {
  const hero = cleanHero(params.heroName || 'Superman');
  const idea = params.idea.trim() || 'Superman builds a kite that flies to the clouds';
  const count = Math.max(3, Math.min(8, params.count));

  const templatePanels = [
    { speaker: hero, dialogue: `Okay friend, let's check our blueprints for: "${idea.slice(0, 42)}"!`, sfx: 'SKETCH!', caption: 'Morning in the backyard workshop' },
    { speaker: 'Friend', dialogue: 'Look at these bright ribbons — ready for launch?', sfx: 'ZOOM!', caption: 'Gathering colorful materials' },
    { speaker: hero, dialogue: 'Hold tight! The afternoon breeze is lifting us right up!', sfx: 'WHOOSH!', caption: 'A sudden gust arrives' },
    { speaker: 'Friend', dialogue: 'Whoa! We can see the whole rainbow valley from here!', sfx: 'SPARKLE!', caption: 'Soaring above the meadow' },
    { speaker: hero, dialogue: 'Steer left around that fluffy cotton cloud!', sfx: 'SWISH!', caption: 'Sky-high teamwork' },
    { speaker: 'Friend', dialogue: 'Best adventure ever! Same time tomorrow?', sfx: 'HOORAY!', caption: 'Soft landing back home' },
  ];

  return Array.from({ length: count }).map((_, i) => {
    const p = templatePanels[i % templatePanels.length];
    return {
      id: `panel-${Date.now()}-${i + 1}`,
      index: i + 1,
      caption: p.caption,
      dialogue: p.dialogue,
      speaker: p.speaker,
      sfx: p.sfx,
      scenePrompt: `Comic panel ${i + 1}: ${hero} — ${p.caption} (${idea})`,
      seed: (i + 1) * 149,
    };
  });
}
