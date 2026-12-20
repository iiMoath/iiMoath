// Generates assets/banner.svg — the animated header of the profile README.
// Run: node scripts/banner.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const W = 1200;
const H = 340;
const FONT = "'Segoe UI', 'SF Pro Display', -apple-system, Ubuntu, 'Helvetica Neue', Arial, sans-serif";

// Deterministic pseudo-random so the banner does not change between runs.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- honeycomb ----------
const R = 26; // hex radius
const hexPath = (cx, cy, r) => {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};
let hexes = '';
let glows = '';
const dx = R * 1.5;
const dy = R * Math.sqrt(3);
for (let col = 0; col * dx < W + R; col++) {
  for (let row = -1; row * dy < H + R; row++) {
    const cx = col * dx;
    const cy = row * dy + (col % 2 ? dy / 2 : 0);
    const d = hexPath(cx, cy, R - 2);
    hexes += `<path d="${d}"/>`;
    if (cx > 520 && rand() < 0.16) {
      const delay = (rand() * 6).toFixed(2);
      const dur = (3 + rand() * 3).toFixed(2);
      glows += `<path class="glow" style="animation-delay:${delay}s;animation-duration:${dur}s" d="${d}"/>`;
    }
  }
}

// ---------- sparkles (like the avatar) ----------
const sparkle = (x, y, s, delay) =>
  `<path class="spark" style="animation-delay:${delay}s;transform-origin:${x}px ${y}px" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z"/>`;
let sparks = '';
for (let i = 0; i < 22; i++) {
  const x = 40 + rand() * (W - 80);
  const y = 20 + rand() * (H - 40);
  if (x > 45 && x < 700 && y > 45 && y < 320) { i--; continue; } // keep the text clear
  sparks += sparkle(Math.round(x), Math.round(y), Math.round((3 + rand() * 6) * 10) / 10, (rand() * 5).toFixed(2));
}

// ---------- pixel hyacinth (the avatar flower) ----------
const flower = [
  '......w.......',
  '.....aba......',
  '....abcba.....',
  '.....cdc......',
  '...wab.bac....',
  '..abcbabcba...',
  '...cdc.cdc....',
  '..ab.abab.ba..',
  '.abcbabcbabcb.',
  '..cdc.cdc.cdc.',
  '.wab.abab.bac.',
  'abcbabcbabcbab',
  '.cdc.cdc.cdc..',
  '..ab.abab.ba..',
  '..cbabcbabcb..',
  '...dc.cdc.d...',
  '......hg......',
  '..g...hg......',
  '.ghg..hg..g...',
  '..ghg.hg.ghg..',
  '...ghhhgghg...',
  '....ghhhhg....',
];
const palette = { w: '#f5f3ff', a: '#ddd6fe', b: '#a78bfa', c: '#7c3aed', d: '#4c1d95', g: '#86efac', h: '#22c55e' };
const P = 11;
const fx = 1010;
const fy = 50;
let pixels = '';
flower.forEach((line, r) =>
  [...line].forEach((ch, c) => {
    if (palette[ch]) pixels += `<rect x="${fx + c * P}" y="${fy + r * P}" width="${P}" height="${P}" fill="${palette[ch]}"/>`;
  })
);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Moath · معاذ — Founder of DevHive">
<title>Moath · معاذ — Founder of DevHive</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#0b0918"/>
    <stop offset=".55" stop-color="#140d2b"/>
    <stop offset="1" stop-color="#22104a"/>
  </linearGradient>
  <radialGradient id="orb1" cx=".82" cy=".35" r=".45">
    <stop offset="0" stop-color="#7c3aed" stop-opacity=".55"/>
    <stop offset="1" stop-color="#7c3aed" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="orb2" cx=".1" cy="1" r=".5">
    <stop offset="0" stop-color="#c026d3" stop-opacity=".28"/>
    <stop offset="1" stop-color="#c026d3" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="fade" x1="0" x2="1">
    <stop offset=".25" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".8" stop-color="#fff" stop-opacity="1"/>
  </linearGradient>
  <mask id="hexmask"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
  <linearGradient id="title" x1="0" x2="1">
    <stop offset="0" stop-color="#ffffff"/>
    <stop offset=".6" stop-color="#ddd6fe"/>
    <stop offset="1" stop-color="#a78bfa"/>
  </linearGradient>
  <linearGradient id="line" x1="0" x2="1">
    <stop offset="0" stop-color="#a78bfa"/>
    <stop offset="1" stop-color="#e879f9" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="card"><rect width="${W}" height="${H}" rx="22"/></clipPath>
