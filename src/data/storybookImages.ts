// Shared storybook image rules (16 Dec 2026, image-repetition fix).
// Book structure is exactly: front cover + story pages + back cover.
// Dedication / About the Author pages are REMOVED, so no page ever
// needs to reuse another page's picture. The front cover and the
// back cover each get their OWN generated image, so a book always
// generates storyPages + 2 images and credits must say so.

/** Estimated OpenRouter image price (~$0.039/image). Always shown
 * to the user labelled as an estimate. */
export const IMAGE_PRICE_USD_ESTIMATE = 0.039;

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

/** Credits formula: (story pages + 2 cover images) x ~$0.039.
 * 5 story pages = 7 images ≈ $0.27; 10 = 12 ≈ $0.47. */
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

/** Generation-time self-check, appended to EVERY storybook image
 * prompt (chapters, front cover, back cover, safe retries) so the
 * image model checks itself before drawing. */
export const STORYBOOK_SELF_CHECK =
  'SELF-CHECK BEFORE DRAWING — verify all four, fix any that fail: ' +
  '(1) TEXT = IMAGE: the picture shows exactly the scene/moment the page text describes, nothing before or after it; ' +
  '(2) OUTFIT STATE: the outfit is exactly the one stated for this page (normal dress before the suit/outfit exists, the earned suit/outfit only after it is created, the identical suit/outfit on every later page; the dress never changes while travelling, arriving, or entering/leaving a place); ' +
  '(3) NO REPEAT: this composition is different from the front cover, every chapter picture and the back cover — never the same pose, framing and background as another page; ' +
  '(4) CORRECT PROPS ONLY: only this character\'s own suit/outfit and props appear — no other hero\'s or job\'s suit, glove, emblem, cape or tools.';

/** Cover/back images saved with a project (legacy books have none). */
export interface StorybookCoverImages {
  coverImage?: string | null;
  backCoverImage?: string | null;
}
