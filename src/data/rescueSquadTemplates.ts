// Rescue Squad superhero templates (user, 18 Dec 2026: "kid is a super
// hero. They save people from problems, like flood, thunderstorm, fire
// ... what a Marvel story looks like. Keep the code alone, don't bring
// them to the front end").
//
// CODE ONLY: nothing in the UI imports this file yet. To use a template
// later, pick one with findRescueTemplate(id) and either
//  - send buildRescueBrief(t, name) to the story service (fresh story
//    every time), or
//  - use t.fallback directly (hand-written 6-page story, same
//    HeroStoryPage shape as heroStories.ts / careerTemplates.ts).
//
// Feel: a cinematic superhero-TEAM movie (big disaster, team briefing,
// hero moment, everyone saved, team pose at the end) — but 100%
// original. No Marvel / DC / Avengers names, characters, logos,
// costumes or catchphrases. The child (from the uploaded photo) leads
// an original team called the Skyguard Squad. Teammates are original
// helpers (a rescue robot, a rescue dog, local first responders).
//
// Safety: nobody is hurt, no villains, no weapons, nothing gory or too
// frightening. Danger comes only from the weather / disaster and is
// always solved with courage, teamwork and kindness.
// "{name}" is replaced with the child's name ("our hero" if none given).

import type { HeroStoryPage } from './heroStories';

export type RescueId =
  | 'flood'
  | 'thunderstorm'
  | 'fire'
  | 'earthquake'
  | 'blizzard'
  | 'tornado'
  | 'volcano';

/** The original team the child leads in every rescue story. */
export const RESCUE_SQUAD = {
  name: 'the Skyguard Squad',
  base: 'Skyguard Tower, a gleaming glass-and-steel headquarters on a hill above the city with a round landing pad on the roof',
  teammates: [
    'Bolt, a friendly silver rescue robot with glowing blue eyes and extendable arms',
    'Comet, a brave golden retriever rescue dog wearing a small orange rescue vest',
  ],
  /** One original suit for the child in every picture (no logos). */
  suit:
    'an original sleek superhero rescue suit: deep navy body armour with glowing teal panel lines, a short silver cape, silver gloves and boots, and a plain round teal light on the chest (no letters, no emblems, no real brand logos); the face stays uncovered',
  /** Cinematic picture look shared by every template. */
  look:
    'ultra-realistic cinematic superhero movie still, dramatic lighting, volumetric light and weather effects, wide-screen composition, shallow depth of field',
} as const;

export interface RescueTemplate {
  id: RescueId;
  /** Short label, e.g. "Flood Rescue". */
  label: string;
  /** One line describing the mission. */
  tagline: string;
  /** Hero name used in titles, e.g. "the Tide Guardian". */
  heroTitle: string;
  /** The child's special power for this mission (kid-safe). */
  power: string;
  /** Picture setting and weather for this mission. */
  look: string;
  /** Theme brief for the story writer. */
  brief: string;
  fallback: { title: string; pages: HeroStoryPage[] };
}

