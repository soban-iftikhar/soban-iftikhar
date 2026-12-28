// The project cards, the stack and the contact buttons. Each card is taken from the code of its repo.
// These change only when I edit them: node city/plates.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Iso, text, width, n, mix } from './iso.mjs';

// Three jewels, each with one job: sapphire for services, teal for data, gold for the piece that matters most.
const themes = {
  day: { bg: '#f4f7fa', ink: '#0f1b2d', soft: '#526479', grid: '#e4ebf2', a: '#6fa3dc', data: '#4db3aa', hi: '#eab03a', flow: '#6d86a3', edge: '#2c4a70', shadow: '#10233c', rim: '#d1dbe6', accent: '#1f5fa8', on: '#ffffff', dot: '#ffffff', cast: .12, right: .3 },
  night: { bg: '#0d1117', ink: '#f0f6fc', soft: '#9aabbe', grid: '#161d27', a: '#3a78bf', data: '#2a9489', hi: '#f2bd4b', flow: '#6f8aa8', edge: '#0a0f16', shadow: '#05080c', rim: '#2c3642', accent: '#5ea6f0', on: '#07192e', dot: '#cfe6ff', cast: .6, right: .4 },
};

// Every card shares one sheet: same size, same margins, same three sizes of type.
const W = 560, H = 376, U = 26, M = 28, LABEL = 19, NOTE = 18, TITLE = 32;
// Nodes are placed by where their footprint centre lands on the sheet.
const ground = ([a, b]) => [(a + 2 * b) / (2 * U), (2 * b - a) / (2 * U)];
const wrap = (s, size, max) => s.split(' ').reduce((l, w) => { const t = l.at(-1) ? l.at(-1) + ' ' + w : w; if (width(t, size) > max) l.push(w); else l[l.length - 1] = t; return l; }, ['']);
const svg = (w, h, label, inner, css = '', side = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-side} 0 ${w + 2 * side} ${h}" role="img" aria-label="${label}">${css && `<style>${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`}${inner}</svg>`;

