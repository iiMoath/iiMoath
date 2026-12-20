// Generates the live cards of the profile README into dist/:
//   dist/stats.svg            contributions, streaks and the last 52 weeks
//   dist/repo-<name>.svg      a card for each featured repository
// Needs GITHUB_TOKEN. Runs daily from .github/workflows/profile.yml.
import { writeFileSync, mkdirSync } from 'node:fs';

const LOGIN = process.env.PROFILE_LOGIN || 'iiMoath';
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error('GITHUB_TOKEN is required');

const FEATURED = [
  {
    name: 'tanqeeh',
    title: 'tanqeeh · تنقيح',
    en: ['Dependency-free toolkit to clean & normalize', 'Arabic text — tashkeel, alef/yaa, digits, search keys.'],
    ar: 'مكتبة لتنقيح النص العربي وتوحيده للبحث والبوتات',
  },
  {
    name: 'taqweem',
    title: 'taqweem · تقويم',
    en: ['Hijri (Umm al-Qura) & Gregorian date picker', 'web component. No dependencies, no build step.'],
    ar: 'منتقي تاريخ هجري وميلادي كمكوّن ويب',
  },
  {
    name: 'unislide-ai',
    title: 'UniSlide AI',
    en: ['Translate & study university lecture slides', '(PDF · PPTX · images) with AI explanations.'],
    ar: 'مترجم السلايدات والمحاضرات الجامعية بالذكاء الاصطناعي',
  },
];

const FONT = "'Segoe UI', -apple-system, Ubuntu, 'Helvetica Neue', Arial, sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (n) => n.toLocaleString('en-US');

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

// ---------- data ----------
const { user } = await gql(
  `query($login:String!){ user(login:$login){ createdAt
     contributionsCollection{ contributionYears contributionCalendar{ totalContributions
       weeks{ contributionDays{ date contributionCount } } } } } }`,
  { login: LOGIN }
);
const years = user.contributionsCollection.contributionYears;
const yearly = await gql(
  `query($login:String!){ user(login:$login){ ${years
    .map(
      (y) => `y${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z", to:"${y}-12-31T23:59:59Z"){
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }`
    )
    .join('\n')} } }`,
  { login: LOGIN }
);

const days = new Map();
let allTime = 0;
for (const y of years) {
  const cal = yearly.user[`y${y}`].contributionCalendar;
  allTime += cal.totalContributions;
  for (const w of cal.weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
}
const sorted = [...days.entries()].sort((a, b) => a[0].localeCompare(b[0]));
const today = new Date().toISOString().slice(0, 10);
const series = sorted.filter(([d]) => d <= today);

let longest = 0;
let run = 0;
for (const [, c] of series) {
  run = c > 0 ? run + 1 : 0;
  longest = Math.max(longest, run);
}
let current = 0;
for (let i = series.length - 1; i >= 0; i--) {
  const [d, c] = series[i];
  if (c > 0) current++;
  else if (d === today) continue; // today not over yet
  else break;
}
const bestDay = series.reduce((m, [, c]) => Math.max(m, c), 0);

const cal = user.contributionsCollection.contributionCalendar;
const lastYear = cal.totalContributions;
const weeks = cal.weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0)).slice(-52);
const since = new Date(user.createdAt).getUTCFullYear();

