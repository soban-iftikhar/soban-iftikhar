// Draws the last twelve months of contributions as a city.
// One sector is one month, one building is one day, and height is how much got done.
import { Iso, text, width, n, mix, rickshaw, lorry, car } from './iso.mjs';

const W = 1280, H = 800, U = 17, OX = 548, OY = 268;
const AVE = 2, COLS = 4, ROWS = 3, SW = 7, SD = 6;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const day = {
  bg: '#eef0ef', hill: '#aab3b4', road: '#dde1e0', lane: '#aeb7b8', slab: '#f7f8f8', plot: '#e6e9e8', tree: '#b9c2bf', ink: '#14191c', soft: '#5c676b',
  shadow: '#20272b', edge: '#7d888b', walls: ['#ffffff', '#fbfbfa', '#f3f5f4', '#e9edec', '#dfe4e4'], glass: '#a9b3b6', lit: null, accent: '#0b7a5c', trim: '#075a44',
};
const night = {
  bg: '#101417', hill: '#3a454a', road: '#1a2024', lane: '#455156', slab: '#20272b', plot: '#1a2023', tree: '#34423f', ink: '#f1f4f3', soft: '#98a4a8',
  shadow: '#07090b', edge: '#0c1012', walls: ['#56626a', '#4b565d', '#434e54', '#5f6b71', '#3c464c'], glass: '#20282c', lit: '#f0d6a2', accent: '#2bb088', trim: '#1d8465',
};

const rand = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const colX = c => c * (SW + AVE), rowY = r => r * (SD + AVE);