function card(file, title, note, { nodes, flows = [], marks = [] }) {
  nodes = nodes.map(q => { const [x, y] = ground(q.at); return { ...q, x: x - q.w / 2, y: y - q.d / 2 }; });
  const by = Object.fromEntries(nodes.map(q => [q.id, q])), lines = wrap(note, NOTE, W - 2 * M);
  if (lines.length > 2 || width(title, TITLE, 'display') > W - 2 * M) console.warn(`${file}: words do not fit`);
  for (const [name, T] of Object.entries(themes)) {
    const g = new Iso(U, 0, 0, { shadow: T.shadow, line: ` stroke="${T.edge}" stroke-width=".9" stroke-linejoin="round"`, right: T.right });
    const path = pts => 'M' + pts.map(q => g.p(...q).map(n).join(' ')).join('L');
    let s = '', grid = '';
    for (let i = -24; i <= 32; i += 2) grid += path([[i, -24], [i, 32]]) + path([[-24, i], [32, i]]);
    s += `<path d="${grid}" stroke="${T.grid}" stroke-width="1" fill="none"/>`;
    for (const q of nodes) { const k = Math.min(1.1, q.h * .5); s += `<path d="${g.d([[q.x + q.w, q.y, 0], [q.x + q.w + k, q.y + k * .3, 0], [q.x + q.w + k, q.y + q.d + k * .3, 0], [q.x + q.w, q.y + q.d, 0]])}" fill="${T.shadow}" opacity="${T.cast}"/>`; }
    for (const f of flows) {
      const d = path(f.map(v => typeof v === 'string' ? ground(by[v].at) : ground(v))), hot = f.hot;
      s += `<path d="${d}" stroke="${hot ? T.accent : T.flow}" stroke-width="2" fill="none" opacity="${hot ? .4 : .55}"/><path class="f" d="${d}" stroke="${hot ? T.accent : T.ink}" stroke-width="${hot ? 4.4 : 3}" stroke-linecap="round" stroke-dasharray="1 17" fill="none"/>`;
    }
    for (const q of [...nodes].sort((a, b) => a.x + a.y + (a.w + a.d) / 2 - b.x - b.y - (b.w + b.d) / 2)) {
      const c = q.accent ? T.hi : q.data || q.kind === 'store' ? T.data : T.a, { x, y, w: W, d: D, h: H } = q;
      if (q.kind === 'store') for (let i = 0; i < 3; i++) s += g.cyl(x + W / 2, y + D / 2, i * H / 3, W / 2, H / 3 - .07, c, i === 2 ? c : mix(c, T.shadow, .12));
      else if (q.kind === 'layers') for (let i = 0; i < q.n; i++) { const z = i * H / q.n, t = H / q.n - .12; s += g.box(x, y, z, W, D, t, c); }
      else if (q.kind === 'steps') for (let i = 0; i < q.n; i++) { const z = i * H / q.n, t = H / q.n, m = i * q.inset, c2 = q.tip && i === q.n - 1 ? T.hi : c; s += g.box(x + m, y + m, z, W - 2 * m, D - 2 * m, t, c2); }
      else if (q.kind === 'bars') for (let i = 0; i < 3; i++) s += g.box(x + i * W / 3, y, 0, W / 3 - .12, D, H * (i + 1.2) / 3.2, c);
      else if (q.kind === 'chip') { for (let i = 0; i < 5; i++) s += g.box(x + .2 + i * .32, y - .2, 0, .12, D + .4, .08, c) + g.box(x - .2, y + .2 + i * .32, 0, W + .4, .12, .08, c); s += g.box(x, y, .06, W, D, H, c) + g.flat(x + .45, y + .45, W - .9, D - .9, mix(T.a, T.shadow, .22), H + .06); }
      else if (q.kind === 'queue') for (let i = 0; i < 5; i++) s += g.box(x + i * W / 5, y, 0, W / 5 - .12, D, H, c);
      else if (q.kind === 'gate') s += g.box(x, y, 0, W, D * .3, H, c) + g.box(x, y + D * .7, 0, W, D * .3, H, c) + g.box(x, y, H, W, D, .22, c);
      else if (q.kind === 'client') s += g.box(x, y, 0, W, D, .14, c) + g.box(x, y, .14, .14, D, H, c) + g.right(x + .14, y + D, .14, `<path d="M.12-${H - .14}H${D - .12}V-.14H.12Z" fill="${mix(T.a, T.shadow, name === 'day' ? .16 : .5)}"/>`);
      else {
        s += g.box(x, y, 0, W, D, H, c);
        if (q.kind === 'server') for (let i = 1; i < 4; i++) s += `<path d="${path([[x, y + D, H * i / 4], [x + W, y + D, H * i / 4], [x + W, y, H * i / 4]])}" stroke="${T.edge}" stroke-width=".9" fill="none"/>`;
        if (q.kind === 'server') s += [0, 1, 2, 3].map(i => { const [a, b] = g.p(x + .22, y + D, H * (i + .5) / 4); return `<circle cx="${n(a)}" cy="${n(b)}" r="2.6" fill="${q.accent ? T.edge : T.dot}"/>`; }).join('');
      }
    }
    const label = (t, a, b, X, Y, anchor) => {
      const w = width(t, LABEL), at = anchor === 'end' ? X - 6 : anchor === 'start' ? X + 6 : X, left = anchor === 'end' ? at - w : anchor === 'start' ? at : at - w / 2;
      const base = anchor !== 'middle' ? Y + 6.5 : Y < b ? Y - 6 : Y + 18;
      if (left < 12 || left + w > W - 12 || base < 24 || base > H - 108) console.warn(`${file}: "${t}" runs off the drawing`);
      return `<path d="M${n(a)} ${n(b)}L${n(X)} ${n(Y)}" stroke="${T.ink}" stroke-width="1.1"/><circle cx="${n(a)}" cy="${n(b)}" r="2.6" fill="${T.ink}"/><rect x="${n(left - 3)}" y="${n(base - 16)}" width="${n(w + 6)}" height="21" fill="${T.bg}" opacity=".85"/>` + text(t, at, base, LABEL, { fill: T.ink, anchor });
    };
    for (const q of nodes) if (q.name) {
      if (q.side === 'under') { const [a, b] = g.p(q.x + q.w * (q.kind === 'store' ? .85 : 1), q.y + q.d * (q.kind === 'store' ? .85 : 1)); s += label(q.name, a, b, a, q.drop ?? b + 9, 'middle'); }
      else if (q.side === 'left') { const [a, b] = g.p(q.x, q.y + q.d, q.h / 2); s += label(q.name, a, b, a - 14, b, 'end'); }
      else { const [a, b] = q.kind === 'client' ? g.p(q.x + .07, q.y + q.d / 2, q.h + .14) : g.p(q.x + q.w / 2, q.y + q.d / 2, q.h + (q.kind === 'gate' ? .22 : 0)); s += label(q.name, a, b, a, b - 22, 'middle'); }
    }
    for (const m of marks) { const q = by[m.on], k = m.i * (q.inset || 0), z = (m.i + .45) * q.h / q.n, r = m.side === 'start', [a, b] = r ? g.p(q.x + q.w - k, q.y + k, z) : g.p(q.x + k, q.y + q.d - k, z); s += label(m.name, a, b, r ? m.x : m.x, b, m.side); }
    s += `<path fill="${T.bg}" d="M0 ${H - 106}h${W}v106H0z"/>` + text(title, M - 1, H - 72, TITLE, { font: 'display', fill: T.ink }) + lines.map((l, i) => text(l, M, H - 44 + i * 23, NOTE, { fill: T.soft })).join('');
    writeFileSync(`assets/${file}-${name}.svg`, svg(W, H, `${title}. ${note}`, `<defs><clipPath id="k"><rect width="${W}" height="${H}" rx="6"/></clipPath></defs><g clip-path="url(#k)"><path fill="${T.bg}" d="M0 0h${W}v${H}H0z"/>${s}</g><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="5.5" fill="none" stroke="${T.rim}" stroke-width="1.5"/>`, '.f{animation:f 1.6s linear infinite}@keyframes f{to{stroke-dashoffset:-18}}', 3)); // 3 of air each side evens out the gaps between cards
  }
}
const hot = (...f) => Object.assign(f, { hot: true });
mkdirSync('assets', { recursive: true });

