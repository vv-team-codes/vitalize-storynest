// Themed hero storybooks (user, 18 Dec 2026): one theme per book,
// inspired by the KINDS of earth-saving rescues found in superhero
// films (meteor, runaway train, falling plane, collapsing bridge ...),
// but 100% original: no Marvel / DC names, characters, costumes,
// places, lines or plots. Disasters and accidents only, no villains,
// nobody hurt. Draft outlines; the page writer expands each beat into
// a narrated page with two pictures (wide action + emotional close-up).
// BACKEND / CODE ONLY: not imported by any page.

export type HeroPowerKind = 'flight' | 'speed' | 'strength' | 'water' | 'light' | 'tech';

export interface HeroTheme {
  id: string;
  label: string;
  heroTitle: string;
  power: HeroPowerKind;
  powerLine: string;
  /** Default suit colours (parent may change them). */
  suitColours: string;
  setting: string;
  /** Story beats in order: origin, problem, rising danger, climax, aftermath. */
  beats: string[];
}

const ORIGIN = [
  'Ordinary day: {name} helps someone small at home or school; a hint of the coming problem appears.',
  'The gift: a mysterious event gives {name} the power; wonder and a little fear.',
  'Transformation: the suit forms for the first time; {name} tests the power and laughs.',
];

const t = (id: string, label: string, heroTitle: string, power: HeroPowerKind, powerLine: string,
  suitColours: string, setting: string, mission: string[]): HeroTheme =>
  ({ id, label, heroTitle, power, powerLine, suitColours, setting, beats: [...ORIGIN, ...mission] });

