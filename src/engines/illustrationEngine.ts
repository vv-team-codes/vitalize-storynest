import { ART_STYLES } from '../data/presets';
import type { ArtStyle, CharacterBible } from '../types/ekiddy';

interface IllustrationOptions {
  prompt: string;
  style?: ArtStyle;
  character?: Partial<CharacterBible> | null;
  seed?: number;
  width?: number;
  height?: number;
  label?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getPaletteForStyle(style?: ArtStyle): [string, string, string] {
  const found = ART_STYLES.find((item) => item.style === style);
  return found ? found.palette : ['#6558E8', '#FF806B', '#FFD66B'];
}

function extractColorHint(colorsText?: string): { primary: string; secondary: string } {
  const lower = (colorsText || '').toLowerCase();
  let primary = '#FFFFFF';
  let secondary = '#6558E8';
  if (lower.includes('blue') || lower.includes('sky')) secondary = '#38BDF8';
  else if (lower.includes('coral') || lower.includes('red') || lower.includes('pink')) secondary = '#FF806B';
  else if (lower.includes('green') || lower.includes('mint')) secondary = '#34D399';
  else if (lower.includes('yellow') || lower.includes('gold')) secondary = '#FFD66B';

  if (lower.includes('brown') || lower.includes('caramel')) primary = '#E6B17A';
  else if (lower.includes('indigo') || lower.includes('purple')) primary = '#C7D2FE';
  else if (lower.includes('white') || lower.includes('cream')) primary = '#FFFDF8';

  return { primary, secondary };
}

export function generateIllustrationSvg({
  prompt,
  style = 'Storybook Illustration',
  character,
  seed = 42,
  width = 640,
  height = 420,
  label,
}: IllustrationOptions): string {
  const [c1, c2, c3] = getPaletteForStyle(style);
  const charColors = extractColorHint(character?.colors);
  const kind = `${character?.kind || ''} ${prompt}`.toLowerCase();
  const isRabbit = kind.includes('rabbit') || kind.includes('bunny');
  const isPuppy = kind.includes('puppy') || kind.includes('dog');
  const isNight =
    prompt.toLowerCase().includes('moon') ||
    prompt.toLowerCase().includes('night') ||
    prompt.toLowerCase().includes('star') ||
    prompt.toLowerCase().includes('bedtime') ||
    seed % 3 === 0;

  const skyTop = isNight ? '#24244E' : c1;
  const skyBottom = isNight ? '#4B3EC4' : c2;
  const hillBack = isNight ? '#323069' : '#8BE2B6';
  const hillFront = isNight ? '#25525C' : '#4ADE80';
  const sunX = 120 + (seed % 380);
  const sunY = 74 + (seed % 46);
  const heroX = 240 + (seed % 140);
  const heroY = height - 115;

  const styleFilter =
    style === 'Watercolor'
      ? '<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="5"/>'
      : style === 'Paper Cut'
        ? '<feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#1E1B4B" flood-opacity="0.22"/>'
        : '<feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#1E1B4B" flood-opacity="0.14"/>';

  const starsMarkup = isNight
    ? Array.from({ length: 14 })
        .map((_, idx) => {
          const sx = ((seed * 37 + idx * 83) % (width - 60)) + 30;
          const sy = ((seed * 19 + idx * 41) % 150) + 22;
          const sr = (idx % 3) + 1.5;
          return `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#FFD66B" opacity="${0.65 + (idx % 3) * 0.12}"/>`;
        })
        .join('')
    : `
      <ellipse cx="${140 + (seed % 90)}" cy="72" rx="48" ry="20" fill="#FFFFFF" opacity="0.72"/>
      <ellipse cx="${175 + (seed % 90)}" cy="68" rx="34" ry="16" fill="#FFFFFF" opacity="0.8"/>
      <ellipse cx="${450 - (seed % 70)}" cy="95" rx="54" ry="20" fill="#FFFFFF" opacity="0.65"/>
    `;

  const characterMarkup = isRabbit
    ? `
      <!-- Rabbit Character -->
      <g transform="translate(${heroX}, ${heroY})" filter="url(#softShadow)">
        <ellipse cx="-14" cy="-58" rx="9" ry="28" fill="${charColors.primary}" stroke="#24243A" stroke-width="2"/>
        <ellipse cx="-14" cy="-58" rx="4.5" ry="18" fill="#FFB3C1"/>
        <ellipse cx="14" cy="-60" rx="9" ry="28" fill="${charColors.primary}" stroke="#24243A" stroke-width="2"/>
        <ellipse cx="14" cy="-60" rx="4.5" ry="18" fill="#FFB3C1"/>
        <path d="M-28 5 C-28 -18, 28 -18, 28 5 L34 46 C12 52,-12 52,-34 46 Z" fill="${charColors.secondary}" stroke="#24243A" stroke-width="2"/>
        <circle cx="0" cy="-22" r="24" fill="${charColors.primary}" stroke="#24243A" stroke-width="2"/>
        <circle cx="-8" cy="-24" r="3.4" fill="#24243A"/>
        <circle cx="8" cy="-24" r="3.4" fill="#24243A"/>
        <circle cx="-9" cy="-25" r="1.1" fill="#FFFFFF"/>
        <circle cx="7" cy="-25" r="1.1" fill="#FFFFFF"/>
        <ellipse cx="0" cy="-17" rx="3" ry="2" fill="#FF806B"/>
        <path d="M-5 -12 Q0 -8 5 -12" fill="none" stroke="#24243A" stroke-width="2" stroke-linecap="round"/>
        <circle cx="15" cy="-37" r="6" fill="#FFD66B"/>
        <!-- Tiny Lantern -->
        <line x1="32" y1="8" x2="48" y2="2" stroke="#24243A" stroke-width="2.5"/>
        <rect x="42" y="4" width="14" height="18" rx="5" fill="#FFD66B" stroke="#24243A" stroke-width="2"/>
        <circle cx="49" cy="13" r="12" fill="#FFD66B" opacity="0.32"/>
      </g>
    `
    : isPuppy
      ? `
      <!-- Puppy Character -->
      <g transform="translate(${heroX}, ${heroY})" filter="url(#softShadow)">
        <ellipse cx="-24" cy="-22" rx="10" ry="20" transform="rotate(-18 -24 -22)" fill="#C68B59" stroke="#24243A" stroke-width="2"/>
        <ellipse cx="24" cy="-22" rx="10" ry="20" transform="rotate(18 24 -22)" fill="#C68B59" stroke="#24243A" stroke-width="2"/>
        <ellipse cx="0" cy="24" rx="26" ry="26" fill="${charColors.primary}" stroke="#24243A" stroke-width="2"/>
        <rect x="-18" y="0" width="36" height="8" rx="4" fill="#FF806B" stroke="#24243A" stroke-width="1.5"/>
        <circle cx="0" cy="10" r="4" fill="#FFD66B"/>
        <circle cx="0" cy="-18" r="24" fill="${charColors.primary}" stroke="#24243A" stroke-width="2"/>
        <circle cx="-9" cy="-21" r="3.5" fill="#24243A"/>
        <circle cx="9" cy="-21" r="3.5" fill="#24243A"/>
        <ellipse cx="0" cy="-12" rx="5" ry="3.5" fill="#24243A"/>
        <path d="M-5 -6 Q0 -1 5 -6" fill="none" stroke="#24243A" stroke-width="2" stroke-linecap="round"/>
      </g>
    `
      : `
      <!-- Story Explorer Character -->
      <g transform="translate(${heroX}, ${heroY})" filter="url(#softShadow)">
        <path d="M-24 4 C-22 -16, 22 -16, 24 4 L28 46 L-28 46 Z" fill="${charColors.secondary}" stroke="#24243A" stroke-width="2"/>
        <circle cx="0" cy="-22" r="22" fill="#FFD8BE" stroke="#24243A" stroke-width="2"/>
        <path d="M-22 -24 C-22 -46, 22 -46, 22 -24 C12 -32,-12 -32,-22 -24 Z" fill="#5C3D2E" stroke="#24243A" stroke-width="2"/>
        <circle cx="-7" cy="-21" r="3" fill="#24243A"/>
        <circle cx="7" cy="-21" r="3" fill="#24243A"/>
        <path d="M-5 -12 Q0 -8 5 -12" fill="none" stroke="#24243A" stroke-width="2" stroke-linecap="round"/>
        <polygon points="0,12 3,19 10,19 4,23 6,30 0,26 -6,30 -4,23 -10,19 -3,19" fill="#FFD66B"/>
      </g>
    `;

  const badgeText = label ? escapeXml(label) : escapeXml(style);

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="68%" stop-color="${skyBottom}"/>
      <stop offset="100%" stop-color="${c3}" stop-opacity="0.72"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF9DB"/>
      <stop offset="50%" stop-color="#FFD66B"/>
      <stop offset="100%" stop-color="#FFD66B" stop-opacity="0"/>
    </radialGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      ${styleFilter}
    </filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#skyGrad)"/>
  ${starsMarkup}
  <circle cx="${sunX}" cy="${sunY}" r="64" fill="url(#sunGlow)"/>
  <circle cx="${sunX}" cy="${sunY}" r="26" fill="${isNight ? '#FFF7D6' : '#FFD66B'}"/>

  <!-- Enchanted Castle Silhouette -->
  <g transform="translate(${width - 175}, ${height - 205})" opacity="0.9">
    <rect x="20" y="34" width="76" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.28"/>
    <rect x="10" y="18" width="24" height="74" rx="4" fill="#FFFFFF" fill-opacity="0.34"/>
    <polygon points="8,18 22,0 36,18" fill="${c3}"/>
    <rect x="82" y="18" width="24" height="74" rx="4" fill="#FFFFFF" fill-opacity="0.34"/>
    <polygon points="80,18 94,0 108,18" fill="${c2}"/>
    <rect x="46" y="4" width="24" height="88" rx="4" fill="#FFFFFF" fill-opacity="0.4"/>
    <polygon points="44,4 58,-14 72,4" fill="${c3}"/>
  </g>

  <!-- Rolling Storybook Hills -->
  <path d="M0 ${height - 110} Q ${width * 0.28} ${height - 170}, ${width * 0.62} ${height - 115} T ${width} ${height - 130} L ${width} ${height} L 0 ${height} Z" fill="${hillBack}" filter="url(#softShadow)"/>
  <path d="M0 ${height - 72} Q ${width * 0.35} ${height - 118}, ${width * 0.72} ${height - 78} T ${width} ${height - 86} L ${width} ${height} L 0 ${height} Z" fill="${hillFront}" filter="url(#softShadow)"/>

  <!-- Cozy Treehouse on Left -->
  <g transform="translate(46, ${height - 235})" filter="url(#softShadow)">
    <rect x="24" y="65" width="26" height="115" rx="8" fill="#7C4A2D"/>
    <circle cx="38" cy="45" r="46" fill="#2E7D32"/>
    <circle cx="8" cy="58" r="32" fill="#388E3C"/>
    <circle cx="72" cy="56" r="34" fill="#43A047"/>
    <rect x="16" y="34" width="52" height="42" rx="6" fill="#D97736" stroke="#451A03" stroke-width="2"/>
    <polygon points="10,36 42,10 74,36" fill="#B45309" stroke="#451A03" stroke-width="2"/>
    <rect x="33" y="46" width="18" height="18" rx="9" fill="#FFD66B"/>
  </g>

  ${characterMarkup}

  <!-- Tiny foreground wildflowers -->
  <g>
    <circle cx="66" cy="${height - 32}" r="6" fill="#FF806B"/>
    <circle cx="96" cy="${height - 22}" r="5" fill="#FFD66B"/>
    <circle cx="${width - 78}" cy="${height - 28}" r="6" fill="#FF806B"/>
    <circle cx="${width - 110}" cy="${height - 18}" r="5" fill="#FFFFFF"/>
  </g>

  <!-- High-Contrast Art Style Pill -->
  <g transform="translate(16, 16)">
    <rect width="194" height="28" rx="14" fill="#24243A" fill-opacity="0.86" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/>
    <text x="13" y="18" font-family="Nunito, sans-serif" font-size="11.5" font-weight="800" fill="#FFFFFF">${badgeText.slice(0, 28)}</text>
  </g>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
