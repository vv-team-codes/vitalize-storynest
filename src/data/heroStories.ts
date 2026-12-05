// The four hero choices, each with its own hand-written story (user,
// 5 Dec 2026: "make some default stories for all the respective chars").
//
// The child from the photo becomes the hero. Costumes are original
// designs *in the style of* each famous hero — no official logos,
// emblems or names are drawn on screen, so the pictures stay safe to
// publish. "{name}" is replaced with the child's name ("our hero" if
// none was given).
//
// Each page has: text (what the narrator reads / the book says),
// scene (what the picture shows) and motion (how the clip moves).

export interface HeroStoryPage {
  text: string;
  scene: string;
  motion: string;
}

export interface HeroStyle {
  id: 'superman' | 'spider-man' | 'iron-man' | 'batman';
  /** Shown on the card, e.g. "Sky Hero". */
  label: string;
  /** Shown under it, e.g. "Superman style". */
  styleOf: string;
  /** Key in HERO_IMAGES for the card picture. */
  imageKey: string;
  /** Costume used in every picture and clip (original design, no logos). */
  costume: string;
  /** "{name} the Sky Hero" — used for titles. */
  heroTitle: string;
  story: { title: string; pages: HeroStoryPage[] };
}

export const HERO_STYLES: HeroStyle[] = [
  {
    id: 'superman',
    label: 'Sky Hero',
    styleOf: 'Superman style',
    imageKey: 'hero-superman',
    costume:
      'an original flying-superhero costume: royal-blue suit, bright red flowing cape, red boots, golden belt and a golden star on the chest (no real brand logos or letters)',
    heroTitle: 'the Sky Hero',
    story: {
      title: '{name} the Sky Hero and the School Fire Rescue',
      pages: [
        {
          text: 'One sunny morning, {name} heard the sound of sirens across the town.',
          scene: '{name} standing on a grassy hill at sunrise in the hero costume, cape blowing, looking toward a town where grey smoke rises from a school in the distance; wide shot',
          motion: 'cape ripples in the wind, the hero turns toward the smoke with a brave face, camera slowly pushes in',
        },
        {
          text: 'With a brave smile, {name} leapt into the sky and flew faster than the wind.',
          scene: '{name} flying high above the rooftops, arms forward, red cape streaming behind, the school and fire engines visible below; dynamic low-angle shot',
          motion: 'the hero launches up and flies forward past the camera, clouds rushing by',
        },
        {
          text: 'At the school, kind firefighters were working hard, and some children were waiting by a window.',
          scene: '{name} landing softly in front of the school beside firefighters with a red fire engine and water hoses, light smoke from an upstairs window where children wave for help; medium wide shot',
          motion: 'the hero lands gently with a small dust swirl, firefighters look up and point to the window',
        },
        {
          text: '{name} flew up to the window and carried the children gently down, one by one.',
          scene: '{name} hovering by an open upstairs window, carefully holding two smiling children in his arms, smoke drifting away behind; close-medium shot',
          motion: 'the hero floats down slowly holding the children, their hair moving in the breeze',
        },
        {
          text: 'Then {name} helped the firefighters move a heavy fallen beam so the hoses could reach the last smoke.',
          scene: '{name} lifting a big wooden beam with one hand while a firefighter aims a water hose, the smoke almost gone; action shot',
          motion: 'the hero lifts the beam easily, water spray sparkles in the sunlight',
        },
        {
          text: 'Everyone was safe! The children cheered, "Thank you, {name}!" and {name} smiled the biggest smile.',
          scene: '{name} standing proudly in front of the school with hands on hips, cape flowing, surrounded by cheering children, teachers and firefighters; warm golden light, hero pose',
          motion: 'children jump and cheer around the hero, camera rises slowly into a heroic wide shot',
        },
      ],
    },
  },
  {
    id: 'spider-man',
    label: 'Web Hero',
    styleOf: 'Spider-Man style',
    imageKey: 'hero-spider-man',
    costume:
      'an original web-hero costume: red and blue suit with a fine silver web-line pattern, red gloves and boots, the face uncovered (no spider emblem, no real brand logos)',
    heroTitle: 'the Web Hero',
    story: {
      title: '{name} the Web Hero and the Runaway Kites',
      pages: [
        {
          text: 'It was kite day at the park, and the wind was blowing very, very hard.',
          scene: '{name} in the web-hero costume at a busy park full of families and colourful kites, trees bending in the wind; wide shot',
          motion: 'kites tug and swirl in the sky, leaves blow past, the hero looks up curiously',
        },
        {
          text: 'Suddenly, a big gust pulled the kites away, and a little girl cried, "My kite!"',
          scene: 'a group of colourful kites flying away over the tall buildings while a small girl points up sadly; {name} watching beside her; medium shot',
          motion: 'kites shoot up into the sky, the girl points, the hero nods with determination',
        },
        {
          text: '{name} shot a sparkly web-line and swung up between the tall buildings.',
          scene: '{name} swinging on a shining silver web-line between city buildings, reaching toward the runaway kites; dynamic upward shot',
          motion: 'the hero swings in a big arc past the camera, the city spinning below',
        },
        {
          text: 'One by one, {name} caught every kite, gently, so not a single string broke.',
          scene: '{name} perched on a rooftop edge holding a bundle of colourful kites, strings neatly gathered, sunset sky behind; medium shot',
          motion: 'the hero catches the last kite, kites flutter in his hands',
        },
        {
          text: 'Down below, a puppy was tangled in a kite string, so {name} carefully set it free.',
          scene: '{name} kneeling in the park untangling a happy small puppy from a kite string, children watching; close shot',
          motion: 'the puppy wiggles free and licks the hero, he laughs',
        },
        {
          text: 'Every child got their kite back. "Hooray for {name}!" they shouted, and the kites danced in the sky again.',
          scene: '{name} standing in the middle of the park as children fly their kites again, everyone cheering, golden evening light; heroic wide shot',
          motion: 'kites rise into the sky, children cheer, camera pulls back into a wide celebration',
        },
      ],
    },
  },
  {
    id: 'iron-man',
    label: 'Armor Hero',
    styleOf: 'Iron Man style',
    imageKey: 'hero-iron-man',
    costume:
      'an original high-tech armor suit: shiny red and gold armor plates, a softly glowing round blue light on the chest, small jet boots, the helmet open so the face is fully visible (no real brand logos)',
    heroTitle: 'the Armor Hero',
    story: {
      title: '{name} the Armor Hero and the Big City Blackout',
      pages: [
        {
          text: 'In a bright workshop, {name} pressed a button, and the shiny armor suit clicked into place.',
          scene: '{name} in a high-tech workshop wearing the red and gold armor, helmet open, the chest light glowing, holographic screens around; medium shot',
          motion: 'armor plates click into place one by one, the chest light glows brighter',
        },
        {
          text: 'Suddenly, all the lights in the city went out, and the big Ferris wheel stopped with families on top.',
          scene: 'a city at dusk with all lights off and a giant Ferris wheel stopped, small families waiting in the top cars; {name} watching from a balcony; wide shot',
          motion: 'city lights flicker off one by one, the Ferris wheel slows to a stop',
        },
        {
          text: 'Whoosh! {name} fired up the jet boots and zoomed across the evening sky.',
          scene: '{name} flying with glowing jet boots over the darkened city, a bright trail of light behind; dynamic side shot',
          motion: 'the hero blasts off and zooms across the sky, light trails streaking',
        },
        {
          text: '{name} found the broken power cable and fixed it with a clever tool from the armor.',
          scene: '{name} at the top of a power tower connecting a sparking cable with a glowing armor tool, focused face; close-medium shot',
          motion: 'small safe sparks fizz, the cable reconnects, light spreads along the wire',
        },
        {
          text: 'The lights came back on! The Ferris wheel began to turn, and {name} helped every family step down safely.',
          scene: 'the Ferris wheel lit up with colourful lights, {name} hovering beside a car helping a family step out, smiling; medium shot',
          motion: 'the wheel lights up and turns slowly, the hero waves families down',
        },
        {
          text: 'The whole city sparkled, and everyone clapped for {name}, the Armor Hero.',
          scene: '{name} standing on a rooftop in the armor with the whole city glowing behind, people cheering on the streets below, fireworks; heroic wide shot',
          motion: 'fireworks burst in the sky, the hero raises a fist, camera orbits slowly',
        },
      ],
    },
  },
  {
    id: 'batman',
    label: 'Night Hero',
    styleOf: 'Batman style',
    imageKey: 'hero-batman',
    costume:
      'an original night-hero costume: dark charcoal suit, long black cape, a small black eye mask that leaves the face recognisable, a golden utility belt (no bat emblem, no real brand logos)',
    heroTitle: 'the Night Hero',
    story: {
      title: '{name} the Night Hero and the Lost Little Lantern',
      pages: [
        {
          text: 'When the moon came up, {name} put on the dark cape and watched over the sleepy town.',
          scene: '{name} in the night-hero costume standing on a rooftop under a big full moon, cape flowing, town lights twinkling below; wide shot',
          motion: 'cape billows in the night breeze, clouds drift past the moon, camera rises slowly',
        },
        {
          text: 'Down in the park, a little boy had lost his glowing lantern and could not find his way home.',
          scene: 'a small boy standing alone in a moonlit park looking worried, fireflies around; {name} watching kindly from a nearby tree; medium shot',
          motion: 'fireflies drift, the boy looks around, the hero leans forward to listen',
        },
        {
          text: '{name} glided down softly and said, "Don\'t worry, I will help you."',
          scene: '{name} gliding down with the cape spread wide like wings, landing gently beside the boy; dynamic shot',
          motion: 'the hero glides down in a smooth arc and lands softly, cape settling',
        },
        {
          text: 'Together they followed the sparkling fireflies until they found the lantern by the pond.',
          scene: '{name} and the boy walking hand in hand along a path of glowing fireflies toward a pond where a small lantern glows; medium wide shot',
          motion: 'fireflies light up the path ahead, they walk forward together',
        },
        {
          text: 'The lantern lit the way, and {name} walked the boy all the way to his front door.',
          scene: '{name} and the boy holding the glowing lantern on a cosy street, the boy pointing happily at his house with warm lit windows; medium shot',
          motion: 'the lantern glows warmly, the boy runs toward his house',
        },
        {
          text: 'His family hugged him tight. "Thank you, {name}!" And the Night Hero smiled under the stars.',
          scene: 'a happy family hugging the boy at their door while {name} waves from the garden gate, stars and moon above; warm heroic shot',
          motion: 'the family hugs, the hero waves and turns, cape swirling, stars twinkle',
        },
      ],
    },
  },
];

export const findHeroStyle = (id: string | null | undefined): HeroStyle | undefined =>
  HERO_STYLES.find((h) => h.id === id);

/** Fill the {name} placeholders. */
export function fillHeroText(s: string, name: string): string {
  return s.replace(/\{name\}/g, name || 'our hero');
}