</defs>
<style>
  .hex path{fill:none;stroke:#a78bfa;stroke-opacity:.09;stroke-width:1.2}
  .glow{fill:#8b5cf6;fill-opacity:0;stroke:#c4b5fd;stroke-opacity:0;animation:pulse 4s ease-in-out infinite}
  @keyframes pulse{0%,100%{fill-opacity:0;stroke-opacity:0}50%{fill-opacity:.16;stroke-opacity:.55}}
  .spark{fill:#e9d5ff;opacity:0;animation:twinkle 4.5s ease-in-out infinite}
  @keyframes twinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:.9;transform:scale(1)}}
  .flower{transform-origin:${fx + 7 * P}px ${fy + 22 * P}px;animation:sway 6s ease-in-out infinite}
  @keyframes sway{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
  .halo{animation:breathe 6s ease-in-out infinite}
  @keyframes breathe{0%,100%{opacity:.55}50%{opacity:1}}
  .in{animation:rise .9s cubic-bezier(.2,.7,.2,1) both}
  @keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
  .d1{animation-delay:.1s}.d2{animation-delay:.3s}.d3{animation-delay:.5s}.d4{animation-delay:.7s}.d5{animation-delay:.9s}
  .t{font-family:${FONT}}
  .dot{animation:blink 1.6s ease-in-out infinite}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:.25}}
</style>
<g clip-path="url(#card)">
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#orb1)" class="halo"/>
  <rect width="${W}" height="${H}" fill="url(#orb2)"/>
  <g mask="url(#hexmask)"><g class="hex">${hexes}</g>${glows}</g>
  ${sparks}
  <ellipse cx="${fx + 7 * P}" cy="${fy + 22 * P + 4}" rx="70" ry="8" fill="#000" opacity=".35"/>
  <g class="flower" shape-rendering="crispEdges">${pixels}</g>

  <g class="in d1">
    <rect x="64" y="58" width="214" height="32" rx="16" fill="#a78bfa" fill-opacity=".12" stroke="#a78bfa" stroke-opacity=".45"/>
    <circle class="dot" cx="84" cy="74" r="5" fill="#4ade80"/>
    <text class="t" x="98" y="79.5" font-size="14" font-weight="600" letter-spacing="2.2" fill="#ddd6fe">FOUNDER · DEVHIVE</text>
  </g>
  <g class="in d2">
    <text class="t" x="60" y="168" font-size="84" font-weight="800" letter-spacing="-2" fill="url(#title)">Moath</text>
    <text class="t" x="362" y="166" font-size="58" font-weight="700" fill="#a78bfa" fill-opacity=".9">معاذ</text>
  </g>
  <rect class="in d3" x="64" y="190" width="340" height="3" rx="1.5" fill="url(#line)"/>
  <text class="t in d3" x="64" y="228" font-size="22" font-weight="500" fill="#e9e4ff">Building Arabic-first Discord bots, AI tools &amp; web experiences.</text>
  <text class="t in d4" x="64" y="262" font-size="19" fill="#b9addf">أبني بوتات ديسكورد، أدوات ذكاء اصطناعي، ومواقع بتجربة عربية أولاً</text>
  <g class="in d5">
    <path d="${hexPath(76, 300, 10)}" fill="none" stroke="#a78bfa" stroke-width="2"/>
    <text class="t" x="96" y="305" font-size="15" font-weight="600" letter-spacing="1" fill="#a78bfa">devhive.sa</text>
  </g>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="22" fill="none" stroke="#a78bfa" stroke-opacity=".25"/>
</svg>
`;

mkdirSync('assets', { recursive: true });
writeFileSync('assets/banner.svg', svg);
console.log('assets/banner.svg', (svg.length / 1024).toFixed(1), 'KB');
