// Embedded Tamil font for PDF text (hybrid story task, 18 Dec
// 2026). Helvetica/WinAnsi cannot render Tamil, so the Noto Sans
// Tamil TTF in public/fonts is embedded as a Type0/CIDFontType2
// with Identity-H encoding; text is written as glyph-id hex.
// Minimal TTF cmap (format 4/12) parsing — no shaping engine:
// Tamil vowel signs are separate glyphs in Noto Sans Tamil and
// render in logical order acceptably for storybook captions.

export interface TamilFont {
  bytes: Uint8Array;
  glyphId: (codePoint: number) => number;
  toUnicode: string;
  widths: string;
}

const u16 = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const i16 = (b: Uint8Array, o: number) => { const v = u16(b, o); return v > 32767 ? v - 65536 : v; };
const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;

export function parseTamilFont(bytes: Uint8Array): TamilFont {
  const numTables = u16(bytes, 4);
  const tables: Record<string, number> = {};
  for (let i = 0; i < numTables; i++) {
    const o = 12 + i * 16;
    const tag = String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
    tables[tag] = u32(bytes, o + 8);
  }
  const cmap = tables.cmap;
  const nSub = u16(bytes, cmap + 2);
  let sub = 0;
  for (let i = 0; i < nSub; i++) {
    const platform = u16(bytes, cmap + 4 + i * 8);
    const encoding = u16(bytes, cmap + 6 + i * 8);
    const off = cmap + u32(bytes, cmap + 8 + i * 8);
    if ((platform === 3 && (encoding === 1 || encoding === 10)) || platform === 0) { sub = off; break; }
  }
  if (!sub) sub = cmap + u32(bytes, cmap + 8);
  const format = u16(bytes, sub);
  const glyphId = (cp: number): number => {
    if (format === 12) {
      const nGroups = u32(bytes, sub + 12);
      let lo = 0; let hi = nGroups - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const g = sub + 16 + mid * 12;
        const start = u32(bytes, g); const end = u32(bytes, g + 4);
        if (cp < start) hi = mid - 1;
        else if (cp > end) lo = mid + 1;
        else return u32(bytes, g + 8) + (cp - start);
      }
      return 0;
    }
    // Format 4
    const segCount = u16(bytes, sub + 6) / 2;
    const endOff = sub + 14;
    const startOff = endOff + 2 * segCount + 2;
    const deltaOff = startOff + 2 * segCount;
    const rangeOff = deltaOff + 2 * segCount;
    for (let i = 0; i < segCount; i++) {
      const end = u16(bytes, endOff + i * 2);
      if (cp > end) continue;
      const start = u16(bytes, startOff + i * 2);
      if (cp < start) return 0;
      const delta = i16(bytes, deltaOff + i * 2);
      const ro = u16(bytes, rangeOff + i * 2);
      if (ro === 0) return (cp + delta) & 0xffff;
      const glyphIndexOff = rangeOff + i * 2 + ro + (cp - start) * 2;
      const gid = u16(bytes, glyphIndexOff);
      return gid === 0 ? 0 : (gid + delta) & 0xffff;
    }
    return 0;
  };
  // ToUnicode for Tamil block + basic Latin/punctuation.
  const entries: string[] = [];
  const widthEntries: string[] = [];
  for (let cp = 0x20; cp <= 0x0bff; cp++) {
    if (cp > 0x7e && cp < 0x0b80) continue;
    const gid = glyphId(cp);
    if (!gid) continue;
    entries.push(`<${gid.toString(16).padStart(4, '0')}> <${cp.toString(16).padStart(4, '0')}>`);
    widthEntries.push(`${gid} [600]`);
  }
  const chunks: string[] = [];
  for (let i = 0; i < entries.length; i += 100) {
    const part = entries.slice(i, i + 100);
    chunks.push(`${part.length} beginbfchar\n${part.join('\n')}\nendbfchar`);
  }
  const toUnicode = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${chunks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
  return { bytes, glyphId, toUnicode, widths: widthEntries.join(' ') };
}

export const hasTamil = (text: string): boolean => /[\u0B80-\u0BFF]/.test(text);

/** Encode text as PDF hex glyph ids for the embedded font. */
export function encodeWithFont(font: TamilFont, text: string): string {
  let hex = '';
  for (const ch of text) {
    const gid = font.glyphId(ch.codePointAt(0) || 32) || font.glyphId(32);
    hex += gid.toString(16).padStart(4, '0');
  }
  return `<${hex}>`;
}

let cached: Promise<TamilFont | null> | null = null;
/** Load the embedded Tamil font (same-origin public asset). */
export function loadTamilFont(): Promise<TamilFont | null> {
  if (!cached) {
    cached = fetch('/fonts/NotoSansTamil-Regular.ttf')
      .then(async (r) => (r.ok ? parseTamilFont(new Uint8Array(await r.arrayBuffer())) : null))
      .catch(() => null);
  }
  return cached;
}
