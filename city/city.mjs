// Draws the last twelve months of contributions as a city.
// One sector is one month, one building is one day, and height is how much got done.
import { Iso, text, width, n, mix } from './iso.mjs';

const W = 1280, H = 800, U = 18.5, OX = 545, OY = 262;
const AVE = 1.3, COLS = 4, ROWS = 3, SW = 7, SD = 6;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const day = {
  bg: '#f5f2f9', hill: '#c3b3da', road: '#e6ddf1', slab: '#fbf9fd', plot: '#ece5f5', tree: '#b9a3d8', ink: '#1d1429', soft: '#64587a',
  shadow: '#2a1840', edge: '#7d62a6', walls: ['#e9dff6', '#cdb6ea', '#a884d6', '#8353bd', '#5f2f9e'], glass: ['#b9a3d8', '#9a7cc6', '#7c55b3', '#5f3696', '#43206f'], lit: null, gold: '#c98a1b', stone: '#e3d8f2',
};
const night = {
  bg: '#130e1c', hill: '#45365f', road: '#1e172b', slab: '#251c36', plot: '#1c1529', tree: '#43345f', ink: '#f5f1fa', soft: '#aa9cc0',
  shadow: '#08050d', edge: '#0f0a17', walls: ['#3f3060', '#553d86', '#7050ae', '#9068d6', '#b48cf2'], glass: ['#2a2041', '#38285a', '#4a3477', '#5f4394', '#7a59b5'], lit: '#f3cf86', gold: '#f0b94a', stone: '#a88fd0',
};
// More done in a day: taller, and a deeper shade.
const level = c => c > 20 ? 4 : c > 10 ? 3 : c > 5 ? 2 : c > 2 ? 1 : 0;

const rand = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const colX = c => c * (SW + AVE), rowY = r => r * (SD + AVE);