// Flows run along the drawing's own axes, so a step of 104 across is 52 up or down.
card('leads', 'LEADS', 'Property lead generation for Pakistan. Crawling has its own queue, so a slow site never holds up scoring.', {
  nodes: [
    { id: 'sites', kind: 'queue', at: [74, 104], w: 1.7, d: 1.3, h: .6, name: 'Four portals' },
    { id: 'crawl', kind: 'server', at: [178, 156], w: 1.6, d: 1.6, h: 1.3, name: 'Crawler' },
    { id: 'pg', kind: 'store', at: [282, 104], w: 1.5, d: 1.5, h: 1.1, name: 'PostgreSQL' },
    { id: 'redis', kind: 'queue', data: true, at: [282, 208], w: 1.7, d: 1.3, h: .6, name: 'Redis', side: 'under' },
    { id: 'main', kind: 'server', accent: true, at: [386, 156], w: 1.6, d: 1.6, h: 1.6, name: 'Worker' },
    { id: 'wa', at: [490, 104], w: 1.3, d: 1.3, h: .6, name: 'WhatsApp' },
  ],
  flows: [hot('sites', 'crawl'), hot('crawl', 'pg'), hot('pg', 'main'), hot('main', 'wa'), ['crawl', 'redis'], ['redis', 'main']],
});

card('learnova', 'Learnova', 'An LMS in Java 21 and Spring Boot, layered behind a JWT filter. Courses, quizzes, chat, three roles.', {
  nodes: [
    { id: 'ui', kind: 'client', at: [82, 96], w: 1.1, d: 1.6, h: .9, name: 'React' },
    { id: 'jwt', kind: 'gate', accent: true, at: [184, 147], w: .4, d: 1.8, h: 1.2, name: 'JWT filter' },
    { id: 'api', kind: 'layers', n: 3, at: [296, 203], w: 2.1, d: 2.1, h: 1.9, name: 'Spring Boot' },
    { id: 'oauth', at: [204, 249], w: 1, d: 1, h: .5, name: 'OAuth2', side: 'left' },
    { id: 'db', kind: 'store', at: [444, 129], w: 1.5, d: 1.5, h: 1.1, name: 'PostgreSQL' },
  ],
  flows: [hot('ui', 'jwt', 'api'), hot('api', 'db'), ['oauth', 'api']],
});

card('java', 'Java, from the ground up', 'A working reference, from the basics to edge cases, memory and performance traps.', {
  nodes: [
    { id: 'code', kind: 'layers', n: 3, at: [188, 166], w: 2.4, d: 2.4, h: 2.7 },
    { id: 'jvm', kind: 'steps', n: 3, inset: .62, tip: true, at: [372, 166], w: 3.4, d: 3.4, h: 2.4 },
  ],
  marks: [...['Basics', 'OOP', 'DSA'].map((name, i) => ({ on: 'code', i, name, side: 'end', x: 104 })), ...['JDK', 'JRE', 'JVM'].map((name, i) => ({ on: 'jvm', i, name, side: 'start', x: 482 }))],
});

