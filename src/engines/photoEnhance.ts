// Gentle automatic clean-up of an uploaded photo before it is used as
// the identity reference: fixes dull or dark exposure, adds a little
// colour and a light sharpen. Deliberately mild so the child still
// looks exactly like themselves (no face changes, no cropping).

export function enhancePhotoCanvas(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  let image: ImageData;
  try {
    image = ctx.getImageData(0, 0, w, h);
  } catch {
    return; // Tainted canvas: leave the photo as it is.
  }
  const d = image.data;
  const n = w * h;

  // 1. Brightness histogram -> 1st and 99th percentile.
  const hist = new Uint32Array(256);
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    hist[y | 0]++;
    sum += y;
  }
  const mean = sum / n;
  const pick = (frac: number) => {
    let acc = 0;
    const target = n * frac;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= target) return v;
    }
    return 255;
  };
  let lo = pick(0.01);
  let hi = pick(0.99);
  if (hi - lo < 40) {
    lo = 0;
    hi = 255;
  }
  // Only stretch part of the way (keeps the photo natural).
  const strength = 0.6;
  const lo2 = lo * strength;
  const hi2 = 255 - (255 - hi) * strength;
  const range = Math.max(1, hi2 - lo2);
  // Lift a dark photo / calm a bright one toward mid-grey.
  const gamma = mean < 100 ? 0.85 : mean > 170 ? 1.1 : 1;

  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const x = Math.min(1, Math.max(0, (v - lo2) / range));
    lut[v] = Math.round(Math.pow(x, gamma) * 255);
  }

  // 2. Levels + a small saturation boost.
  const sat = 1.08;
  for (let i = 0; i < d.length; i += 4) {
    let r = lut[d[i]];
    let g = lut[d[i + 1]];
    let b = lut[d[i + 2]];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    r = y + (r - y) * sat;
    g = y + (g - y) * sat;
    b = y + (b - y) * sat;
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }

  // 3. Light sharpen (unsharp mask with a 3x3 box blur, amount 0.35).
  const src = new Uint8ClampedArray(d);
  const amount = 0.35;
  for (let yy = 1; yy < h - 1; yy++) {
    for (let xx = 1; xx < w - 1; xx++) {
      const o = (yy * w + xx) * 4;
      for (let c = 0; c < 3; c++) {
        let blur = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const row = ((yy + dy) * w + xx) * 4 + c;
          blur += src[row - 4] + src[row] + src[row + 4];
        }
        blur /= 9;
        d[o + c] = src[o + c] + (src[o + c] - blur) * amount;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
