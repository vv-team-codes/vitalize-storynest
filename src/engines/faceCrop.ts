// Face-crop reference (user, 16 Dec 2026): the uploaded photo can
// be tiny (390x280 in the Thor test) with the face only ~90px
// wide, a second child and a watermark in frame — too weak an
// identity signal. Every storybook picture is therefore sent the
// full photo PLUS a close-up crop of the child's face (upper-
// centre of the photo, where a child's face sits in a normal
// portrait), upscaled, as reference image 2.

export const SMALL_PHOTO_WARNING =
  'This photo is small, so the face may not match as well. A bigger, clear photo of the child\'s face gives the best face match in the book.';

/** A photo under 600px on either side is small for face matching. */
export const isSmallPhotoSize = (width: number, height: number): boolean =>
  width > 0 && height > 0 && (width < 600 || height < 600);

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

/** Close-up face crop: square around the upper-centre of the
 * photo, drawn at 512px so the model sees the face large. */
export async function faceCropDataUrl(photo: string): Promise<string | null> {
  try {
    const img = await loadImage(photo);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const side = Math.min(w, Math.round(h * 0.78));
    const x = Math.max(0, Math.round((w - side) / 2));
    const y = Math.max(0, Math.min(h - side, Math.round(h * 0.02)));
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, x, y, side, side, 0, 0, 512, 512);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
}
