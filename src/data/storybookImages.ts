// Shared storybook image rules (16 Dec 2026, image-repetition fix).
// Book structure is exactly: front cover + story pages + back cover.
// Dedication / About the Author pages are REMOVED, so no page ever
// needs to reuse another page's picture. The front cover and the
// back cover each get their OWN generated image, so a book always
// generates storyPages + 2 images and credits must say so.

/** Estimated OpenRouter image price (~$0.067/image). Always shown
 * to the user labelled as an estimate. */
export const IMAGE_PRICE_USD_ESTIMATE = 0.067;

/** Mandatory non-story pages: front cover + back cover. */
export const COVER_PAGES = 2;

/** Images actually generated for a book: cover + story + back. */
export const bookImageCount = (storyPages: number): number =>
  storyPages + COVER_PAGES;

export interface StorybookCostEstimate {
  storyPages: number;
  totalPages: number;
  images: number;
  costUsd: number;
  label: string;
}

/** Credits formula: (story pages + 2 cover images) x ~$0.067 (stronger
 * face-identity model, 16 Dec 2026). 5 story pages = 7 images
 * ≈ $0.47; 10 = 12 ≈ $0.80; 15 = 17 ≈ $1.14. */
export const storybookCostEstimate = (storyPages: number): StorybookCostEstimate => {
  const images = bookImageCount(storyPages);
  const costUsd = images * IMAGE_PRICE_USD_ESTIMATE;
  return {
    storyPages,
    totalPages: storyPages + COVER_PAGES,
    images,
    costUsd,
    label:
      `Estimated cost: ~$${costUsd.toFixed(2)} ` +
      `(${images} images: front cover + ${storyPages} story + back cover)`,
  };
};

/** FACE LOCK = REFERENCE CHAIN, not prompt wording alone (user,
 * 16 Dec 2026: ~$5 of test books wasted because the earlier
 * prompt-only "face lock" did not hold the face; the face on the
 * first page must be the face on every page). Every generated
 * image after the first is sent to the model with THREE reference
 * images: (1) the original uploaded photo, (2) the FIRST finished
 * page of this same book — the identity anchor, this same child
 * already drawn — and (3) when one exists, the nearest finished
 * page in the same outfit state. See storybookExtraReferences.
 * Included in EVERY storybook image prompt (hero + occupations,
 * chapters, covers, safe retries); short form in video prompts. */
export const FACE_LOCK =
  'FACE LOCK — SAME CHILD, SAME AGE, EVERY PAGE: reference image 1 is the original uploaded photo of the child; ' +
  'reference image 2 is a close-up crop of that same child\'s face from the same photo. ' +
  'These two photo references are the sole authority for the child\'s identity. ' +
  'The child in this picture must be that exact same child at exactly the same age as in the photo — never older, never younger, no growing up between pages: ' +
  'copy the face shape, eyes, eyebrows, nose, smile, skin tone, ears and hairstyle from reference images 1 and 2 faithfully, recognisably the same person at ANY angle ' +
  '(front, side profile, three-quarter view, turned head). Render in a vibrant semi-realistic 3D children\'s storybook illustration style with natural proportions, rich cinematic lighting and fabric detail — never a flat 2D cartoon or generic face. ' +
  'Face fully visible and uncovered. Any further reference image is only a cropped character/outfit anchor from this book: copy only its illustration finish and (when this prompt says the outfit is the same) its costume design/emblem; NEVER copy any background, street, water, objects, bystanders or pose from any reference image, and draw the hero ONLY ONCE. ' +
  'Only the scene, pose and the stated outfit stage change; the face and age never change from the first page to the last.';

/** Extra references with the face crop FIRST (right after the full
 * photo), then the identity anchor + same-outfit page. Cap 3 extra
 * references (full photo + face crop + anchor + outfit page). */
export function withFaceCropReference(
  faceCrop: string | null | undefined,
  extra: string[],
  photo: string,
): string[] {
  const refs: string[] = [];
  for (const r of [faceCrop, ...extra]) {
    if (r && r !== photo && !refs.includes(r)) refs.push(r);
  }
  return refs.slice(0, 3);
}

