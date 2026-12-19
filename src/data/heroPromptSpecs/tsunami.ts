// Giant Wave - The Wave Rider: the person's cinematic prompt spec (19 Dec 2026), kept word for word.
// Suit colours, the child's face and the 12-page layout are adapted at runtime
// by src/engines/heroPromptSpec.ts, so do not edit the wording here to change colours.
import type { HeroPromptSpec } from './types';

export const TSUNAMI_SPEC: HeroPromptSpec = {
  themeId: "tsunami",
  label: "Giant Wave",
  heroTitle: "The Wave Rider",
  style: "hyper-realistic cinematic photography, 8K IMAX aquatic blockbuster still, authentic fluid water volume and translucent sunlight scatter, crisp natural grain",
  suitWear: "glistening salt-water sheen across joints, fine sparkling sea mist beads across shoulders",
  negative: "cartoon, anime, smooth plastic CG wave, surf comic pose, dry suit in ocean, extra limbs, distorted hands, text, watermark, logo, blurry face",
  beats: [
    {
      title: "The Vanishing Sea",
      stage: "Inciting Crisis & Arrival",
      scene: "Eerie spine-tingling coastal wide shot looking out across a wide exposed beach where ocean water has ominously sucked completely far back over gleaming wet shells and stranded kelp. Towering miles out on the horizon rises a colossal dark emerald-black tsunami wall blotting out distant sunny sky and plunging the packed wooden pier and boardwalk hotels into massive cold looming shadow. Tiny silhouetted crowds scramble briskly uphill inland as the solitary hero in the red-and-gold suit sprints powerfully down exposed sand straight toward the advancing ocean wall.",
      camera: "epic ultra-wide beach establishing shot, 24mm anamorphic, low boardwalk perspective exaggerating overwhelming sheer height of incoming wave, razor-sharp foreground wet sand ripples extending clear across horizon tsunami crest",
      lighting: "unsettling abrupt transition from bright sunny coastal glare behind camera to towering freezing slate-blue shadow cast forward off advancing wall",
      palette: "ominous deep emerald, dark slate shadow, wet golden beach sand, bright sky cyan, crisp crimson and gold",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "On a sunny beach where the sea has drawn far back over wet shells and kelp, a tall dark-green wave rises far out on the horizon. Families walk calmly uphill with lifeguards guiding them. {hero} rises into the air above the empty sand, facing the distant wave with calm courage, cape lifting in the sea breeze.", camera: "wide beach establishing shot, 24mm anamorphic, low angle from the boardwalk, hero in the foreground, the wave small and distant on the horizon", lighting: "bright coastal sun behind the camera with a cool shadow far out at sea" },
    },
    {
      title: "Splitting the Crest",
      stage: "Peak Action & Climax",
      scene: "Exhilarating IMAX action tracking photograph set directly on the roaring face of the colossal vertical 120-foot translucent ocean wave just outside the coastal pier. Skimming diagonally at blinding velocity straight across curling glassy blue-green water, the hero in the glistening red-and-gold suit blasts a ferocious white spray rooster-tail wake while thrusting outstretched armored forearms sharply forward, radiating a subtle pressurized refractive amber-gold shock cone that cracks and diverts the curling crest wide apart away from shoreline buildings.",
      camera: "sweeping aerial action close-wide shot, 28mm cinema lens, dramatic tilting barrel perspective tucked inside towering glowing green water curtain, hyper-detailed crisp suspended sea droplets, sharp water refraction curves, slight velocity blur along outer edges",
      lighting: "magnificent sunlit emerald translucency glowing intensely through towering liquid wave crest overhead, blazing airborne rainbow mist bursting off shockwave deflection",
      palette: "translucent jade emerald, bright sunlit crest white, refraction gold, crimson armor, cool sunlit sky blue",
      // Filter-friendly version (approved 19 Dec 2026); the original above is kept.
      safe: { scene: "Far out at sea, {hero} skims across the face of a tall glassy blue-green wave, arms forward, a shimmering golden ripple turning the crest into a gentle curl that rolls back out to sea, sparkling spray and a small rainbow in the air, the town and pier far away and safe.", camera: "sweeping aerial action shot, 28mm, hero sharp in the foreground against the translucent wave", lighting: "sunlight glowing through the green water, rainbow mist" },
    },
    {
      title: "Gentle Foam on Shore",
      stage: "Heroic Resolution & Aftermath",
      scene: "Breathtaking peaceful late-afternoon coastal photograph. Gentle turquoise surf laps softly in delicate white foam bubbles over clean smooth intact beach sand beside the dry unbroken wooden pier where amazed townspeople slowly gather along railings. Standing ankle-deep in mirror-bright shallow water facing calm sunlit horizon, the drenched hero catches breath calmly with hands relaxed at sides as drifting salty ocean spray glistens brilliantly with delicate rainbow highlights across water-beaded red-and-gold suit plates.",
      camera: "heroic serene wide composition, 50mm prime, just above sparkling wet mirror reflection of shoreline facing sunlit silhouette, crisp droplets glimmering on hero's shoulders and soft shimmering sunset sea bokeh",
      lighting: "warm expansive late afternoon golden sun glowing vividly off sparkling wet sand mirrors, soothing lingering ocean mist hanging light over boardwalk",
      palette: "warm sandy gold, serene coastal turquoise, frothy foam white, soft glowing sunset amber, crimson and gold",
    },
  ],
  writerNote: "The giant wave is seen from a distance and never reaches anyone; people are already walking safely uphill. The hero does not run toward the wave on foot; the hero flies or skims, shaping the water into a gentle curl that rolls back out to sea.",
};