const row = (y, list) => list.map((q, i) => ({ id: q.name, at: [82 + i * 132, y], w: 1.4, d: 1.4, side: 'under', drop: y + 30, ...q }));
card('academic', 'Academic projects', 'Eight university projects in one repository, from x86 assembly up to a Kubernetes pipeline.', {
  nodes: [
    ...row(74, [{ name: 'E-voting', kind: 'server', accent: true, h: 1.2 }, { name: 'Linux Guardian', kind: 'layers', n: 4, h: 1.2 }, { name: 'Mini CTF', kind: 'gate', w: .6, h: 1 }, { name: 'House prices', kind: 'bars', data: true, h: 1.3 }]),
    ...row(196, [{ name: 'Confessions', kind: 'client', w: 1, h: 1.1 }, { name: 'AMDA', kind: 'steps', n: 2, inset: .4, h: .8 }, { name: 'x86 game', kind: 'chip', w: 1.7, d: 1.7, h: .3 }, { name: 'Design labs', kind: 'queue', d: 1.2, h: .7 }]),
  ],
});

// ---- the stack: official logos on one grid ----------------------------------
// Four groups of six, on sheets as wide as the cards, so every column lines up with the page.
const logos = JSON.parse(readFileSync(new URL('./logos.json', import.meta.url)));
// Marks that are black or very dark get their reversed version on a dark page.
const onDark = {
  'pandas': a => a.replaceAll('#130754', '#ffffff'),
  'Express': a => `<g fill="#ffffff">${a}</g>`,
  'Next.js': a => `<g fill="#ffffff">${a.replaceAll('stop-color="#fff"', 'stop-color="#000"')}</g>`,
  'MySQL': a => a.replace(/#00618a/gi, '#5cb0d8'),
};
const groups = {
  backend: ['Backend', ['Java', 'Spring Boot', 'Python', 'FastAPI', 'Node', 'Express']],
  frontend: ['Frontend', ['React', 'Next.js', 'Tailwind', 'TypeScript', 'JavaScript', 'HTML']],
  data: ['Data and ML', ['PostgreSQL', 'MySQL', 'pandas', 'MongoDB', 'Redis', 'scikit-learn']],
  delivery: ['Delivery', ['Docker', 'Kubernetes', 'GitHub Actions', 'Jenkins', 'Git', 'Postman']],
};
for (const [name, T] of Object.entries(themes)) {
  for (const [file, [title, items]] of Object.entries(groups)) {
    const h = 178, logo = 34, cols = [0, 182, 364];
    const s = text(title, 0, 25, 20, { font: 'display', fill: T.ink }) + `<path d="M0 41.500H${W}" stroke="${T.rim}" stroke-width="1.5"/>` + items.map((t, i) => {
      const [box, art] = logos[t], x = cols[i % 3], y = 62 + Math.floor(i / 3) * 56, draw = name === 'night' && onDark[t] ? onDark[t](art) : art;
      if (x + logo + 12 + width(t, LABEL) > (cols[i % 3 + 1] || W + 8) - 6) console.warn('stack name too long: ' + t);
      return `<svg x="${x}" y="${y}" width="${logo}" height="${logo}" viewBox="${box}">${draw}</svg>` + text(t, x + logo + 12, y + 24, LABEL, { fill: T.ink });
    }).join('');
    writeFileSync(`assets/stack-${file}-${name}.svg`, svg(W, h, `${title}: ${items.join(', ')}`, s, '', 3));
  }

  // ---- contact, three small buttons ---------------------------------------
  [['portfolio', 'Portfolio', 'M0 1h17v13H0zM0 5h17'], ['linkedin', 'LinkedIn', 'M1 6v8M1 1.500v.1M6 14V6M6 9.500C6 5 14 4 14 9.500V14'], ['email', 'Email', 'M0 1h17v13H0zM0 1.500l8.500 7 8.500-7']].forEach(([file, label, mark], i) => {
    const w = 136, h = 42, on = !i, ink = on ? T.on : T.ink, x = (w - 26 - width(label, 19)) / 2;
    writeFileSync(`assets/${file}-${name}.svg`, svg(w, h, label, `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="6" fill="${on ? T.accent : T.bg}" stroke="${on ? T.accent : T.rim}" stroke-width="1.5"/><path transform="translate(${n(x)} 13.500)" d="${mark}" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>${text(label, x + 26, 27.6, 19, { fill: ink })}`));
  });
}
