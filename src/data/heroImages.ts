// Default card images for the four hero video options.
// Original hand-drawn SVG artwork made for ekiddy — no official
// logos, emblems or copied character art. Embedded as data URIs
// because the GitHub push path accepts text files only.
const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body}</svg>`,
  )}`;

const city = (fill: string) =>
  `<path d="M0 400V320h45v-35h40v45h35V300h50v40h40v-55h45v50h35V310h45v35h25v55z" fill="${fill}"/>` +
  `<g fill="#FFE9A8"><rect x="55" y="300" width="10" height="12"/><rect x="140" y="320" width="10" height="12"/><rect x="235" y="305" width="10" height="12"/><rect x="315" y="330" width="10" height="12"/></g>`;

export const HERO_IMAGES: Record<string, string> = {
  // Blue suit, red cape, flying over a sunny city.
  'hero-superman': svg(
    `<rect width="400" height="400" fill="#7EC8F7"/>` +
      `<circle cx="330" cy="65" r="34" fill="#FFD93D"/>` +
      `<g fill="#FFFFFF"><ellipse cx="80" cy="70" rx="48" ry="20"/><ellipse cx="120" cy="58" rx="36" ry="17"/><ellipse cx="300" cy="130" rx="42" ry="16"/></g>` +
      city('#5B7FB8') +
      `<path d="M185 150 Q110 200 95 300 Q150 275 175 300 Q185 220 200 175z" fill="#E63946"/>` +
      `<path d="M215 150 Q285 195 300 285 Q250 265 228 292 Q218 215 205 175z" fill="#C6283A"/>` +
      `<rect x="172" y="205" width="22" height="72" rx="10" fill="#2456C8" transform="rotate(14 183 240)"/>` +
      `<rect x="208" y="205" width="22" height="72" rx="10" fill="#2456C8" transform="rotate(-14 219 240)"/>` +
      `<path d="M158 272h34l4 26h-42z" fill="#E63946"/><path d="M210 272h34l-2 26h-40z" fill="#E63946"/>` +
      `<rect x="162" y="140" width="78" height="86" rx="26" fill="#2B6BEB"/>` +
      `<rect x="162" y="205" width="78" height="16" fill="#FFD93D"/>` +
      `<path d="M168 150 Q120 120 105 78" stroke="#2B6BEB" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<path d="M234 150 Q282 120 297 78" stroke="#2B6BEB" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<circle cx="103" cy="72" r="15" fill="#F2B98A"/><circle cx="299" cy="72" r="15" fill="#F2B98A"/>` +
      `<circle cx="201" cy="102" r="46" fill="#F2B98A"/>` +
      `<path d="M155 100 Q152 52 201 50 Q250 52 247 100 Q232 72 201 74 Q170 72 155 100z" fill="#2B2B2B"/>` +
      `<circle cx="183" cy="104" r="6" fill="#2B2B2B"/><circle cx="219" cy="104" r="6" fill="#2B2B2B"/>` +
      `<path d="M185 126 Q201 140 217 126" stroke="#B45A2D" stroke-width="5" stroke-linecap="round" fill="none"/>` +
      `<circle cx="168" cy="120" r="8" fill="#F49C9C" opacity="0.7"/><circle cx="234" cy="120" r="8" fill="#F49C9C" opacity="0.7"/>`,
  ),
  // Red and blue web suit, swinging at dusk.
  'hero-spider-man': svg(
    `<rect width="400" height="400" fill="#5B4B9E"/>` +
      `<circle cx="70" cy="70" r="30" fill="#FFB35C"/>` +
      city('#3A3168') +
      `<path d="M330 0 L238 118" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>` +
      `<g stroke="#FFFFFF" stroke-width="2" opacity="0.55"><path d="M300 40 L355 95"/><path d="M272 78 L330 128"/></g>` +
      `<path d="M238 118 Q285 95 330 0" stroke="#D7263D" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<rect x="150" y="215" width="24" height="78" rx="11" fill="#2456C8" transform="rotate(24 162 250)"/>` +
      `<rect x="205" y="215" width="24" height="78" rx="11" fill="#2456C8" transform="rotate(-30 217 250)"/>` +
      `<path d="M118 282h36l2 24h-44z" fill="#D7263D"/><path d="M232 282h36l-4 24h-42z" fill="#D7263D"/>` +
      `<rect x="152" y="148" width="82" height="88" rx="27" fill="#D7263D"/>` +
      `<g stroke="#7A1224" stroke-width="3"><path d="M152 175h82M152 200h82M175 148v88M193 148v88M211 148v88"/></g>` +
      `<path d="M158 160 Q112 185 100 232" stroke="#D7263D" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<circle cx="98" cy="240" r="15" fill="#D7263D"/>` +
      `<circle cx="193" cy="106" r="47" fill="#D7263D"/>` +
      `<g stroke="#7A1224" stroke-width="3"><path d="M150 92 Q193 78 236 92M148 118 Q193 104 238 118M172 64 Q180 106 172 148M214 64 Q206 106 214 148"/></g>` +
      `<ellipse cx="174" cy="106" rx="13" ry="17" fill="#FFFFFF" transform="rotate(-14 174 106)"/>` +
      `<ellipse cx="212" cy="106" rx="13" ry="17" fill="#FFFFFF" transform="rotate(14 212 106)"/>`,
  ),
  // Red and gold armour with a glowing chest light.
  'hero-iron-man': svg(
    `<rect width="400" height="400" fill="#1E2A4A"/>` +
      `<g fill="#FFFFFF"><circle cx="55" cy="60" r="4"/><circle cx="120" cy="35" r="3"/><circle cx="330" cy="50" r="4"/><circle cx="365" cy="120" r="3"/><circle cx="40" cy="150" r="3"/></g>` +
      city('#141E36') +
      `<rect x="158" y="218" width="26" height="72" rx="11" fill="#B01E28" transform="rotate(10 171 250)"/>` +
      `<rect x="206" y="218" width="26" height="72" rx="11" fill="#B01E28" transform="rotate(-10 219 250)"/>` +
      `<path d="M146 286h38l2 22h-46z" fill="#E8A33D"/><path d="M208 286h38l-2 22h-46z" fill="#E8A33D"/>` +
      `<rect x="150" y="142" width="92" height="96" rx="28" fill="#C1272D"/>` +
      `<path d="M150 170 Q196 150 242 170 L242 200 Q196 182 150 200z" fill="#E8A33D"/>` +
      `<circle cx="196" cy="196" r="17" fill="#BFF3FF"/><circle cx="196" cy="196" r="24" fill="none" stroke="#7FE3FF" stroke-width="4" opacity="0.7"/>` +
      `<path d="M156 156 Q108 178 96 228" stroke="#C1272D" stroke-width="26" stroke-linecap="round" fill="none"/>` +
      `<path d="M236 156 Q284 178 296 228" stroke="#C1272D" stroke-width="26" stroke-linecap="round" fill="none"/>` +
      `<circle cx="94" cy="238" r="17" fill="#E8A33D"/><circle cx="298" cy="238" r="17" fill="#E8A33D"/>` +
      `<circle cx="94" cy="238" r="8" fill="#BFF3FF"/><circle cx="298" cy="238" r="8" fill="#BFF3FF"/>` +
      `<rect x="152" y="52" width="88" height="96" rx="34" fill="#C1272D"/>` +
      `<path d="M168 66h56q10 34-4 66q-24 12-48 0q-14-32-4-66z" fill="#F2C14E"/>` +
      `<rect x="172" y="98" width="20" height="9" rx="4" fill="#BFF3FF" transform="rotate(-8 182 102)"/>` +
      `<rect x="201" y="98" width="20" height="9" rx="4" fill="#BFF3FF" transform="rotate(8 211 102)"/>` +
      `<rect x="184" y="128" width="25" height="6" rx="3" fill="#8A5A1D"/>`,
  ),
  // Dark suit and cape under the moon.
  'hero-batman': svg(
    `<rect width="400" height="400" fill="#232946"/>` +
      `<circle cx="322" cy="68" r="34" fill="#F4F1DE"/><circle cx="308" cy="58" r="30" fill="#232946"/>` +
      `<g fill="#FFFFFF"><circle cx="55" cy="55" r="3"/><circle cx="130" cy="35" r="3"/><circle cx="70" cy="130" r="3"/></g>` +
      city('#171C33') +
      `<path d="M168 140 Q92 190 82 330 Q130 300 152 332 Q160 230 178 172z" fill="#2E3248"/>` +
      `<path d="M228 140 Q304 190 314 330 Q266 300 244 332 Q236 230 218 172z" fill="#23273C"/>` +
      `<rect x="166" y="212" width="24" height="74" rx="11" fill="#3A3F58" transform="rotate(10 178 248)"/>` +
      `<rect x="206" y="212" width="24" height="74" rx="11" fill="#3A3F58" transform="rotate(-10 218 248)"/>` +
      `<path d="M152 282h36l2 24h-44z" fill="#23273C"/><path d="M208 282h36l-2 24h-44z" fill="#23273C"/>` +
      `<rect x="158" y="146" width="80" height="88" rx="26" fill="#4A506E"/>` +
      `<rect x="158" y="208" width="80" height="15" fill="#F2C14E"/>` +
      `<path d="M164 158 Q118 182 106 230" stroke="#3A3F58" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<path d="M232 158 Q278 182 290 230" stroke="#3A3F58" stroke-width="24" stroke-linecap="round" fill="none"/>` +
      `<circle cx="104" cy="238" r="15" fill="#23273C"/><circle cx="292" cy="238" r="15" fill="#23273C"/>` +
      `<path d="M162 78 L156 34 L188 60z" fill="#23273C"/><path d="M234 78 L240 34 L208 60z" fill="#23273C"/>` +
      `<circle cx="198" cy="104" r="47" fill="#2E3248"/>` +
      `<path d="M162 122 Q198 108 234 122 L230 146 Q198 160 166 146z" fill="#F2B98A"/>` +
      `<ellipse cx="179" cy="102" rx="11" ry="7" fill="#FFFFFF" transform="rotate(-12 179 102)"/>` +
      `<ellipse cx="217" cy="102" rx="11" ry="7" fill="#FFFFFF" transform="rotate(12 217 102)"/>` +
      `<path d="M186 140 Q198 148 210 140" stroke="#B45A2D" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  ),
};