export function city(days, total, { dark = false } = {}) {
  const T = dark ? night : day, g = new Iso(U, OX, OY, { shadow: T.shadow, line: ` stroke="${T.edge}" stroke-width=".5" stroke-linejoin="round"`, right: dark ? .42 : .24 });
  const last = days.at(-1).date, counts = new Map(days.map(d => [d.date, d.count]));
  const [ly, lm] = last.split('-').map(Number);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(ly, lm - 12 + i, 1)); return [d.getUTCFullYear(), d.getUTCMonth()]; });
  const shown = months.flatMap(([y, m]) => days.filter(d => d.date.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)));
  const best = shown.reduce((a, d) => d.count > a.count ? d : a), [, bm, bd] = best.date.split('-').map(Number);
  const ground = [], shade = [];
  const height = c => .5 + .84 * (Math.sqrt(c) - 1);

  // ---- ground -------------------------------------------------------------
  const X1 = colX(COLS) - AVE, Y1 = rowY(ROWS) - AVE;
  ground.push(g.flat(-AVE, -AVE, X1 + 2 * AVE, Y1 + 2 * AVE, T.road));
  const dash = (a, b) => `M${g.p(...a).map(n).join(' ')}L${g.p(...b).map(n).join(' ')}`;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ground.push(g.box(colX(c) - .3, rowY(r) - .3, 0, SW + .6, SD + .6, .12, T.slab));

  // ---- one sector ---------------------------------------------------------
  const tree = (x, y, k) => {
    const [a, b] = g.p(x + .5, y + .5, .12), s = 3 + k * 2.6;
    return `<path d="M${n(a)} ${n(b)}v${n(-s * 2)}" stroke="${T.soft}" stroke-width=".8"/><circle cx="${n(a)}" cy="${n(b - s * 2)}" r="${n(s)}" fill="${T.tree}"${g.line}/>`;
  };
  const windows = (x, y, w, d, h, date, wide, glass) => {
    let off = '', on = '';
    const floors = Math.max(1, Math.floor((h - .12) / .46)), gap = h / floors, cols = wide ? 3 : 2;
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) for (const side of [0, 1]) {
      const a = (k + .2) / cols, e = (k + .8) / cols, z0 = .12 + f * gap + gap * .3, z1 = .12 + f * gap + gap * .74;
      const q = side ? [[x + w, y + a * d, z0], [x + w, y + e * d, z0], [x + w, y + e * d, z1], [x + w, y + a * d, z1]] : [[x + a * w, y + d, z0], [x + e * w, y + d, z0], [x + e * w, y + d, z1], [x + a * w, y + d, z1]];
      if (T.lit && rand(date + f + k + side) < .34) on += g.d(q); else off += g.d(q);
    }
    return `<path fill="${glass}" d="${off}"/>` + (on ? `<path fill="${T.lit}" d="${on}"/>` : '');
  };
  const sector = i => {
    const [yy, mm] = months[i], c = i % COLS, r = Math.floor(i / COLS), first = new Date(Date.UTC(yy, mm, 1)).getUTCDay(), len = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    let out = '';
    for (let w = 0; w < SD; w++) for (let k = 0; k < SW; k++) {
      const num = w * 7 + k - first + 1, x = colX(c) + k, y = rowY(r) + w;
      if (num < 1 || num > len) { ground.push(g.flat(x, y, 1, 1, T.plot, .12)); const v = rand(`${i}t${w}${k}`); if (v > .45) out += tree(x, y, v); continue; }
      const date = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`, count = counts.get(date) || 0, v = rand(date);
      const m = .1;
      if (date > last) { ground.push(`<path d="${g.d([[x + m, y + m, .12], [x + 1 - m, y + m, .12], [x + 1 - m, y + 1 - m, .12], [x + m, y + 1 - m, .12]])}" fill="none" stroke="${T.soft}" stroke-dasharray="3 3" opacity=".6"/>`); continue; }
      if (!count) { ground.push(g.flat(x + m, y + m, 1 - 2 * m, 1 - 2 * m, T.plot, .12)); continue; }
      const h = height(count), s = 1 - 2 * m, top = date === best.date, k5 = level(count), wall = top ? T.gold : T.walls[k5], glass = top ? mix(T.gold, T.shadow, .45) : T.glass[k5], len2 = Math.min(1.5, h * .4);
      shade.push(g.d([[x + 1 - m, y + m, .12], [x + 1 - m + len2, y + m + len2 * .25, .12], [x + 1 - m + len2, y + 1 - m + len2 * .25, .12], [x + 1 - m, y + 1 - m, .12]]));
      let b = g.box(x + m, y + m, .12, s, s, h, wall, mix(wall, '#ffffff', dark ? .12 : .3));
      b += g.flat(x + m + .1, y + m + .1, s - .2, s - .2, mix(wall, T.shadow, dark ? .2 : .07), h + .12);
      b += windows(x + m, y + m, s, s, h, date, count > 8, glass);
      if (count > 3 && v > .5) b += g.cyl(x + .4, y + .38, h + .12, .13, .22, wall);
      if (count >= 16) b += g.box(x + .3, y + .3, h + .12, .4, .4, .35, wall, mix(wall, '#ffffff', .3)) + `<path d="${dash([x + .5, y + .5, h + .45], [x + .5, y + .5, h + 1.3])}" stroke="${T.ink}" stroke-width="1.5"/>`;
      out += `<g class="b" style="animation-delay:${n(.15 + i * .1 + (w + k) * .035)}s">${b}</g>`;
    }
    return out;
  };
  const post = i => {
    const c = i % COLS, r = Math.floor(i / COLS), [a, b] = g.p(colX(c) - .3, rowY(r) + SD + .3, .1);
    const label = MONTHS[months[i][1]], w = width(label, 21);
    return `<path d="M${n(a)} ${n(b)}v-34" stroke="${T.ink}" stroke-width="1"/><circle cx="${n(a)}" cy="${n(b)}" r="2.2" fill="${T.ink}"/><rect x="${n(a - w - 14)}" y="${n(b - 56)}" width="${n(w + 14)}" height="25" fill="${T.bg}" stroke="${T.ink}" stroke-width="1"/>` + text(label, a - 7, b - 37, 21, { fill: T.ink, anchor: 'end' });
  };

  let town = '';
  for (let i = 0; i < 12; i++) town += sector(i);
  // Signs go last, so no tower ever hides a month.
  for (let i = 0; i < 12; i++) town += post(i);

  // ---- hills, mosque, sky -------------------------------------------------
  const ridge = k => {
    const pts = [];
    for (let x = 0; x <= W; x += 16) {
      const t = x / W, e = Math.max(0, Math.min(1, (t - .48) / .3)), rise = .22 + .78 * e * e * (3 - 2 * e), lift = 26 + 92 * Math.pow(Math.sin(Math.min(1, t * .78 + .12) * Math.PI), 2) + 40 * t;
      const wave = .55 + .22 * Math.sin(t * 7.3 + k * .33) + .15 * Math.sin(t * 15.1 - k * .52 + 1) + .08 * Math.sin(t * 31 + k * .9);
      pts.push(`${x} ${n(236 + k * 13 - lift * rise * wave * (1.25 - k * .055))}`);
    }
    return `<path fill="${T.bg}" stroke="${T.hill}" stroke-width="${k % 4 ? .9 : 1.6}" d="M-4 ${H}L${pts.join('L')}L${W + 4} ${H}Z"/>`;
  };
  const hills = Array.from({ length: 15 }, (_, k) => ridge(k)).join('');
  const mosque = (() => {
    const cx = 1000, b = 384, w = T.stone, s1 = mix(w, T.shadow, .1), s2 = mix(w, T.shadow, .26);
    const mn = (x, h) => `<path fill="${w}" d="M${x - 4} ${b}V${b - h}h4V${b}z"/><path fill="${s2}" d="M${x} ${b}V${b - h}h4V${b}z"/><path fill="${s1}" d="M${x - 5.5} ${b - h * .84}h11v5h-11z"/><path fill="${w}" d="M${x - 4} ${b - h}L${x} ${b - h - 38}V${b - h}z"/><path fill="${s2}" d="M${x + 4} ${b - h}L${x} ${b - h - 38}V${b - h}z"/>`;
    return `<g stroke="${T.edge}" stroke-width=".6" stroke-linejoin="round">` + mn(cx - 78, 142) + mn(cx + 78, 142)
      + `<path fill="${s1}" d="M${cx - 112} ${b}L${cx - 60} ${b - 34} ${cx} ${b - 112} ${cx + 60} ${b - 34} ${cx + 112} ${b}Z"/>`
      + `<path fill="${w}" d="M${cx - 112} ${b}L${cx - 60} ${b - 34} ${cx} ${b - 112} ${cx - 30} ${b}Z"/><path fill="${s2}" d="M${cx + 112} ${b}L${cx + 60} ${b - 34} ${cx} ${b - 112} ${cx + 30} ${b}Z"/>`
      + `<path fill="${mix(w, T.shadow, .06)}" d="M${cx} ${b - 112}L${cx - 30} ${b}H${cx}Z"/><path fill="${T.lit || s2}" d="M${cx - 17} ${b}L${cx} ${b - 58} ${cx + 17} ${b}Z" opacity="${T.lit ? 1 : .6}"/>`
      + `<path d="M${cx} ${b - 112}v-18" stroke="${T.ink}" stroke-width="1.4"/>`
      + mn(cx - 118, 158) + mn(cx + 118, 158) + `<path fill="${s1}" d="M${cx - 150} ${b}h300v7h-300z"/></g>`;
  })();

  const words = text('Muhammad Soban', 56, 122, 92, { font: 'display', fill: T.ink })
    + text('Systems design and full-stack engineering', 59, 172, 32, { fill: T.soft })
    + text(total.toLocaleString('en-US'), 56, 676, 60, { font: 'display', fill: T.ink })
    + text('contributions in the last year.', 58, 715, 28, { fill: T.soft })
    + text('One building for every day.', 58, 750, 28, { fill: T.soft })
    + `<path fill="${T.gold}" d="M${n(W - 56 - width(`Tallest: ${bd} ${MONTHS[bm - 1]}, ${best.count}`, 28) - 26)} 734h15v15h-15z"/>`
    + text(`Tallest: ${bd} ${MONTHS[bm - 1]}, ${best.count}`, W - 56, 750, 28, { fill: T.soft, anchor: 'end' });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Muhammad Soban. A city built from ${total} contributions."><defs><clipPath id="k"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs><style>`
    + `.b{transform-box:fill-box;transform-origin:50% 100%;animation:up .7s cubic-bezier(.2,.7,.2,1) backwards}@keyframes up{from{transform:scaleY(.3)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
    + `<g clip-path="url(#k)"><path fill="${T.bg}" d="M0 0h${W}v${H}H0z"/>${hills}${mosque}${ground.join('')}<path d="${shade.join('')}" fill="${T.shadow}" opacity="${dark ? .6 : .13}"/>${town}${words}</g></svg>`;
}