export const RESCUE_TEMPLATES: RescueTemplate[] = [
  {
    id: 'flood',
    label: 'Flood Rescue',
    tagline: 'A river bursts its banks and a whole town needs saving',
    heroTitle: 'the Tide Guardian',
    power: 'can calm and shape water, raising glowing teal water-walls and floating platforms',
    look: 'a riverside town under heavy rain, brown floodwater filling the streets up to the windows, rooftops, stranded cars and boats, grey storm sky with breaks of light',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) on a cinematic flood rescue. The alarm sounds at Skyguard Tower, the team gets a quick briefing on a big glowing map, and they fly to a town where the river has burst its banks. {name} uses a water-calming power to hold back the flood with a glowing water-wall, a family is lifted off their rooftop, Comet finds a lost kitten, Bolt rescues people from a stuck school bus, and {name} guides everyone to the high ground. Ending: the water goes down, the town cheers, and the team stands together on a hill as the sun breaks through and a rainbow appears. Values: courage, teamwork, staying calm. Nobody gets hurt.',
    fallback: {
      title: '{name} the Tide Guardian and the Great Flood',
      pages: [
        {
          text: 'Red lights flashed inside Skyguard Tower. "The river is overflowing!" Bolt beeped. {name} was already suiting up.',
          scene: '{name} in the rescue suit inside a high-tech headquarters with Bolt the silver robot and Comet the rescue dog, a giant glowing holographic map showing a flooding river town; red alert lights; cinematic wide shot',
          motion: 'alert lights pulse, {name} turns to the map with a determined look, camera pushes in slowly',
        },
        {
          text: 'The Skyguard Squad soared through the rain toward Riverbend Town, where the water was rising fast.',
          scene: '{name} flying through heavy rain with the short silver cape streaming, Bolt flying alongside on jet boots carrying Comet, a flooded town below; dramatic aerial shot',
          motion: 'the team dives through the clouds toward the town, rain streaks past the camera',
        },
        {
          text: '{name} raised both hands, and a shining wall of water rose up to hold the flood back from the houses.',
          scene: '{name} hovering above a flooded street, arms stretched forward, a tall glowing teal wall of water holding back a brown flood wave; people watching from windows; epic low-angle shot',
          motion: 'the water-wall rises and holds, spray and light ripple across it, the hero strains bravely',
        },
        {
          text: 'Bolt pulled a stuck school bus to safety while {name} lifted a family gently off their rooftop.',
          scene: '{name} carrying a smiling mother and child from a rooftop on a floating glowing platform, Bolt in the background towing a yellow school bus out of the water; action shot',
          motion: 'the platform glides down to dry land, the bus rolls free behind them',
        },
        {
          text: 'Comet barked and paddled to a tiny kitten on a floating box. "Good job, Comet!" {name} cheered.',
          scene: 'Comet the golden retriever in an orange vest swimming with a small wet kitten on its back toward {name}, who reaches out from a calm patch of water; close-medium shot',
          motion: 'Comet paddles forward, the kitten meows, {name} lifts them both out of the water',
        },
        {
          text: 'The rain stopped, the water went down, and a rainbow shone over Riverbend. "Thank you, Skyguard Squad!" everyone shouted.',
          scene: '{name}, Bolt and Comet standing together on a green hill above the drying town, townspeople cheering below, a bright rainbow and golden sunlight breaking through clouds; heroic team pose, wide shot',
          motion: 'sunlight sweeps across the town, the crowd cheers, camera rises into a grand wide shot',
        },
      ],
    },
  },
  {
    id: 'thunderstorm',
    label: 'Thunderstorm Rescue',
    tagline: 'A giant storm knocks out the city lights and traps people high up',
    heroTitle: 'the Storm Shield',
    power: 'can catch lightning in a glowing shield and fly through strong winds',
    look: 'a big city at night under a huge thunderstorm, purple lightning forks, swirling dark clouds, heavy rain, dark skyscrapers with the power out, a big bridge and a stuck cable car',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) during a giant thunderstorm. Lightning knocks out the city power, a cable car full of people gets stuck high above the bay, and a hospital needs its lights back on. {name} catches lightning bolts in a glowing shield so they cannot strike anyone, flies the stuck cable car to safety, and uses the caught lightning to switch the hospital power back on. Bolt fixes the broken power lines and Comet keeps scared children calm. Ending: the storm clears, the city lights come back on one by one, and the team watches from the top of Skyguard Tower. Values: bravery, protecting others, teamwork. Nobody gets hurt.',
    fallback: {
      title: '{name} the Storm Shield and the Night of Lightning',
      pages: [
        {
          text: 'BOOM! A giant storm rolled over the city, and all the lights went out at once.',
          scene: 'a dark city skyline at night under huge swirling storm clouds with bright purple lightning, buildings going dark; {name} on the roof of Skyguard Tower in the rescue suit, cape whipping in the wind; cinematic wide shot',
          motion: 'lightning flashes across the sky, city lights blink off block by block, the hero looks up bravely',
        },
        {
          text: '"A cable car is stuck over the bay!" Bolt called. {name} leapt into the wild wind.',
          scene: '{name} launching off the tower roof into the stormy sky, Bolt pointing at a red cable car swinging high above dark water in the distance; dynamic action shot',
          motion: 'the hero launches upward, rain and wind swirl, the cable car sways far away',
        },
        {
          text: 'A lightning bolt flashed toward the cable car, but {name} caught it in a glowing shield!',
          scene: '{name} hovering beside a stuck cable car full of surprised passengers, holding up a round glowing teal energy shield that catches a crackling lightning bolt; dramatic close-medium shot',
          motion: 'the lightning strikes the shield and sparkles harmlessly, the passengers gasp and smile',
        },
        {
          text: 'Holding the cable car steady, {name} flew it gently down to the safe, dry station.',
          scene: '{name} flying while carrying the cable car carefully with both arms toward a lit station platform, rain falling, Comet waiting below wagging its tail; wide shot',
          motion: 'the cable car glides down smoothly and touches the platform, doors slide open',
        },
        {
          text: 'Then {name} sent the caught lightning into the hospital, and its lights flickered back on.',
          scene: '{name} standing in front of a city hospital, hands glowing with captured lightning flowing into a power station, windows lighting up; Bolt repairing a power line on a pole nearby; epic shot',
          motion: 'energy flows from the hero\'s hands, the hospital windows light up floor by floor',
        },
        {
          text: 'The clouds rolled away, the stars came out, and the whole city glowed again. "Skyguard Squad saved the night!"',
          scene: '{name}, Bolt and Comet on the roof of Skyguard Tower watching the city lights come back on under a clear starry sky, cheering crowds visible in the streets below; heroic team pose, wide shot',
          motion: 'city lights sparkle back to life across the skyline, camera slowly circles the team',
        },
      ],
    },
  },
  {
    id: 'fire',
    label: 'Fire Rescue',
    tagline: 'A forest fire races toward a mountain village',
    heroTitle: 'the Blaze Breaker',
    power: 'can summon cool blue frost-wind that puts out flames and makes rain clouds',
    look: 'a mountain village beside a pine forest, orange flames and smoke on the ridge, a glowing sunset sky, firefighters and fire engines on a winding road',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) on a cinematic forest-fire rescue. A wildfire is spreading toward Pinecrest Village. The team works with brave local firefighters: {name} blows a cool frost-wind to stop the flames, builds a rain cloud over the forest, and flies children from a summer camp to safety. Bolt clears fallen trees from the escape road and Comet finds a family of deer and leads them out. Ending: the fire is out, green shoots appear, and the firefighters and the team share a high-five at sunset. Values: courage, helping others, respect for nature and firefighters. Nobody gets hurt.',
    fallback: {
      title: '{name} the Blaze Breaker and the Forest Fire',
      pages: [
        {
          text: 'Orange smoke filled the sky over Pinecrest Village. "The forest is on fire!" called the fire chief.',
          scene: 'a mountain village with orange flames and smoke on a pine ridge behind it, firefighters with a red fire engine looking up, {name} landing beside them in the rescue suit with Bolt and Comet; cinematic wide shot',
          motion: 'smoke drifts across the sky, the hero lands with a gust of wind, the chief points to the ridge',
        },
        {
          text: '"Skyguard Squad, let\'s go!" {name} shouted, and the team rushed toward the flames.',
          scene: '{name} flying low over the pine forest toward the fire line, Bolt rolling fast down the mountain road, Comet running beside him; dynamic tracking shot',
          motion: 'the team speeds toward the fire, trees blur past, embers glow in the air',
        },
        {
          text: '{name} took a deep breath and blew a cool blue frost-wind that stopped the fire in its tracks.',
          scene: '{name} hovering above the forest, arms forward, a swirl of glowing icy-blue wind and snowflakes sweeping over the flames and turning them to steam; epic low-angle shot',
          motion: 'the blue wind rushes forward, flames shrink into steam, the hero\'s cape billows',
        },
        {
          text: 'At the summer camp, {name} flew the children to the safe meadow while Bolt cleared the road.',
          scene: '{name} carrying two smiling children through the air toward a green meadow with waiting families, Bolt lifting a fallen tree off the road below; action shot',
          motion: 'the hero glides down to the meadow, families run to hug the children',
        },
        {
          text: 'Comet sniffed out a mother deer and her fawn and led them gently out of the smoky woods.',
          scene: 'Comet the rescue dog in an orange vest leading a deer and a small fawn along a clear forest path, {name} kneeling to welcome them; soft light through the trees; medium shot',
          motion: 'the deer follow Comet out of the woods, the fawn hops happily',
        },
        {
          text: '{name} made a big rain cloud, and the last flames went out. "High five, Skyguard Squad!" said the firefighters.',
          scene: 'gentle rain falling over a calm green forest, {name}, Bolt and Comet high-fiving smiling firefighters beside their fire engine, golden sunset behind; heroic team pose, wide shot',
          motion: 'rain sparkles in the sunset light, everyone high-fives, camera pulls back over the saved village',
        },
      ],
    },
  },
  {
    id: 'earthquake',
    label: 'Earthquake Rescue',
    tagline: 'The ground shakes and a bridge full of cars starts to crack',
    heroTitle: 'the Quake Keeper',
    power: 'has super strength and can steady the ground with a glowing teal energy wave',
    look: 'a coastal city during an earthquake, a long suspension bridge with cracks, dust in the air, tilted street signs, rescue workers in orange vests, afternoon light',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) when an earthquake shakes the city. A busy bridge starts to crack, a library roof sags with children inside, and a little boy is stuck behind fallen bricks. {name} holds the bridge together with super strength while all the cars drive off, sends a calming energy wave into the ground to stop the shaking, and lifts the library roof so everyone walks out. Comet sniffs out the boy and Bolt clears the bricks. Ending: the city is safe, rescue workers and families cheer, and the team poses in front of the repaired bridge. Values: strength used to help, calm, teamwork. Nobody gets hurt.',
    fallback: {
      title: '{name} the Quake Keeper and the Shaking City',
      pages: [
        {
          text: 'RUMBLE! The whole city began to shake, and the big Harbor Bridge started to crack.',
          scene: 'a long suspension bridge full of cars with cracks spreading across the road, dust in the air, {name} in the rescue suit flying toward it at speed; cinematic wide shot',
          motion: 'the ground trembles, dust rises, the hero streaks across the sky toward the bridge',
        },
        {
          text: '{name} grabbed the bridge with both hands and held it steady. "Drive to safety!" {name} called.',
          scene: '{name} beneath the bridge holding a cracked steel beam together with glowing hands, cars driving safely to the shore above; epic low-angle shot',
          motion: 'the hero pushes up, the beam stops shaking, cars roll past overhead',
        },
        {
          text: 'Then {name} pressed a glowing hand to the ground, and a calm wave of light stopped the shaking.',
          scene: '{name} kneeling in a city square with one hand on the ground, a ring of teal light spreading out across the streets, people steadying themselves and looking amazed; dramatic shot',
          motion: 'the light ring ripples outward, swaying lamp posts go still, dust settles',
        },
        {
          text: 'At the library, {name} lifted the heavy roof while the children and the librarian walked out smiling.',
          scene: '{name} holding up a sagging library roof beam while a line of children and a librarian walk safely out the door, Bolt guiding them; action shot',
          motion: 'the children walk out in a line, the hero sets the beam down gently',
        },
        {
          text: 'Comet barked at a pile of bricks. Bolt moved them away, and there was a little boy, safe and sound.',
          scene: 'Bolt the silver robot lifting bricks aside while Comet wags its tail and a small dusty but smiling boy reaches out to {name}; close-medium shot',
          motion: 'the last brick lifts away, the boy climbs out and hugs Comet',
        },
        {
          text: 'The city was safe! Families and rescue workers cheered, "Hooray for the Skyguard Squad!"',
          scene: '{name}, Bolt and Comet standing in front of the steady Harbor Bridge, surrounded by cheering families and rescue workers in orange vests, warm afternoon light; heroic team pose, wide shot',
          motion: 'the crowd cheers, confetti of leaves blows past, camera rises over the bridge',
        },
      ],
    },
  },
  {
    id: 'blizzard',
    label: 'Blizzard Rescue',
    tagline: 'A snowstorm traps a train and skiers high in the mountains',
    heroTitle: 'the Frost Flyer',
    power: 'can create warmth and light, and melt snow with a gentle golden glow',
    look: 'snowy mountains in a howling blizzard, a red mountain train stuck in deep snow, a ski lodge with warm windows, blue dusk light and swirling snowflakes',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) into a huge blizzard in the mountains. A mountain train is stuck in deep snow and a group of skiers is lost on the slope. {name} melts a path through the snow with a warm golden glow, keeps the passengers warm, and guides the lost skiers home with a light like a lighthouse. Bolt plows the tracks and Comet follows the skiers\' trail. Ending: everyone drinks hot cocoa in the cosy ski lodge, and the team watches the snow sparkle under the stars. Values: warmth, helping, never giving up. Nobody gets hurt.',
    fallback: {
      title: '{name} the Frost Flyer and the Snowy Mountain',
      pages: [
        {
          text: 'A giant blizzard swirled over Snowpeak Mountain, and the little red train got stuck in the snow.',
          scene: 'a red mountain train half-buried in deep snow in a howling blizzard, passengers looking out of fogged windows, {name} flying in through the snowflakes in the rescue suit; cinematic wide shot',
          motion: 'snow swirls wildly, the hero appears through the storm, cape flapping',
        },
        {
          text: '{name} glowed warm and golden and melted a path through the snow for the train.',
          scene: '{name} hovering in front of the train with a warm golden glow around the hands, snow melting into a clear path along the tracks, Bolt plowing snow ahead; epic shot',
          motion: 'golden light spreads, snow melts away, the train wheels start to turn',
        },
        {
          text: 'Inside, the passengers were cold, so {name} filled the train with a cosy golden warmth.',
          scene: 'inside a train carriage, {name} smiling while a soft golden glow fills the air, passengers wrapped in blankets smiling and warming their hands; warm close-medium shot',
          motion: 'the glow spreads through the carriage, frost on the windows melts away',
        },
        {
          text: 'But some skiers were lost on the slope! Comet put a nose to the snow and followed their trail.',
          scene: 'Comet the rescue dog in an orange vest sniffing a trail through deep snow, {name} flying above with a bright beam of light cutting through the blizzard; dramatic shot',
          motion: 'Comet bounds through the snow, the light beam sweeps across the slope',
        },
        {
          text: 'There they were! {name} shone like a lighthouse and guided every skier safely down the mountain.',
          scene: '{name} floating above a snowy slope glowing like a lighthouse, a line of happy skiers following the light down toward a lodge with warm windows; wide shot',
          motion: 'the skiers glide down in a line following the glow, snowflakes sparkle in the light',
        },
        {
          text: 'Everyone sipped hot cocoa in the cosy lodge. "Thank you, Skyguard Squad!" and the stars twinkled over the snow.',
          scene: '{name}, Bolt and Comet in a cosy wooden ski lodge by a crackling fireplace with happy skiers and train passengers holding mugs of cocoa, starry snowy mountains through the window; heroic warm wide shot',
          motion: 'everyone raises their mugs, the fire flickers, camera slowly pulls back through the window into the starry night',
        },
      ],
    },
  },
  {
    id: 'tornado',
    label: 'Tornado Rescue',
    tagline: 'A giant twister heads straight for a county fair',
    heroTitle: 'the Wind Rider',
    power: 'can spin the air and fly at super speed, turning twisters the other way',
    look: 'wide open farmland and a colourful county fair with a Ferris wheel, a huge dark tornado on the horizon, green-grey storm sky, wheat fields bending in the wind',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) when a giant tornado heads toward a county fair. {name} flies circles at super speed to spin the twister the opposite way, Bolt helps everyone into the storm shelter, Comet herds runaway farm animals into the barn, and {name} catches a Ferris wheel car that comes loose. Ending: the tornado fades into a gentle breeze, the fair lights come back on, and the team rides the Ferris wheel with everyone cheering. Values: quick thinking, courage, teamwork. Nobody gets hurt.',
    fallback: {
      title: '{name} the Wind Rider and the Great Twister',
      pages: [
        {
          text: 'The county fair was full of fun, until a giant twister appeared on the horizon!',
          scene: 'a colourful county fair with a Ferris wheel and families, a huge dark tornado on the horizon under a green-grey sky, {name} in the rescue suit looking up from the fairground; cinematic wide shot',
          motion: 'the tornado swirls in the distance, balloons blow away, the hero steps forward bravely',
        },
        {
          text: '"Everyone to the shelter!" beeped Bolt, as {name} shot into the sky like a rocket.',
          scene: 'Bolt the silver robot guiding families toward a storm shelter door, {name} launching straight up into the dark sky leaving a teal light trail; dynamic action shot',
          motion: 'families hurry to the shelter, the hero blasts upward, wind whips the fair tents',
        },
        {
          text: 'A Ferris wheel car came loose, but {name} zoomed in and caught it in midair.',
          scene: '{name} flying beside a big Ferris wheel holding a loose gondola with two smiling kids inside, the wind roaring around them; dramatic close-medium shot',
          motion: 'the gondola swings loose, the hero catches it and flies it safely to the ground',
        },
        {
          text: 'Comet raced around the farm and herded the runaway cows, pigs and goats safely into the barn.',
          scene: 'Comet the rescue dog in an orange vest running beside a group of cows, pigs and goats heading into a big red barn, wheat bending in the wind; lively medium shot',
          motion: 'the animals trot into the barn, Comet barks happily and the barn doors close',
        },
        {
          text: 'Then {name} flew around and around the twister so fast that it spun the other way and shrank away.',
          scene: '{name} flying in a blazing teal spiral around a huge tornado over the fields, the twister weakening and breaking apart into soft clouds; epic wide shot',
          motion: 'the hero circles faster and faster, the tornado slows and fades into a breeze',
        },
        {
          text: 'The sun came out, the fair lights blinked on, and everyone cheered, "Skyguard Squad saved the fair!"',
          scene: '{name}, Bolt and Comet waving from the top of the Ferris wheel at golden sunset, the fair lit up below with cheering families; heroic team pose, wide shot',
          motion: 'the Ferris wheel turns slowly, fair lights twinkle, camera rises into the golden sky',
        },
      ],
    },
  },
  {
    id: 'volcano',
    label: 'Volcano Rescue',
    tagline: 'A sleeping volcano wakes up next to an island town',
    heroTitle: 'the Ember Guard',
    power: 'can turn hot lava into cool stone with a blast of glowing teal light',
    look: 'a tropical island with a smoking volcano, glowing orange lava flowing down green slopes, a harbour town with colourful houses and boats, sunset sky full of ash clouds',
    brief:
      '{name} leads the Skyguard Squad (Bolt the rescue robot and Comet the rescue dog) when a sleeping volcano wakes up next to an island town. {name} turns a lava river into cool stone to protect the houses, builds a stone wall to guide the lava into the sea, and flies the last boat full of families safely across the harbour. Bolt helps load the ferries and Comet finds a lost parrot. Ending: the volcano goes quiet, the town is safe, and the team watches the stars rise over the calm sea. Values: bravery, protecting a community, teamwork. Nobody gets hurt.',
    fallback: {
      title: '{name} the Ember Guard and the Waking Volcano',
      pages: [
        {
          text: 'The ground rumbled on Coral Island. The old volcano was waking up!',
          scene: 'a tropical island with a smoking volcano and glowing lava starting to flow, a colourful harbour town below, {name} in the rescue suit flying in over the sea with Bolt and Comet; cinematic wide shot',
          motion: 'the volcano puffs smoke, lava glows, the team flies in fast over the waves',
        },
        {
          text: 'A river of glowing lava rolled toward the town, so {name} blasted it with cool teal light.',
          scene: '{name} hovering above a slope, both hands sending a beam of teal light onto a lava river that turns into dark cool stone; epic low-angle shot',
          motion: 'the beam hits the lava, it hisses into steam and hardens into stone',
        },
        {
          text: 'At the harbour, Bolt helped every family onto the ferries, carrying bags and babies with care.',
          scene: 'Bolt the silver robot helping families board ferries at a busy harbour, carrying suitcases, a parent holding a baby smiles at him, sunset sky with ash clouds; medium wide shot',
          motion: 'families step onto the ferry, Bolt lifts luggage aboard, the ferry horn sounds',
        },
        {
          text: 'Comet heard a squawk and found a little lost parrot hiding in a palm tree.',
          scene: 'Comet the rescue dog looking up at a bright green parrot in a palm tree, {name} reaching up to let the parrot hop onto a gloved hand; close-medium shot',
          motion: 'the parrot flutters down onto the hero\'s hand, Comet wags happily',
        },
        {
          text: 'Then {name} raised a giant stone wall that guided the last of the lava safely into the sea.',
          scene: '{name} standing on a hillside raising a tall glowing stone wall that steers a lava flow away from the town and into the ocean, steam rising from the water; dramatic wide shot',
          motion: 'the wall rises from the ground, the lava turns aside and flows into the sea in a cloud of steam',
        },
        {
          text: 'The volcano fell asleep again, and the town was safe. "Thank you, Skyguard Squad!" everyone cheered.',
          scene: '{name}, Bolt, Comet and the parrot standing on the beach as families return to the safe harbour town, the quiet volcano behind, stars rising over a calm sea; heroic team pose, wide shot',
          motion: 'families wave from the boats, stars appear, camera pulls back over the peaceful island',
        },
      ],
    },
  },
];