/**
 * Extra reference images for one storybook picture, in order:
 * [identity anchor, nearest same-outfit page].
 * The identity anchor is the FIRST finished page of the book, so
 * every later page (story pages, front cover, back cover, safe
 * retries, Continue-my-storybook missing pages) is drawn from the
 * original photo PLUS the first page's face — never prompt-only,
 * and never a copy-of-a-copy chain that drifts page to page.
 * The first page itself returns [] (original photo only).
 * `index` is the chapter/stage being made; pass current.length
 * for covers. `outfitOf` gives a page's outfit state so the
 * second reference never puts the suit on a normal-dress page
 * (Ram book) or normal dress on a suit page.
 */
export function storybookExtraReferences(
  current: (string | null)[],
  index: number,
  outfitOf?: (pageIndex: number) => string,
): string[] {
  let anchor: string | undefined;
  for (let i = 0; i < current.length; i++) {
    if (i !== index && current[i]) { anchor = current[i]!; break; }
  }
  if (!anchor) return [];
  let sameOutfit: string | undefined;
  if (outfitOf && index > 0) {
    const want = outfitOf(Math.min(index, current.length - 1));
    for (let k = Math.min(index, current.length) - 1; k >= 0; k--) {
      if (current[k] && outfitOf(k) === want) { sameOutfit = current[k]!; break; }
    }
  }
  const refs = [anchor];
  if (sameOutfit && sameOutfit !== anchor) refs.push(sameOutfit);
  return refs.slice(0, 2);
}

/** Short face-lock for length-capped video prompts (same rule). */
export const FACE_LOCK_SHORT =
  'FACE LOCK: same child as the original photo at ANY angle (front, side profile, three-quarter, turned head) — same face shape, eyes, nose, skin tone and hair, recognisably the same person, never a different or generic face; face fully visible and uncovered.';

/** No blank box/frame/panel inside any illustration (King book
 * ch.4: big empty cream rectangle inside the picture). */
export const NO_BOX_RULE =
  'NO BLANK BOXES: no empty boxes, blank or solid-colour rectangles, frames, panels, posters, banners, signs, speech bubbles or empty picture frames anywhere inside the illustration — no flat coloured block of any colour; the living scene fills the whole picture edge to edge with real scenery.';

/** Generation-time self-check, appended to EVERY storybook image
 * prompt (chapters, front cover, back cover, safe retries) so the
 * image model checks itself before drawing. */
export const STORYBOOK_SELF_CHECK =
  'SELF-CHECK BEFORE DRAWING — verify all seven, fix any that fail: ' +
  '(1) SCENE PRESENT: the exact story beat named in this prompt is visibly happening in the picture — same place, same action, same people — nothing before or after it; ' +
  '(2) OUTFIT STATE: the outfit is exactly the one stated for this page (normal dress before the suit/outfit exists, the earned suit/outfit only after it is created, the identical suit/outfit on every later page; the dress never changes while travelling, arriving, or entering/leaving a place); ' +
  '(3) NO REPEAT: this composition is different from the front cover, every chapter picture and the back cover — never the same pose, framing, camera angle and background as another page; ' +
  '(4) CORRECT PROPS ONLY: only this character\'s own suit/outfit and props appear — no other hero\'s or job\'s suit, glove, emblem, cape or tools; ' +
  '(5) FACE LOCK: the face matches reference images 1 and 2 (the real child at the same age), recognisable at any angle, never older/younger, never a different/generic cartoon face; ' +
  '(6) NO BLANK BOXES: no empty box, frame, panel, poster, banner, flat sky bar or speech bubble inside the picture; ' +
  '(7) SINGLE HERO: draw the child hero EXACTLY ONCE in the scene, never duplicated.';

/** Cover/back images saved with a project (legacy books have none). */
export interface StorybookCoverImages {
  coverImage?: string | null;
  backCoverImage?: string | null;
}