export function city(days, total, { dark = false } = {}) {
  const T = dark ? night : day, g = new Iso(U, OX, OY, { shadow: T.shadow, line: ` stroke="${T.edge}" stroke-width=".5" stroke-linejoin="round"`, right: dark ? .42 : .24 });
  const last = days.at(-1).date, counts = new Map(days.map(d => [d.date, d.count]));
  const [ly, lm] = last.split('-').map(Number);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(ly, lm - 12 + i, 1)); return [d.getUTCFullYear(), d.getUTCMonth()]; });
  const shown = months.flatMap(([y, m]) => days.filter(d => d.date.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)));
  const best = shown.reduce((a, d) => d.count > a.count ? d : a), [, bm, bd] = best.date.split('-').map(Number);
  const css = [], ground = [], shade = [];
  const height = c => .5 + .84 * (Math.sqrt(c) - 1);

  // ---- ground -------------------------------------------------------------
  const X1 = colX(COLS) - AVE, Y1 = rowY(ROWS) - AVE;
  ground.push(g.flat(-AVE, -AVE, X1 + 2 * AVE, Y1 + 2 * AVE, T.road));
  const dash = (a, b) => `M${g.p(...a).map(n).join(' ')}L${g.p(...b).map(n).join(' ')}`;
  let lanes = '';
  for (let r = 0; r <= ROWS; r++) lanes += dash([-AVE, rowY(r) - 1], [X1 + AVE, rowY(r) - 1]);
  for (let c = 0; c <= COLS; c++) lanes += dash([colX(c) - 1, -AVE], [colX(c) - 1, Y1 + AVE]);
  ground.push(`<path d="${lanes}" stroke="${T.lane}" stroke-width="1" stroke-dasharray="7 9" fill="none" opacity=".75"/>`);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ground.push(g.box(colX(c) - .3, rowY(r) - .3, 0, SW + .6, SD + .6, .12, T.slab));

  // ---- one sector ---------------------------------------------------------
  const tree = (x, y, k) => {
    const [a, b] = g.p(x + .5, y + .5, .12), s = 3 + k * 2.6;
    return `<path d="M${n(a)} ${n(b)}v${n(-s * 2)}" stroke="${T.soft}" stroke-width=".8"/><circle cx="${n(a)}" cy="${n(b - s * 2)}" r="${n(s)}" fill="${T.tree}"${g.line}/>`;
  };
  const windows = (x, y, w, d, h, date, wide) => {
    let off = '', on = '';
    const floors = Math.max(1, Math.floor((h - .12) / .46)), gap = h / floors, cols = wide ? 3 : 2;
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) for (const side of [0, 1]) {
      const a = (k + .2) / cols, e = (k + .8) / cols, z0 = .12 + f * gap + gap * .3, z1 = .12 + f * gap + gap * .74;
      const q = side ? [[x + w, y + a * d, z0], [x + w, y + e * d, z0], [x + w, y + e * d, z1], [x + w, y + a * d, z1]] : [[x + a * w, y + d, z0], [x + e * w, y + d, z0], [x + e * w, y + d, z1], [x + a * w, y + d, z1]];
      if (T.lit && rand(date + f + k + side) < .34) on += g.d(q); else off += g.d(q);
    }
    return `<path fill="${T.glass}" d="${off}"/>` + (on ? `<path fill="${T.lit}" d="${on}"/>` : '');
  };
  const crane = (x, y) => {
    const L = (a, b, w = 2.4, c = T.ink) => `<path d="${dash(a, b)}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
    const X = x + .5, Y = y + .5, top = 5.2;
    let s = g.box(x + .2, y + .2, .12, .6, .6, .25, T.walls[3]) + L([X, Y, .3], [X, Y, top], 2.4) + L([X, Y, top - .5], [X, Y, top + .7], 1.6);
    s += L([X + 1.3, Y, top - .5], [X - 3, Y, top - .5], 2.2) + L([X, Y, top + .7], [X - 2.7, Y, top - .4], 1.2) + L([X, Y, top + .7], [X + 1.2, Y, top - .4], 1.2);
    s += g.box(X + .8, Y - .25, top - 1, .5, .5, .45, T.walls[4]);
    return s + `<g class="hook">${L([X - 2.4, Y, top - .5], [X - 2.4, Y, top - 2.1], 1.2)}${g.box(X - 2.75, Y - .3, top - 2.5, .7, .6, .4, T.accent)}</g>`;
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
      if (!count) { ground.push(g.flat(x + m, y + m, 1 - 2 * m, 1 - 2 * m, T.plot, .12)); if (date === last) out += crane(x, y); continue; }
      const h = height(count), s = 1 - 2 * m, wall = date === best.date ? T.accent : T.walls[Math.floor(v * T.walls.length)], len2 = Math.min(1.5, h * .4);
      shade.push(g.d([[x + 1 - m, y + m, .12], [x + 1 - m + len2, y + m + len2 * .25, .12], [x + 1 - m + len2, y + 1 - m + len2 * .25, .12], [x + 1 - m, y + 1 - m, .12]]));
      let b = g.box(x + m, y + m, .12, s, s, h, wall, mix(wall, '#ffffff', dark ? .1 : .6));
      b += g.flat(x + m + .1, y + m + .1, s - .2, s - .2, mix(wall, T.shadow, dark ? .2 : .07), h + .12);
      b += windows(x + m, y + m, s, s, h, date, count > 8);
      if (count > 3 && v > .5) b += g.cyl(x + .4, y + .38, h + .12, .13, .22, T.walls[3]);
      if (count >= 16) b += g.box(x + .3, y + .3, h + .12, .4, .4, .35, wall, mix(wall, '#ffffff', .3)) + `<path d="${dash([x + .5, y + .5, h + .45], [x + .5, y + .5, h + 1.3])}" stroke="${T.ink}" stroke-width="1.5"/>`;
      out += `<g class="b" style="animation-delay:${n(.15 + i * .1 + (w + k) * .035)}s">${b}</g>`;
      if (date === last) out += crane(x, y);
    }
    return out;
  };
  const post = i => {
    const c = i % COLS, r = Math.floor(i / COLS), [a, b] = g.p(colX(c) - .3, rowY(r) + SD + .3, .1);
    const label = MONTHS[months[i][1]], w = width(label, 21);
    return `<path d="M${n(a)} ${n(b)}v-34" stroke="${T.ink}" stroke-width="1"/><circle cx="${n(a)}" cy="${n(b)}" r="2.2" fill="${T.ink}"/><rect x="${n(a - w - 14)}" y="${n(b - 56)}" width="${n(w + 14)}" height="25" fill="${T.bg}" stroke="${T.ink}" stroke-width="1"/>` + text(label, a - 7, b - 37, 21, { fill: T.ink, anchor: 'end' });
  };

  // ---- traffic, on the left as it should be -------------------------------
  // Each stretch of road is its own copy, so buildings in front really do hide the rickshaw.
  const layer = {}, put = (k, s) => (layer[k] = (layer[k] || '') + s);
  const LOOP = 64, lane = .5, xMid = colX(2) - 1, ya = rowY(1) - 1, yb = rowY(2) - 1, xe = colX(COLS) - 1, ye = rowY(ROWS) - 1, xw = -1;
  const P = [[xw, ya], [xMid, ya], [xMid, yb], [xe, yb], [xe, ye], [xw, ye], [xw, ya]];
  const off = [[0, -lane], [lane, 0], [-0, lane], [-lane, 0]];
  const segs = P.slice(1).map((b, i) => { const a = P[i], h = b[0] > a[0] ? 0 : b[1] > a[1] ? 1 : b[0] < a[0] ? 2 : 3; return { a: a.map((v, k) => v + off[h][k]), b: b.map((v, k) => v + off[h][k]), h, len: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) }; });
  // Join the lanes at the corners.
  segs.forEach((s, i) => { const t = segs[(i + 1) % segs.length], horiz = s.h % 2 === 0; const corner = horiz ? [t.a[0], s.a[1]] : [s.a[0], t.a[1]]; s.b = corner; t.a = [...corner]; });
  const sum = segs.reduce((t, s) => t + s.len, 0), where = ['y1', 'x2r1', 'y2', 'xE', 'yS', 'xW'];
  let at = 0;
  segs.forEach((s, i) => {
    const [ox, oy] = g.p(0, 0), A = g.p(...s.a), B = g.p(...s.b), t0 = at / sum * 100, t1 = (at += s.len) / sum * 100, f = v => v.toFixed(2);
    const mv = q => `transform:translate(${n(q[0] - ox)}px,${n(q[1] - oy)}px)`;
    css.push(`@keyframes r${i}{0%,${f(Math.max(0, t0 - .01))}%{opacity:${i ? 0 : 1};${mv(A)}}${f(t0)}%{opacity:1;${mv(A)}}${f(t1 - .01)}%{opacity:1;${mv(B)}}${f(Math.min(100, t1))}%,100%{opacity:0;${mv(B)}}}`);
    const rest = s.a.map((v, k) => v + (s.b[k] - v) * .55), q = g.p(...rest);
    css.push(`.r${i}{opacity:${i === 4 ? 1 : 0};${mv(q)};animation:r${i} ${LOOP}s linear -${n(LOOP * .62)}s infinite}`);
    put(where[i], `<g class="r${i}">${g.model(rickshaw({ body: T.accent, trim: T.trim, roof: dark ? '#c9d0d1' : '#f6f7f7' }), 0, 0, 0, s.h, .98)}</g>`);
  });
  const drive = (name, parts, y, x0, x1, secs, delay, key) => {
    const h = x1 > x0 ? 0 : 2, Y = y + (h ? lane : -lane), A = g.p(x0, Y), B = g.p(x1, Y), [ox, oy] = g.p(0, 0), m = q => `transform:translate(${n(q[0] - ox)}px,${n(q[1] - oy)}px)`;
    css.push(`@keyframes ${name}{0%{${m(A)};opacity:0}4%,96%{opacity:1}100%{${m(B)};opacity:0}}.${name}{${m(g.p(x0 + (x1 - x0) * .4, Y))};animation:${name} ${secs}s linear -${delay}s infinite}`);
    put(key, `<g class="${name}">${g.model(parts, 0, 0, 0, h, .82)}</g>`);
  };
  drive('truck', lorry(dark ? '#77848a' : undefined), ye, -1.5, X1 + 1.5, 44, 9, 'yS');
  drive('carA', car(dark ? '#7d8a90' : '#ffffff'), ya, X1 + 1.5, -1.5, 30, 12, 'y1');
  drive('carB', car(dark ? '#5d6a70' : '#c3cbcc'), yb, X1 + 1.5, -1.5, 37, 22, 'y2');

  let town = (layer.xW || '');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) { town += layer[`x${c}r${r}`] || ''; town += sector(r * COLS + c); }
    town += layer['y' + (r + 1)] || '';
  }
  // The ring road to the east runs behind nothing, the southern one in front of everything.
  town += (layer.xE || '') + (layer.yS || '');
  // Signs go last, so no lorry ever parks in front of a month.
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
    const cx = 1000, b = 384, w = dark ? '#aab5b8' : '#ffffff', s1 = mix(w, T.shadow, .1), s2 = mix(w, T.shadow, .26);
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
    + `<path fill="${T.accent}" d="M${n(W - 56 - width(`Tallest: ${bd} ${MONTHS[bm - 1]}, ${best.count}`, 28) - 26)} 734h15v15h-15z"/>`
    + text(`Tallest: ${bd} ${MONTHS[bm - 1]}, ${best.count}`, W - 56, 750, 28, { fill: T.soft, anchor: 'end' });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Muhammad Soban. A city built from ${total} contributions."><defs><clipPath id="k"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs><style>`
    + `.b{transform-box:fill-box;transform-origin:50% 100%;animation:up .7s cubic-bezier(.2,.7,.2,1) backwards}@keyframes up{from{transform:scaleY(.3)}}.hook{animation:hook 6s ease-in-out infinite alternate}@keyframes hook{to{transform:translate(12px,-22px)}}${css.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
    + `<g clip-path="url(#k)"><path fill="${T.bg}" d="M0 0h${W}v${H}H0z"/>${hills}${mosque}${ground.join('')}<path d="${shade.join('')}" fill="${T.shadow}" opacity="${dark ? .6 : .13}"/>${town}${words}</g></svg>`;
}
