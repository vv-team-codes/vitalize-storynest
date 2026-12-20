// Collapsing Bridge: hand-written story (20 Dec 2026), following the
// person's correction brief chapter by chapter. Original characters only.
import type { ThemeStory } from '../heroThemeStories';
import { pic } from './helpers';

const TARA = 'Tara, a little girl about 6 years old with two black braids, a red backpack and a yellow raincoat';
const BUS = 'a bright yellow school bus full of waving children';

export const BRIDGE_STORY: ThemeStory = {
  themeId: 'bridge',
  source: 'hand',
  title: '{name}: The Iron Heart',
  heroTitle: 'the Iron Heart',
  subtitle: 'A Collapsing Bridge Adventure',
  powerLine: 'has gentle super strength and can hold up anything heavy',
  defaultSuitColours: 'forest green and bronze armour',
  cast: [TARA, BUS],
  cover: pic('suit',
    '{name} standing heroically on the road of a giant steel suspension bridge at sunset, fists at the sides, cape flowing, the towers and cables rising behind',
    'brave and confident, chin up, a determined half smile, looking just past the camera',
    'heroic low-angle movie-poster shot, full body, hero centred in the upper two thirds',
    'golden sunset behind the bridge towers, glow from the chest light, warm haze'),
  back: {
    ...pic('suit',
      '{name} sitting on top of a bridge tower at night, looking out over the repaired bridge and the twinkling city lights',
      'peaceful and proud, a soft happy smile in profile',
      'wide calm shot from behind and to the side',
      'deep blue night, warm city lights, soft glow from the chest light'),
    blurb: 'When the great Harbour Bridge begins to crack at rush hour, one kind kid with a brand-new power must hold it together long enough for everyone to get home. Every hero starts as a kid with a kind heart.',
  },
  pages: [
    {
      heading: 'An Ordinary Day',
      narration: 'Every morning, {name} walked across the great Harbour Bridge on the way to school. It was the biggest bridge in the city, with tall towers and steel cables that hummed in the wind. Today, a little girl called Tara was crying on the walkway. Her red backpack had a broken strap, and all her crayons had rolled across the path. {name} knelt down, picked up every crayon and tied the strap with a neat double knot. Tara smiled through her tears. As they walked on, {name} heard a strange sound under their feet: a low, tired groan, like the old bridge was hurting.',
      dialogue: '"There you go, Tara. Good as new. Hey... did you hear that?"',
      wide: pic('everyday', '{name} kneeling on the pedestrian walkway of a giant steel suspension bridge in the morning, tying the broken strap of a little girl\'s red backpack while crayons lie scattered on the path; cars drive past and a thin crack runs along the edge of the walkway', 'kind and helpful, a gentle smile, eyes on the backpack strap', 'wide establishing shot along the walkway, 35mm lens feel', 'soft morning sunlight, light mist over the river'),
      close: pic('everyday', '{name} on the bridge walkway looking down at a thin crack in the concrete, the little girl holding the child\'s hand', 'puzzled and a little worried, eyebrows drawn together, head tilted, listening', 'close-up of the face, the crack softly visible below', 'cool morning light, mist behind'),
    },
    {
      heading: 'The Gift',
      narration: 'That evening, {name} went back to look at the crack. The sky turned purple, and the river shone like a mirror. Suddenly, a ball of golden light rose out of the water and floated up to the walkway. It hummed softly, warm as a hug. {name} knew it was not wise to touch strange glowing things, but the light seemed to be waiting. {name} reached out, and the light sank into both hands. A rush of heat filled every muscle. {name} grabbed the railing to steady up, and the thick steel bar bent like soft clay. {name} gasped and let go.',
      dialogue: '"Whoa! I did not mean to do that! What is happening to me?"',
      wide: pic('everyday', '{name} on the empty bridge walkway at dusk, a glowing ball of golden light rising from the river and floating toward the child\'s outstretched hands', 'amazed and a little scared, eyes very wide, lips parted, one hand reaching out slowly', 'dramatic wide shot from the river side looking up at the bridge', 'purple dusk sky, warm golden glow from the light ball'),
      close: pic('everyday', '{name} staring at both hands glowing with golden light, a section of steel railing bent beside them', 'shocked wonder: wide eyes with golden reflections, eyebrows raised high, mouth open', 'tight close-up of the face and glowing hands', 'golden glow lighting the face from below, dusk behind'),
    },
    {
      heading: 'The Transformation',
      narration: 'The golden light was not finished. It spun around {name} like a whirlwind of sparks, faster and faster, until it turned a brilliant electric blue. Piece by piece, a suit formed out of the light: {suit}. Last of all, a round chest light flickered on, glowing like a steady heart. {name} looked down in amazement. The suit felt light and strong at the same time, like it had always been there, just waiting. In the reflection of a car window, {name} saw a real superhero looking back. The name came all by itself.',
      dialogue: '"The Iron Heart. That is who I am now."',
      wide: pic('transforming', '{name} on the bridge at dusk inside a spinning whirlwind of electric-blue light as the armoured hero suit forms piece by piece over the everyday clothes, sparks swirling, the bridge cables lit blue', 'astonished delight, arms spread wide, hair lifted by the energy, a gasp turning into a grin', 'dramatic low-angle wide shot, the energy vortex filling the frame', 'brilliant blue energy light, purple sky, glowing particles'),
      close: pic('suit', '{name} in the finished hero suit looking down at the glowing round chest light', 'awe and pride, a breathless smile, eyes shining', 'close-up from slightly below', 'glowing chest light on the face, city lights behind'),
    },
    {
      heading: 'Learning the Power',
      narration: 'Super strength is wonderful, but it is not easy. The next morning, {name} practised in the old train yard where nobody could see. The first try at lifting a crate sent it flying over a fence. The second try squashed it flat. {name} learned to breathe slowly, lift gently and set things down softly, like holding a baby bird. By lunchtime, {name} could raise a rusty train carriage above their head and lower it without a single bump. Even better, {name} could catch a falling ball without crushing it. Strength, {name} decided, was really about control.',
      dialogue: '"Slow and gentle. Strong does not mean rough."',
      wide: pic('suit', '{name} in the hero suit in an empty old train yard, lifting a rusty train carriage high above their head with both arms, gravel and dust drifting down', 'focused and careful, tongue slightly out in concentration, knees bent, arms steady', 'low-angle wide shot showing the size of the carriage', 'bright morning sun, dusty golden air'),
      close: pic('suit', '{name} in the hero suit gently holding a small ball in one gloved hand, a squashed wooden crate behind', 'proud and relieved, a happy grin, eyes on the unbroken ball', 'medium close-up', 'warm morning light'),
    },
    {
      heading: 'The First Small Rescue',
      narration: 'On the way home, {name} heard a tiny, scared meow. A grey kitten was stuck at the very top of a tall tree in the park, clinging to a thin branch that bent in the wind. A little boy stood below, holding an empty collar and crying. {name} jumped, landed softly on a thick branch, and stretched out one gloved hand. The kitten shivered. {name} waited, speaking quietly, until it crept forward into their palm. Back on the ground, the boy hugged his kitten so tightly that it squeaked. Helping felt even better than flying through the trees.',
      dialogue: '"It is okay, little one. I have got you. Let us go home."',
      wide: pic('suit', '{name} in the hero suit balanced high in a tall leafy park tree, reaching out a gloved hand toward a small grey kitten on a thin branch, a little boy watching from below', 'calm and gentle, a soft encouraging smile, body leaning carefully forward', 'wide shot from below looking up into the tree', 'dappled afternoon sunlight through green leaves'),
      close: pic('suit', '{name} in the hero suit kneeling and handing a small grey kitten to a happy little boy', 'warm and kind, a big gentle smile, soft eyes', 'eye-level close-up, the boy softly out of focus', 'warm golden afternoon light'),
    },
    {
      heading: 'Snapping Steel',
      narration: 'The next afternoon, at rush hour, the great Harbour Bridge was packed with cars, buses and a yellow school bus full of children. Then a terrible sound rang across the river: CRACK! One of the thick steel cables snapped and whipped through the air. The road shook. A long crack ran across the middle of the bridge, and the deck began to sag toward the water. Drivers hit their brakes. Horns blared. Inside the school bus, the children pressed their faces to the windows, and right at the front sat Tara, holding her red backpack tight. {name} was already running.',
      dialogue: '"Tara is on that bus. Hold on, everyone. I am coming!"',
      wide: pic('everyday', 'a giant steel suspension bridge at rush hour as a thick hanger cable snaps and a long crack splits the road, the middle of the deck sagging, cars stopped with headlights on and a yellow school bus in the middle; {name} small in the foreground on the riverbank, running toward the bridge', '{name} alarmed and determined, sprinting, eyes fixed on the bridge', 'epic wide shot from the riverbank', 'grey overcast light, dust in the air, headlights glowing'),
      close: pic('everyday', '{name} on the riverbank staring up at the cracking bridge, the yellow school bus visible far behind', 'shocked and worried, mouth open, eyebrows raised, then jaw setting with courage; NOT smiling', 'tight close-up, shallow depth of field', 'cool grey light with dust haze'),
    },
    {
      heading: 'The Hero Rises',
      narration: 'Blue light burst around {name}, and in a heartbeat the Iron Heart stood on the riverbank. With one mighty jump, the hero landed on a steel beam right under the sinking road. The whole bridge was sliding down, slowly, like a giant falling asleep. {name} pressed both hands against the underside of the deck and pushed. The steel groaned. The concrete cracked. {name}\'s boots dug into the beam. And then, inch by inch, the road stopped falling. Above, the drivers felt the bridge go still. The Iron Heart was holding up the bridge.',
      dialogue: '"I have got it! Nobody move too fast. Stay calm!"',
      wide: pic('suit', '{name} in the hero suit standing on a steel beam underneath the sagging road deck of the giant bridge, both arms raised overhead with palms pressed flat against the underside of the deck, holding the whole bridge up; cracked concrete and bent girders above, the river far below', 'enormous effort and courage: teeth gritted, eyes fierce, every muscle straining, legs braced wide', 'dramatic low angle from below looking up at the hero and the bridge', 'grey sky through the gaps, glow from the chest light on the steel, dust falling'),
      close: pic('suit', '{name} in the hero suit with both hands pressed against a huge steel girder overhead', 'straining but steady: brows furrowed, jaw clenched, eyes locked upward', 'tight close-up from slightly below', 'glowing chest light on the face, shadowy steel above'),
    },
    {
      heading: 'The Great Rescue',
      narration: 'While the Iron Heart held the bridge, help arrived. Fire engines raced to both ends with their lights flashing. Police officers waved the drivers out of their cars. Families walked carefully toward the shore, holding hands, carrying babies and backpacks. A grandmother leaned on a firefighter\'s arm. A dad lifted his son onto his shoulders. Everyone moved slowly, so the bridge would not shake. From underneath, {name} could feel every footstep, like the bridge was breathing. "Keep going," {name} whispered. "Just a little more." The road was nearly empty now. Only the school bus was left.',
      dialogue: '"You are doing great! Keep walking. Nice and slow!"',
      wide: pic('suit', 'families walking safely along the bridge walkway toward the shore, holding hands, firefighters and police helping, fire engines with flashing lights at the end of the bridge; {name} in the hero suit visible beneath the deck, still holding it up', 'the people relieved and careful; {name} strong and steady', 'wide shot along the bridge toward the shore', 'flashing red and blue lights, grey evening sky, warm headlights'),
      close: pic('suit', '{name} in the hero suit under the bridge, looking up through a gap in the deck at the people walking to safety', 'determined and caring, a small encouraging smile despite the strain', 'close-up through steel girders', 'glowing chest light, flashing emergency lights above'),
    },
    {
      heading: 'When It Felt Too Big',
      narration: 'Then another cable snapped. The bridge lurched, and the whole weight crashed onto {name}\'s shoulders. {name}\'s knees bent. Their arms shook. For the first time, the Iron Heart was truly afraid. Maybe a kid could not hold something this huge. Maybe it was too big. Then, through a gap in the road, {name} saw the yellow school bus. Tara was looking down, right at {name}, with both hands pressed against the window. She was not crying. She was waving. {name} remembered her crayons, and the kitten, and the warm feeling of helping. Heroes are not people who never feel scared. Heroes keep going anyway.',
      dialogue: '"I am scared. But I am not giving up. Not today."',
      wide: pic('suit', '{name} in the hero suit under the bridge, down on one knee on the steel beam, still holding the deck up with both arms, through a gap above a yellow school bus with children at the windows', 'exhausted and frightened, sweat on the forehead, eyes shining, then a spark of new courage', 'dramatic low-angle shot, the heavy bridge pressing down', 'dim grey light, dust, chest light flickering bravely'),
      close: pic('suit', '{name} in the hero suit, face close, looking up with tired but determined eyes', 'tired, scared, then brave: trembling lips pressed together, eyes filling with resolve', 'very tight close-up', 'soft chest light glow on a tired face'),
    },
    {
      heading: 'The Final Stand',
      narration: 'The Iron Heart took the deepest breath of their life. The chest light blazed brighter than ever. With a mighty roar, {name} stood up straight and pushed the whole bridge back up, level with the road. "Go now!" {name} shouted. The bus driver pressed the pedal. The yellow school bus rolled across the cracked road, over the very spot where {name} was holding everything together. Ten metres. Five metres. Two metres. The back wheels bumped onto solid ground, and the children cheered so loudly that the seagulls flew away. Everyone was safe.',
      dialogue: '"GO! Drive now! I will hold it!"',
      wide: pic('suit', '{name} in the hero suit standing tall on a steel beam under the bridge, both arms locked overhead holding the cracked road deck level while a yellow school bus full of children drives across it above, the chest light blazing bright', 'heroic and fierce, roaring with effort, eyes blazing with determination, body fully stretched', 'epic low-angle wide shot showing the hero underneath and the bus crossing above', 'bright glow from the chest light, golden light breaking through the clouds'),
      close: pic('suit', '{name} in the hero suit holding the bridge overhead, glowing chest light reflected in the eyes', 'fierce courage turning into joy as the bus reaches safety', 'tight heroic close-up from below', 'brilliant blue light and warm sunbeams'),
    },
    {
      heading: 'The City Thanks Its Hero',
      narration: 'When the last person was safe, cranes and engineers rolled onto the bridge. They fixed new steel beams under the road and bolted strong new cables into place, and only then did {name} slowly let go. The bridge held. The crowd on the shore burst into cheers. Children ran forward waving homemade signs that said THANK YOU, IRON HEART! Tara climbed off the bus and gave {name} the biggest hug in the world. The mayor shook {name}\'s gloved hand, and a firefighter saluted. {name} felt shy, proud and happy all at once.',
      dialogue: '"I could not have done it alone. Everyone helped today."',
      wide: pic('suit', 'the repaired bridge in soft sunlight with engineers, cranes and new steel beams in place; on the shore a cheering crowd of families and children waving handmade thank-you signs as {name} in the hero suit stands in the middle being hugged by the little girl in the yellow raincoat', 'joyful, shy and proud, a big warm smile', 'wide celebration shot from the shore', 'warm midday sunlight breaking through silver fog'),
      close: pic('suit', '{name} in the hero suit hugging the little girl Tara, children cheering behind', 'pure happiness, eyes closed in a big smile', 'warm close-up', 'soft golden sunlight'),
    },
    {
      heading: 'The Hero Next Door',
      narration: 'That night, {name} was back home in ordinary clothes, sitting by the bedroom window. Far away, the Harbour Bridge glowed with new lights, strong and safe again. Nobody at school would guess that the Iron Heart sat next to them in class. Tomorrow there would be homework, breakfast and a lost shoe to find, just like always. But deep inside, a quiet blue warmth hummed, ready for the next time someone needed help. {name} smiled up at the stars. Being a hero was never really about super strength. It was about a kind heart that always shows up.',
      dialogue: '"Whenever someone needs help, I will be there."',
      wide: pic('everyday', '{name} in everyday clothes sitting by an open bedroom window at night, looking out at the distant repaired suspension bridge glowing with lights under a starry sky', 'peaceful and thoughtful, a soft proud smile', 'wide cosy shot from inside the bedroom', 'cool starlight, warm lamp glow, distant bridge lights'),
      close: pic('everyday', '{name} in everyday clothes resting their chin on folded arms at the window, a faint blue glow in their eyes', 'content and dreamy, a gentle secret smile', 'intimate close-up', 'soft moonlight and warm lamp light'),
    },
  ],
};
