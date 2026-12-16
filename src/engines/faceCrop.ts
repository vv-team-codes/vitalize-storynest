// Face-crop and character-crop references: the uploaded photo can
// be small or include a second person and watermark in frame, while
// finished story pages include whole backgrounds that must NEVER bleed
// into later pages. Every storybook picture therefore sends:
//  1) the full uploaded photo,
//  2) a tight close-up crop of the child's face from that photo, and
//  3) tightly cropped face/chest references from prior pages (never
//     full wide scenes that clone backgrounds or duplicate the hero).

export const SMALL_PHOTO_WARNING =
  'This photo is small, so the face may not match as well. A bigger, clear photo of the child\'s face gives the best face match in the book.';

/** A photo under 600px on either side is small for face matching. */
export const isSmallPhotoSize = (width: number, height: number): boolean =>
  width > 0 && height > 0 && (width < 600 || height < 600);

interface DetectedFaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });

/** Dimensions of a photo data URL, or null if unreadable. */
export async function photoSize(photo: string): Promise<{ width: number; height: number } | null> {
  try {
    const img = await loadImage(photo);
    return { width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    return null;
  }
}

/** Detect the main child's face box via browser FaceDetector when supported. */
async function detectPrimaryFace(img: HTMLImageElement): Promise<{ supported: boolean; box: DetectedFaceBox | null }> {
  const Detector = typeof window !== 'undefined' ? (window as unknown as { FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => { detect: (image: HTMLImageElement) => Promise<Array<{ boundingBox: DetectedFaceBox }>> } }).FaceDetector : undefined;
  if (typeof Detector !== 'function') return { supported: false, box: null };
  try {
    const detector = new Detector({ fastMode: false, maxDetectedFaces: 4 });
    const faces = await detector.detect(img);
    if (!faces.length) return { supported: true, box: null };
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    let best: DetectedFaceBox | null = null;
    let bestScore = -1;
    for (const f of faces) {
      const b = f.boundingBox;
      if (!b || b.width <= 0 || b.height <= 0) continue;
      const cx = (b.x + b.width / 2) / w;
      const area = (b.width * b.height) / (w * h);
      const centerBias = 1 - Math.min(0.6, Math.abs(cx - 0.5));
      const score = area * centerBias;
      if (score > bestScore) {
        bestScore = score;
        best = { x: b.x, y: b.y, width: b.width, height: b.height };
      }
    }
    return { supported: true, box: best };
  } catch {
    return { supported: false, box: null };
  }
}

function cropSquare(img: HTMLImageElement, sx: number, sy: number, side: number, outSize = 512): string | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const clampedSide = Math.max(1, Math.min(side, w, h));
  const clampedX = Math.max(0, Math.min(w - clampedSide, Math.round(sx)));
  const clampedY = Math.max(0, Math.min(h - clampedSide, Math.round(sy)));
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, clampedX, clampedY, clampedSide, clampedSide, 0, 0, outSize, outSize);
  return canvas.toDataURL('image/jpeg', 0.92);
}

/** Close-up face crop from the customer's uploaded photo: tight
 * square around the face + hair, excluding bystanders and watermarks. */
export async function faceCropDataUrl(photo: string): Promise<string | null> {
  try {
    const img = await loadImage(photo);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const detected = await detectPrimaryFace(img);
    if (detected.box) {
      const b = detected.box;
      const side = Math.round(Math.max(b.width, b.height) * 1.65);
      const sx = b.x + b.width / 2 - side / 2;
      const sy = b.y + b.height * 0.42 - side / 2;
      return cropSquare(img, sx, sy, side, 512);
    }
    const side = Math.max(1, Math.round(Math.min(w * 0.56, h * 0.52)));
    const sx = (w - side) / 2;
    const sy = h * 0.03;
    return cropSquare(img, sx, sy, side, 512);
  } catch {
    return null;
  }
}

/** Cropped character-only reference from an already generated book page
 * so face/suit details transfer WITHOUT copying full-scene backgrounds. */
export async function characterCropDataUrl(
  pageDataUrl: string,
  mode: 'face' | 'suit',
): Promise<string | null> {
  try {
    const img = await loadImage(pageDataUrl);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const detected = await detectPrimaryFace(img);
    if (detected.box) {
      const b = detected.box;
      // Ignore tiny distant faces that would grab mostly scenery.
      if (b.width / w < 0.06) return null;
      if (mode === 'face') {
        const side = Math.round(Math.max(b.width, b.height) * 1.55);
        return cropSquare(img, b.x + b.width / 2 - side / 2, b.y + b.height * 0.44 - side / 2, side, 512);
      }
      // Suit mode: capture face + chest/emblem without wide street/room walls.
      const side = Math.round(Math.max(b.width, b.height) * 2.9);
      return cropSquare(img, b.x + b.width / 2 - side / 2, b.y - b.height * 0.3, side, 512);
    }
    // Without FaceDetector, do not guess a face crop from arbitrary wide scenes;
    // for suit pages (The Suit Is Ready uses a centred indoor portrait), use a tight upper-torso crop.
    if (mode === 'face') return null;
    const side = Math.max(1, Math.round(Math.min(w, h) * 0.54));
    return cropSquare(img, (w - side) / 2, h * 0.14, side, 512);
  } catch {
    return null;
  }
}