export const HERO_THEMES: HeroTheme[] = [
  t('meteor', 'Meteor Shower', 'the Star Catcher', 'flight', 'flies faster than wind and catches falling rocks in glowing nets of light',
    'midnight blue with silver star trails', 'a hill town under a sky full of shooting stars',
    ['Alarm: scientists see a rain of meteors heading for the town.', 'Plan: {name} calms frightened families and guides them to shelter.', 'Climax: {name} flies into the sky and catches the biggest meteor before it lands.', 'Small save: a child\'s kite tangled in sparks is rescued.', 'Aftermath: the meteor becomes a museum stone; the town celebrates under a clear sky.']),
  t('train', 'Runaway Train', 'the Rail Runner', 'speed', 'runs faster than any train and can stop moving machines with a glowing touch',
    'red and gold with lightning-quick white stripes', 'a mountain railway full of tunnels and bridges',
    ['Alarm: a passenger train loses its brakes on the mountain line.', 'Chase: {name} races alongside, checking every carriage.', 'Danger: the track ends at a broken bridge ahead.', 'Climax: {name} plants both feet and slowly stops the train inches from the edge.', 'Aftermath: passengers carry {name} on their shoulders; the driver says thank you.']),
  t('plane', 'Falling Plane', 'the Sky Shield', 'flight', 'flies and lifts huge things gently with a cushion of air',
    'sky blue and white with a silver cape', 'clouds above a busy coastal city',
    ['Alarm: a passenger plane\'s engines stop above the city.', 'Flight: {name} soars up through the clouds to meet it.', 'Climax: {name} holds the wing and glides the plane down.', 'Landing: the plane touches down softly on the runway.', 'Aftermath: a little passenger gives {name} a drawing of the rescue.']),
  t('bridge', 'Collapsing Bridge', 'the Iron Heart', 'strength', 'has gentle super strength and can hold up anything heavy',
    'forest green and bronze armour', 'a giant bridge over a wide river at rush hour',
    ['Alarm: cracks spread across the bridge full of cars and a school bus.', 'Action: {name} holds up the sinking road.', 'Rescue: families walk to safety while {name} holds strong.', 'Climax: the last car, the school bus, crosses just in time.', 'Aftermath: engineers rebuild the bridge; the children wave to {name}.']),
  t('ship', 'Sinking Ship', 'the Tide Guardian', 'water', 'calms waves and shapes water into platforms and walls',
    'ocean teal and pearl white', 'a stormy sea and a big ferry in trouble',
    ['Alarm: a ferry hits rocks in a storm and starts tilting.', 'Action: {name} raises the waves into a calm platform.', 'Rescue: passengers walk across the water bridge to lifeboats.', 'Climax: {name} pushes the ferry off the rocks and back to harbour.', 'Aftermath: the captain salutes {name} as the sun rises.']),
  t('dam', 'Dam Burst', 'the River Keeper', 'water', 'holds back rivers and guides water where it is safe',
    'deep blue and silver', 'a valley village below a giant dam',
    ['Alarm: the old dam starts leaking after heavy rains.', 'Warning: {name} rings the village bell and guides people uphill.', 'Climax: the wall breaks and {name} holds the wave back.', 'Guide: {name} turns the water into the empty fields.', 'Aftermath: the village is safe and the fields bloom.']),
  t('blackout', 'City Blackout', 'the Spark Guardian', 'light', 'makes light and electricity from the palms',
    'violet and glowing yellow', 'a huge city suddenly dark at night',
    ['Alarm: the whole city loses power; traffic lights go dark.', 'Help: {name} lights the crossings and guides traffic.', 'Hospital: {name} powers the children\'s ward.', 'Climax: {name} restarts the giant power station.', 'Aftermath: the city lights up and cheers from every window.']),
  t('wildfire', 'Wildfire', 'the Frost Wind', 'water', 'blows cool frost-wind and makes rain clouds',
    'ice white and sky blue', 'a forest town in a hot, dry summer',
    ['Alarm: a wildfire spreads toward a summer camp.', 'Action: {name} blows frost-wind to open an escape path.', 'Rescue: children and animals are led to the lake.', 'Climax: {name} builds a giant rain cloud over the forest.', 'Aftermath: firefighters and {name} plant new trees.']),
  t('tsunami', 'Giant Wave', 'the Wave Rider', 'water', 'rides and flattens giant waves',
    'turquoise and sand gold', 'a sunny beach town by the sea',
    ['Alarm: the sea pulls back; a giant wave is coming.', 'Warning: {name} races along the beach moving everyone to high ground.', 'Climax: {name} spreads the wave into a gentle ripple.', 'Rescue: a fisher boat is carried safely to shore.', 'Aftermath: the beach festival goes on with {name} as guest of honour.']),
  t('storm', 'Giant Storm', 'the Storm Shield', 'light', 'catches lightning in a glowing shield',
    'storm grey and electric blue', 'a city under a huge thunderstorm',
    ['Alarm: lightning knocks out the city and strands a cable car.', 'Action: {name} catches lightning before it strikes.', 'Rescue: the cable car is flown down safely.', 'Climax: the caught lightning restarts the hospital power.', 'Aftermath: the storm clears into a starry night.']),
  t('volcano', 'Volcano', 'the Ember Guard', 'strength', 'turns lava to stone and raises stone walls',
    'charcoal black and lava orange', 'a tropical island with a waking volcano',
    ['Alarm: the volcano rumbles awake.', 'Evacuation: {name} helps families onto ferries.', 'Danger: a river of lava rolls toward the town.', 'Climax: {name} raises a stone wall guiding the lava into the sea.', 'Aftermath: the island celebrates with dancing on the beach.']),
  t('earthquake', 'Earthquake', 'the Quake Keeper', 'strength', 'steadies the ground and holds up falling buildings',
    'earth brown and gold', 'a busy city with a harbour bridge and old library',
    ['Alarm: the city shakes and buildings creak.', 'Action: {name} holds the harbour bridge steady.', 'Rescue: {name} lifts the library roof while children walk out.', 'Climax: {name} sends a calming wave through the ground.', 'Aftermath: neighbours rebuild together, stronger than before.']),
];

export const findHeroTheme = (id: string): HeroTheme | undefined => HERO_THEMES.find((x) => x.id === id);