export const findRescueTemplate = (id: string | null | undefined): RescueTemplate | undefined =>
  RESCUE_TEMPLATES.find((t) => t.id === id);

const fillName = (s: string, name: string): string => s.replace(/\{name\}/g, name || 'our hero');

/** Full brief for the story writer: team, suit, power, mission and rules. */
export function buildRescueBrief(t: RescueTemplate, name: string): string {
  return fillName(
    [
      t.brief,
      `Team: ${RESCUE_SQUAD.name}, based at ${RESCUE_SQUAD.base}. Teammates: ${RESCUE_SQUAD.teammates.join('; ')}.`,
      `{name}'s hero name is "${t.heroTitle}" and {name} ${t.power}.`,
      `{name} wears ${RESCUE_SQUAD.suit} on every page.`,
      'Tell it like a cinematic superhero team movie: alarm, briefing, flight to the disaster, big hero moments, everyone saved, team pose at the end.',
      'Completely original: do not use any existing superhero names, teams, characters, logos or catchphrases. No villains, no weapons, nobody hurt, nothing too scary for young children.',
    ].join(' '),
    name,
  );
}

/** Picture prompt pieces for one page (suit + mission look + team look). */
export function rescueSceneLook(t: RescueTemplate): string {
  return `${t.look}; ${RESCUE_SQUAD.look}`;
}

/** The hand-written story with {name} filled in. */
export function fillRescueStory(t: RescueTemplate, name: string): { title: string; pages: HeroStoryPage[] } {
  return {
    title: fillName(t.fallback.title, name),
    pages: t.fallback.pages.map((p) => ({
      text: fillName(p.text, name),
      scene: fillName(p.scene, name),
      motion: fillName(p.motion, name),
    })),
  };
}