// ---------- stats card ----------
function statsCard() {
  const W = 900;
  const H = 300;
  const metrics = [
    { v: fmt(lastYear), l: 'Contributions', s: 'last 12 months · آخر سنة' },
    { v: fmt(allTime), l: 'All time', s: `since ${since} · منذ ${since}` },
    { v: `${current}`, l: 'Current streak', s: 'days in a row · أيام متتالية' },
    { v: `${longest}`, l: 'Longest streak', s: `best day: ${bestDay} · أفضل يوم` },
  ];
  const colW = (W - 80) / metrics.length;
  const m = metrics
    .map(
      (x, i) => `<g transform="translate(${40 + i * colW},0)"><g class="in" style="animation-delay:${0.1 + i * 0.12}s">
      ${i ? `<line x1="0" y1="48" x2="0" y2="118" stroke="#a78bfa" stroke-opacity=".18"/>` : ''}
      <text x="${i ? 22 : 0}" y="92" class="v">${esc(x.v)}</text>
      <text x="${i ? 22 : 0}" y="58" class="l">${esc(x.l.toUpperCase())}</text>
      <text x="${i ? 22 : 0}" y="116" class="s">${esc(x.s)}</text></g></g>`
    )
    .join('');

  const chartX = 40;
  const chartY = 160;
  const chartW = W - 80;
  const chartH = 96;
  const max = Math.max(1, ...weeks);
  const bw = chartW / weeks.length;
  const bars = weeks
    .map((v, i) => {
      const h = Math.max(2, (v / max) * chartH);
      return `<rect class="bar" style="animation-delay:${(i * 0.018).toFixed(3)}s" x="${(chartX + i * bw + 1.5).toFixed(1)}" y="${(chartY + chartH - h).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="url(#barg)"><title>${v} contributions</title></rect>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${fmt(lastYear)} contributions in the last year, ${current} day current streak, ${longest} day longest streak">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d0b1c"/><stop offset="1" stop-color="#1b1038"/></linearGradient>
  <radialGradient id="orb" cx=".9" cy="0" r=".6"><stop offset="0" stop-color="#7c3aed" stop-opacity=".35"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient>
  <linearGradient id="barg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#e9d5ff"/></linearGradient>
  <linearGradient id="vg" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c4b5fd"/></linearGradient>
</defs>
<style>
  text{font-family:${FONT}}
  .v{font-size:34px;font-weight:800;fill:url(#vg);letter-spacing:-.5px}
  .l{font-size:12px;font-weight:700;fill:#a78bfa;letter-spacing:1.6px}
  .s{font-size:12.5px;fill:#8e84b3}
  .cap{font-size:12px;fill:#8e84b3;letter-spacing:.5px}
  .in{animation:rise .8s cubic-bezier(.2,.7,.2,1) both}
  @keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .bar{transform-box:fill-box;transform-origin:bottom;animation:grow .9s cubic-bezier(.2,.7,.2,1) both}
  @keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
</style>
<rect width="${W}" height="${H}" rx="18" fill="url(#bg)"/>
<rect width="${W}" height="${H}" rx="18" fill="url(#orb)"/>
${m}
<line x1="${chartX}" y1="${chartY + chartH + 0.5}" x2="${chartX + chartW}" y2="${chartY + chartH + 0.5}" stroke="#a78bfa" stroke-opacity=".2"/>
${bars}
<text x="${chartX}" y="${H - 18}" class="cap">LAST 52 WEEKS · آخر ٥٢ أسبوعاً</text>
<text x="${chartX + chartW}" y="${H - 18}" class="cap" text-anchor="end">updated ${today}</text>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="#a78bfa" stroke-opacity=".22"/>
</svg>
`;
}

// ---------- repo cards ----------
const LANG_COLORS = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', HTML: '#e34c26' };
async function repoCard(f) {
  const { repository: r } = await gql(
    `query($o:String!,$n:String!){ repository(owner:$o,name:$n){ stargazerCount forkCount primaryLanguage{ name color } } }`,
    { o: LOGIN, n: f.name }
  );
  const W = 440;
  const H = 170;
  const lang = r.primaryLanguage?.name || '';
  const color = r.primaryLanguage?.color || LANG_COLORS[lang] || '#a78bfa';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.title)}">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d0b1c"/><stop offset="1" stop-color="#1b1038"/></linearGradient>
  <radialGradient id="orb" cx="1" cy="0" r=".8"><stop offset="0" stop-color="#7c3aed" stop-opacity=".3"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient>
</defs>
<style>
  text{font-family:${FONT}}
  .t{font-size:19px;font-weight:700;fill:#f5f3ff}
  .d{font-size:13px;fill:#b9addf}
  .a{font-size:13px;fill:#a78bfa}
  .m{font-size:12.5px;fill:#8e84b3}
  .in{animation:rise .8s cubic-bezier(.2,.7,.2,1) both}
  @keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
</style>
<rect width="${W}" height="${H}" rx="16" fill="url(#bg)"/>
<rect width="${W}" height="${H}" rx="16" fill="url(#orb)"/>
<g class="in">
  <path transform="translate(24 22)" fill="#a78bfa" d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/>
  <text x="50" y="36" class="t">${esc(f.title)}</text>
  <text x="24" y="68" class="d">${esc(f.en[0])}</text>
  <text x="24" y="88" class="d">${esc(f.en[1])}</text>
  <text x="${W - 24}" y="116" class="a" text-anchor="end">${esc(f.ar)}</text>
  <circle cx="30" cy="144" r="6" fill="${color}"/>
  <text x="42" y="148.5" class="m">${esc(lang)}</text>
  ${r.stargazerCount + r.forkCount > 0 ? `<path transform="translate(${lang ? 140 : 30} 136)" fill="#8e84b3" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>
  <text x="${lang ? 162 : 52}" y="148.5" class="m">${fmt(r.stargazerCount)}</text>
  <path transform="translate(${lang ? 200 : 90} 136)" fill="#8e84b3" d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/>
  <text x="${lang ? 222 : 112}" y="148.5" class="m">${fmt(r.forkCount)}</text>` : ''}
  <text x="${W - 24}" y="148.5" class="m" text-anchor="end">open source · مفتوح المصدر</text>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="#a78bfa" stroke-opacity=".22"/>
</svg>
`;
}

mkdirSync('dist', { recursive: true });
writeFileSync('dist/stats.svg', statsCard());
for (const f of FEATURED) writeFileSync(`dist/repo-${f.name}.svg`, await repoCard(f));
console.log({ lastYear, allTime, current, longest, bestDay, years });
