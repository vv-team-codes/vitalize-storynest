// Face-crop reference + picture QC (master prompt, 16 Dec 2026).
// The uploaded photo can be tiny with a second child and a
// watermark in frame. The crop now uses real face detection
// (FaceDetector, where the browser provides it) and crops around
// the LARGEST detected face; the old blind upper-centre square is
// only the fallback when no detector/face is available.

export const SMALL_PHOTO_WARNING =
  'This photo is small, so the face may not match as well. A bigger, clear photo of the child\'s face gives the best face match in the book.';

/** A photo under 600px on either side is small for face matching. */
export const isSmallPhotoSize = (width: number, height: number): boolean =>
  width > 0 && height > 0 && (width < 600 || height < 600);

export interface FaceBox { x: number; y: number; width: number; height: number }

/** Square crop box around a detected face, with margin, clamped
 * to the image. Pure and unit-tested. */
export function cropBoxForFace(face: FaceBox, imageWidth: number, imageHeight: number): FaceBox {
  const side = Math.min(
    Math.max(face.width, face.height) * 2.2,
    imageWidth,
    imageHeight,
  );
  const cx = face.x + face.width / 2;
  const cy = face.y + face.height / 2;
  const x = Math.max(0, Math.min(imageWidth - side, Math.round(cx - side / 2)));
  const y = Math.max(0, Math.min(imageHeight - side, Math.round(cy - side / 2)));
  return { x, y, width: Math.round(side), height: Math.round(side) };
}

/** Largest face wins (the main child, not a smaller face behind). */
export function largestFace(faces: FaceBox[]): FaceBox | null {
  if (!faces.length) return null;
  return [...faces].sort((a, b) => b.width * b.height - a.width * a.height)[0];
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

interface DetectedFace { boundingBox: { x: number; y: number; width: number; height: number } }

/** Detect faces with the browser FaceDetector when available.
 * Returns null when no detector exists on this device (QC then
 * reports "unverified", never a false pass). */
export async function detectFaces(imageDataUrl: string): Promise<FaceBox[] | null> {
  const Detector = (window as unknown as { FaceDetector?: new (opts?: object) => { detect: (img: HTMLImageElement) => Promise<DetectedFace[]> } }).FaceDetector;
  if (!Detector) return null;
  try {
    const img = await loadImage(imageDataUrl);
    const detector = new Detector({ fastMode: false, maxDetectedFaces: 5 });
    const faces = await detector.detect(img);
    return faces.map((f) => ({
      x: f.boundingBox.x,
      y: f.boundingBox.y,
      width: f.boundingBox.width,
      height: f.boundingBox.height,
    }));
  } catch {
    return null;
  }
}

/** Close-up face crop at 512px: real detected face when possible,
 * upper-centre fallback otherwise. */
export async function faceCropDataUrl(photo: string): Promise<string | null> {
  try {
    const img = await loadImage(photo);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    let box: FaceBox;
    const faces = await detectFaces(photo);
    const face = faces ? largestFace(faces) : null;
    if (face) {
      box = cropBoxForFace(face, w, h);
    } else {
      const side = Math.min(w, Math.round(h * 0.78));
      box = {
        x: Math.max(0, Math.round((w - side) / 2)),
        y: Math.max(0, Math.min(h - side, Math.round(h * 0.02))),
        width: side,
        height: side,
      };
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, box.x, box.y, box.width, box.height, 0, 0, 512, 512);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
}

export interface PictureQc {
  /** Faces found, or null when no detector on this device. */
  facesFound: number | null;
  /** True when the picture is (near-)blank / one flat colour. */
  blank: boolean;
}

/** QC one generated picture: a face must be present and the
 * picture must not be blank. This checks presence, not identity —
 * identity resemblance is never guaranteed. */
export async function qcPicture(imageDataUrl: string): Promise<PictureQc> {
  let blank = false;
  try {
    const img = await loadImage(imageDataUrl);
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, 32, 32);
      const data = ctx.getImageData(0, 0, 32, 32).data;
      let sum = 0;
      let sumSq = 0;
      const n = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        sum += lum;
        sumSq += lum * lum;
      }
      const mean = sum / n;
      const variance = sumSq / n - mean * mean;
      blank = variance < 25; // flat colour / empty frame
    }
  } catch {
    blank = true;
  }
  const faces = await detectFaces(imageDataUrl);
  return { facesFound: faces ? faces.length : null, blank };
}

/** Tight face/chest crop from a finished page (earlier grid books):
 * never a wide scene that could clone backgrounds into later pages. */
export async function characterCropDataUrl(
  pageDataUrl: string,
  mode: 'face' | 'suit',
): Promise<string | null> {
  try {
    const img = await loadImage(pageDataUrl);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const faces = await detectFaces(pageDataUrl);
    const face = faces ? largestFace(faces) : null;
    let box: FaceBox;
    if (face) {
      if (face.width / w < 0.06) return null;
      const side = Math.round(Math.max(face.width, face.height) * (mode === 'face' ? 1.55 : 2.9));
      box = {
        x: Math.max(0, Math.min(w - side, Math.round(face.x + face.width / 2 - side / 2))),
        y: Math.max(0, Math.min(h - side, Math.round(mode === 'face' ? face.y + face.height * 0.44 - side / 2 : face.y - face.height * 0.3))),
        width: Math.min(side, w),
        height: Math.min(side, h),
      };
    } else {
      if (mode === 'face') return null;
      const side = Math.max(1, Math.round(Math.min(w, h) * 0.54));
      box = { x: Math.round((w - side) / 2), y: Math.round(h * 0.14), width: side, height: side };
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, box.x, box.y, box.width, box.height, 0, 0, 512, 512);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
}
