// Ultra HD image download (user, 18 Dec 2026): after Create PDF
// makes the HD pictures, the user must be able to download the
// pictures themselves — not only inside the PDF. Client-side ZIP
// (stored, no compression — JPEG/PNG already compressed) so no
// extra dependency and no credits: saved HD pictures download free.

export const hdImageLabel = (index: number, total: number): string =>
  index === 0 ? 'Cover' : index === total - 1 ? 'Back cover' : `Chapter ${index}`;

export const hdImageFileName = (index: number, total: number, ext = 'jpg'): string =>
  index === 0 ? `cover.${ext}` : index === total - 1 ? `back-cover.${ext}` : `chapter-${index}.${ext}`;

export const hdDownloadReady = (images: (string | null | undefined)[]): boolean =>
  images.some(Boolean);

export const hdDownloadButtonLabel = (images: (string | null | undefined)[]): string => {
  const done = images.filter(Boolean).length;
  if (done === 0) return 'Download HD images (available after Create PDF)';
  return `Download HD images (ZIP, ${done} picture${done === 1 ? '' : 's'})`;
};

export const hdZipFileName = (childName: string): string => {
  const clean = (childName || 'storybook').trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-');
  return `${clean || 'storybook'}-HD-images.zip`;
};

export function dataUrlParts(dataUrl: string): { mime: string; ext: string; bytes: Uint8Array } {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error('Not a data URL image');
  const mime = match[1] || 'image/jpeg';
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  const raw = match[2] ? atob(match[3]) : decodeURIComponent(match[3]);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return { mime, ext, bytes };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntry { name: string; bytes: Uint8Array }

/** Minimal ZIP (store method). Entries keep their exact bytes. */
export function buildZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const chunks: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.bytes);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // store
    local.setUint32(14, crc, true);
    local.setUint32(18, entry.bytes.length, true);
    local.setUint32(22, entry.bytes.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(local.buffer, nameBytes, entry.bytes as BlobPart);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, entry.bytes.length, true);
    dir.setUint32(24, entry.bytes.length, true);
    dir.setUint16(28, nameBytes.length, true);
    dir.setUint32(42, offset, true);
    central.push(dir.buffer, nameBytes);
    offset += 30 + nameBytes.length + entry.bytes.length;
  }
  const centralSize = central.reduce((sum, part) =>
    sum + (part instanceof ArrayBuffer ? part.byteLength : (part as Uint8Array).length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end.buffer], { type: 'application/zip' });
}

/** ZIP entries for the finished HD pictures, in book order. */
export function hdZipEntries(images: (string | null | undefined)[]): ZipEntry[] {
  const total = images.length;
  const entries: ZipEntry[] = [];
  images.forEach((image, index) => {
    if (!image) return;
    const { ext, bytes } = dataUrlParts(image);
    entries.push({ name: hdImageFileName(index, total, ext), bytes });
  });
  return entries;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a); // WebViews ignore detached anchors
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 120000);
}

export function downloadHdImagesZip(images: (string | null | undefined)[], childName: string): boolean {
  const entries = hdZipEntries(images);
  if (entries.length === 0) return false;
  downloadBlob(buildZipBlob(entries), hdZipFileName(childName));
  return true;
}

export function downloadDataUrlImage(dataUrl: string, fileName: string): void {
  const { bytes, mime } = dataUrlParts(dataUrl);
  downloadBlob(new Blob([bytes as BlobPart], { type: mime }), fileName);
}
