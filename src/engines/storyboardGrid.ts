// Master Storyboard Grid planner & canvas slicer.
// Generates cohesive multi-panel visual storyboard sheets (so the child's
// face, hairstyle, age and art style lock across all panels at once)
// and slices them cleanly into individual book pages.

export interface StoryboardSlot {
  kind: 'cover' | 'chapter' | 'back';
  chapterIndex?: number;
}

export interface StoryboardBatch {
  cols: number;
  rows: number;
  aspectRatio: '4:3' | '3:2' | '3:4';
  resolution: '1K' | '2K';
  slots: StoryboardSlot[];
}

/** Partition [cover, ch1..N, back] into full grids with zero empty cells
 * using 6-panel (3x2), 4-panel (2x2), 2-panel (2x1), and 1-panel (1x1) batches. */
export function planStoryboardBatches(storyPages: number): StoryboardBatch[] {
  const all: StoryboardSlot[] = [
    { kind: 'cover' },
    ...Array.from({ length: storyPages }, (_, i) => ({ kind: 'chapter' as const, chapterIndex: i })),
    { kind: 'back' },
  ];
  const batches: StoryboardBatch[] = [];
  let cursor = 0;
  while (cursor < all.length) {
    const left = all.length - cursor;
    if (left >= 6) {
      batches.push({
        cols: 3,
        rows: 2,
        aspectRatio: '4:3',
        resolution: '2K',
        slots: all.slice(cursor, cursor + 6),
      });
      cursor += 6;
    } else if (left >= 4) {
      batches.push({
        cols: 2,
        rows: 2,
        aspectRatio: '3:4',
        resolution: '2K',
        slots: all.slice(cursor, cursor + 4),
      });
      cursor += 4;
    } else if (left >= 2) {
      batches.push({
        cols: 2,
        rows: 1,
        aspectRatio: '3:2',
        resolution: '2K',
        slots: all.slice(cursor, cursor + 2),
      });
      cursor += 2;
    } else {
      batches.push({
        cols: 1,
        rows: 1,
        aspectRatio: '3:4',
        resolution: '1K',
        slots: all.slice(cursor, cursor + 1),
      });
      cursor += 1;
    }
  }
  return batches;
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('sheet load failed'));
    img.src = src;
  });

/** Scan inward up to 6% from an edge to detect uniform gutter/frame pixels. */
function trimUniformEdge(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  edge: 'top' | 'bottom' | 'left' | 'right',
): number {
  const maxScan = Math.floor((edge === 'top' || edge === 'bottom' ? h : w) * 0.06);
  let trim = 0;
  const isUniformLine = (pos: number): boolean => {
    const samples = 16;
    let minR = 255, minG = 255, minB = 255;
    let maxR = 0, maxG = 0, maxB = 0;
    for (let s = 0; s < samples; s++) {
      const frac = (s + 0.5) / samples;
      const x = edge === 'top' || edge === 'bottom' ? Math.floor(frac * w) : pos;
      const y = edge === 'top' || edge === 'bottom' ? pos : Math.floor(frac * h);
      const idx = (y * w + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      if (r < minR) minR = r;
      if (g < minG) minG = g;
      if (b < minB) minB = b;
      if (r > maxR) maxR = r;
      if (g > maxG) maxG = g;
      if (b > maxB) maxB = b;
    }
    return maxR - minR < 24 && maxG - minG < 24 && maxB - minB < 24;
  };
  for (let step = 0; step < maxScan; step++) {
    const pos =
      edge === 'top' ? step
        : edge === 'bottom' ? h - 1 - step
          : edge === 'left' ? step
            : w - 1 - step;
    if (pos < 0 || pos >= (edge === 'top' || edge === 'bottom' ? h : w)) break;
    if (!isUniformLine(pos)) break;
    trim = step + 1;
  }
  return trim;
}

/** Slice a generated cols x rows storyboard grid image into individual page JPEGs,
 * trimming any thin uniform grid dividers cleanly. */
export async function sliceStoryboardGrid(
  sheetDataUrl: string,
  cols: number,
  rows: number,
  count: number,
): Promise<string[]> {
  if (cols <= 1 && rows <= 1) return [sheetDataUrl];
  const img = await loadImage(sheetDataUrl);
  const fullW = img.naturalWidth || img.width;
  const fullH = img.naturalHeight || img.height;
  if (!fullW || !fullH || fullW < cols * 160 || fullH < rows * 160) {
    throw new Error('storyboard sheet dimensions too small to slice');
  }
  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = fullW;
  sheetCanvas.height = fullH;
  const sheetCtx = sheetCanvas.getContext('2d');
  if (!sheetCtx) throw new Error('no canvas');
  sheetCtx.drawImage(img, 0, 0, fullW, fullH);

  const cellW = Math.floor(fullW / cols);
  const cellH = Math.floor(fullH / rows);
  const results: string[] = [];

  for (let idx = 0; idx < count; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const rx = col * cellW;
    const ry = row * cellH;
    let trimL = Math.round(cellW * 0.015);
    let trimR = Math.round(cellW * 0.015);
    let trimT = Math.round(cellH * 0.015);
    let trimB = Math.round(cellH * 0.015);
    try {
      const cellData = sheetCtx.getImageData(rx, ry, cellW, cellH).data;
      trimT = Math.max(trimT, trimUniformEdge(cellData, cellW, cellH, 'top') + 2);
      trimB = Math.max(trimB, trimUniformEdge(cellData, cellW, cellH, 'bottom') + 2);
      trimL = Math.max(trimL, trimUniformEdge(cellData, cellW, cellH, 'left') + 2);
      trimR = Math.max(trimR, trimUniformEdge(cellData, cellW, cellH, 'right') + 2);
    } catch {
      // Fallback to fixed inset if getImageData is unavailable in a test stub.
    }
    const sx = rx + trimL;
    const sy = ry + trimT;
    const sw = Math.max(1, cellW - trimL - trimR);
    const sh = Math.max(1, cellH - trimT - trimB);
    const scale = Math.min(1.5, 1024 / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('no canvas');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(sheetCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
    results.push(outCanvas.toDataURL('image/jpeg', 0.92));
  }
  return results;
}
