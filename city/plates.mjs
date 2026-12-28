// Architecture drawings, one per project, taken from the code of each repo.
// These change only when I edit them: node city/plates.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { Iso, text, width, n, mix } from './iso.mjs';

const themes = {
  day: { bg: '#eef0ef', ink: '#14191c', soft: '#566165', grid: '#dce0df', a: '#ffffff', b: '#f1f3f3', c: '#d5dbdb', flow: '#7d888b', edge: '#5f6a6e', shadow: '#20272b', rim: '#d5dbda', accent: '#e0452b', cast: .1, right: .24 },
  night: { bg: '#101417', ink: '#f1f4f3', soft: '#a1adb1', grid: '#1b2125', a: '#6a777e', b: '#566269', c: '#414c52', flow: '#75838a', edge: '#0c1012', shadow: '#07090b', rim: '#313a40', accent: '#f0563a', cast: .6, right: .42 },
};

function draw(file, { title, lines, w = 800, h = 600, u, ox, oy, nodes, flows = [], zones = [], size = 27 }) {
  const by = Object.fromEntries(nodes.map(q => [q.id, q]));
  for (const [name, T] of Object.entries(themes)) {
    const g = new Iso(u, ox, oy, { shadow: T.shadow, line: ` stroke="${T.edge}" stroke-width=".9" stroke-linejoin="round"`, right: T.right });
    const path = pts => 'M' + pts.map(q => g.p(...q).map(n).join(' ')).join('L');
    let s = '', grid = '';
    for (let i = -24; i <= 24; i++) grid += path([[i, -24], [i, 24]]) + path([[-24, i], [24, i]]);
    s += `<path d="${grid}" stroke="${T.grid}" stroke-width="1" fill="none"/>`;
    for (const z of zones) {
      s += `<path d="${g.d([[z.x, z.y, 0], [z.x + z.w, z.y, 0], [z.x + z.w, z.y + z.d, 0], [z.x, z.y + z.d, 0]])}" fill="${mix(T.bg, T.ink, .05)}" stroke="${T.soft}" stroke-width="1.4" stroke-dasharray="7 6"/>`;
    }
    for (const q of nodes) { const k = Math.min(1.2, q.h * .5); s += `<path d="${g.d([[q.x + q.w, q.y, 0], [q.x + q.w + k, q.y + k * .3, 0], [q.x + q.w + k, q.y + q.d + k * .3, 0], [q.x + q.w, q.y + q.d, 0]])}" fill="${T.shadow}" opacity="${T.cast}"/>`; }
    for (const f of flows) {
      const p = f.map(v => typeof v === 'string' ? [by[v].x + by[v].w / 2, by[v].y + by[v].d / 2] : v), hot = f.hot, d = path(p);
      s += `<path d="${d}" stroke="${hot ? T.accent : T.flow}" stroke-width="${hot ? 3 : 2}" fill="none" opacity="${hot ? .35 : .5}"/><path class="f" d="${d}" stroke="${hot ? T.accent : T.ink}" stroke-width="${hot ? 5 : 3.4}" stroke-linecap="round" stroke-dasharray="1 23" fill="none"/>`;
    }
    for (const q of [...nodes].sort((a, b) => a.x + a.y + (a.w + a.d) / 2 - b.x - b.y - (b.w + b.d) / 2)) {
      const c = q.accent ? T.accent : T.a, { x, y, w: W, d: D, h: H } = q;
      if (q.kind === 'store') for (let i = 0; i < 3; i++) s += g.cyl(x + W / 2, y + D / 2, i * H / 3, W / 2, H / 3 - .07, c, i === 2 ? c : mix(c, T.shadow, .12));
      else if (q.kind === 'layers') q.layers.forEach((l, i) => { const z = i * H / q.layers.length, t = H / q.layers.length - .16; s += g.box(x, y, z, W, D, t, c) + g.left(x, y + D, z, text(l, W / 2, -t / 2 + .13, .38, { fill: q.accent ? '#ffffff' : name === 'day' ? T.ink : '#ffffff', anchor: 'middle' })); });
      else if (q.kind === 'steps') q.steps.forEach((l, i) => { const z = i * H / q.steps.length, t = H / q.steps.length, m = i * .62, c2 = !q.plain && i === q.steps.length - 1 ? T.accent : c; s += g.box(x + m, y + m, z, W - 2 * m, D - 2 * m, t, c2) + g.left(x + m, y + D - m, z, text(l, (W - 2 * m) / 2, -t / 2 + .15, .42, { font: 'display', fill: c2 === T.accent || name === 'night' ? '#ffffff' : T.ink, anchor: 'middle' })); });
      else if (q.kind === 'bars') for (let i = 0; i < 3; i++) s += g.box(x + i * W / 3, y, 0, W / 3 - .12, D, H * (i + 1.2) / 3.2, c);
      else if (q.kind === 'chip') { for (let i = 0; i < 5; i++) s += g.box(x + .2 + i * .32, y - .2, 0, .12, D + .4, .08, c) + g.box(x - .2, y + .2 + i * .32, 0, W + .4, .12, .08, c); s += g.box(x, y, .06, W, D, H, c) + g.flat(x + .45, y + .45, W - .9, D - .9, mix(T.a, T.shadow, .22), H + .06); }
      else if (q.kind === 'queue') for (let i = 0; i < 5; i++) s += g.box(x + i * W / 5, y, 0, W / 5 - .12, D, H, c);
      else if (q.kind === 'gate') s += g.box(x, y, 0, W, D * .3, H, c) + g.box(x, y + D * .7, 0, W, D * .3, H, c) + g.box(x, y, H, W, D, .22, c);
      else if (q.kind === 'client') s += g.box(x, y, 0, W, D, .14, c) + g.box(x, y, .14, .14, D, H, c) + g.right(x + .14, y + D, .14, `<path d="M.12-${H - .14}H${D - .12}V-.14H.12Z" fill="${mix(T.a, T.shadow, name === 'day' ? .16 : .5)}"/>`);
      else {
        s += g.box(x, y, 0, W, D, H, c);
        if (q.kind === 'server') for (let i = 1; i < 4; i++) s += `<path d="${path([[x, y + D, H * i / 4], [x + W, y + D, H * i / 4], [x + W, y, H * i / 4]])}" stroke="${T.edge}" stroke-width=".9" fill="none"/>`;
        if (q.kind === 'server') s += [0, 1, 2, 3].map(i => { const [a, b] = g.p(x + .22, y + D, H * (i + .5) / 4); return `<circle cx="${n(a)}" cy="${n(b)}" r="2.6" fill="${q.accent ? '#fff' : T.accent}"/>`; }).join('');
      }
    }
    for (const q of nodes) if (q.name && q.below) {
      const [a, b] = g.p(q.x + q.w * (q.kind === 'store' ? .85 : 1), q.y + q.d * (q.kind === 'store' ? .85 : 1), 0), Y = b + (q.lift ?? 22), W = Math.max(width(q.name, size), q.sub ? width(q.sub, size * .85) : 0);
      s += `<path d="M${n(a)} ${n(b)}V${n(Y)}" stroke="${T.ink}" stroke-width="1.3"/><circle cx="${n(a)}" cy="${n(b)}" r="3.4" fill="${T.ink}"/><rect x="${n(a - W / 2 - 5)}" y="${n(Y + 3)}" width="${n(W + 10)}" height="${n(size * (q.sub ? 2.15 : 1.1))}" fill="${T.bg}" opacity=".86"/>`
        + text(q.name, a, Y + size, size, { font: 'display', fill: T.ink, anchor: 'middle' }) + (q.sub ? text(q.sub, a, Y + size * 2.05, size * .85, { fill: T.soft, anchor: 'middle' }) : '');
    }
    for (const q of nodes) if (q.name && !q.below) {
      const [a, b] = g.p(q.x + q.w / 2, q.y + q.d / 2, q.kind === 'client' ? q.h * .6 : q.h), lift = q.lift ?? 44, X = a + (q.dx || 0), Y = b - lift, sub = q.sub ? size * 1.05 : 0, W = Math.max(width(q.name, size), q.sub ? width(q.sub, size * .85) : 0);
      const at = q.side === 'l' ? X - 10 : q.side === 'r' ? X + 10 : X, anchor = q.side === 'l' ? 'end' : q.side === 'r' ? 'start' : 'middle';
      const left = anchor === 'start' ? at : anchor === 'end' ? at - W : at - W / 2;
      if (left < 14 || left + W > w - 14 || Y - sub - size < 6) console.warn(`${file}: "${q.name}" runs off the page`);
      const y1 = q.side ? Y + size * .3 : Y - 9 - sub;
      s += `<path d="M${n(a)} ${n(b)}L${n(X)} ${n(Y)}" stroke="${T.ink}" stroke-width="1.3"/><circle cx="${n(a)}" cy="${n(b)}" r="3.4" fill="${T.ink}"/>`;
      s += `<rect x="${n(left - 5)}" y="${n(y1 - size * .82)}" width="${n(W + 10)}" height="${n(size * 1.05 + sub)}" fill="${T.bg}" opacity=".86"/>` + text(q.name, at, y1, size, { font: 'display', fill: T.ink, anchor }) + (q.sub ? text(q.sub, at, y1 + sub, size * .85, { fill: T.soft, anchor }) : '');
    }
    const t0 = h - 40 - lines.length * 36, big = w > 1000 ? 64 : 46;
    lines.forEach(l => { if (width(l, 28) > w - 80) console.warn(`${file}: line too long: ${l}`); });
    const tw = Math.max(width(title, big, 'display'), ...lines.map(l => width(l, 28)));
    s += `<rect x="0" y="${t0 - big}" width="${n(w > 1000 ? tw + 50 : w)}" height="${h - t0 + big}" fill="${T.bg}"/>` + text(title, 40, t0, big, { font: 'display', fill: T.ink }) + lines.map((l, i) => text(l, 40, t0 + 42 + i * 36, 28, { fill: T.soft })).join('');
    writeFileSync(`assets/${file}-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -5 ${w + 8} ${h + 10}" role="img" aria-label="${title}. ${lines.join(' ')}"><defs><clipPath id="k"><rect width="${w}" height="${h}" rx="6"/></clipPath></defs><style>.f{animation:f 1.6s linear infinite}@keyframes f{to{stroke-dashoffset:-24}}@media(prefers-reduced-motion:reduce){.f{animation:none}}</style><g clip-path="url(#k)"><path fill="${T.bg}" d="M0 0h${w}v${h}H0z"/>${s}</g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="6" fill="none" stroke="${T.rim}" stroke-width="1.5"/></svg>`);
  }
}
const hot = (...f) => Object.assign(f, { hot: true });
mkdirSync('assets', { recursive: true });

draw('leads', {
  title: 'LEADS', w: 1280, h: 840, u: 47, ox: 322, oy: 212, size: 28,
  lines: ['Property lead generation for Pakistan. Crawling runs', 'on its own queue, so a slow site never holds up', 'scoring, matching or messages.'],
  nodes: [
    ...['Zameen', 'OLX', 'Graana', 'Ilaan'].map((p, i) => ({ id: 'p' + i, x: -1.6, y: i * 1.35 - .6, w: 1, d: 1, h: .5, ...(i === 2 && { name: 'Four portals', sub: 'Zameen, OLX, Graana, Ilaan', lift: 96, dx: 34 }) })),
    { id: 'crawl', kind: 'server', x: 2.6, y: .7, w: 1.8, d: 1.8, h: 1.5, name: 'Crawl worker', sub: 'Scrapy, own queue', lift: 60, dx: 34 },
    { id: 'beat', x: 3, y: -3.4, w: 1, d: 1, h: .8, name: 'Scheduler', sub: 'Celery Beat', lift: 34 },
    { id: 'redis', kind: 'queue', x: 6, y: -3.6, w: 2.4, d: 1.4, h: .9, name: 'Redis', sub: 'broker', lift: 44 },
    { id: 'pg', kind: 'store', x: 6.6, y: 1, w: 1.7, d: 1.7, h: 1.5, name: 'PostgreSQL', lift: 24 },
    { id: 'main', kind: 'server', accent: true, x: 10.2, y: -3.6, w: 2, d: 2, h: 2, name: 'Main worker', sub: 'dedup, ML, matching', lift: 50, dx: 34 },
    { id: 'web', kind: 'server', x: 11.4, y: .95, w: 1.8, d: 1.8, h: 1.3, name: 'Next.js', sub: 'marketplace, admin', below: true, lift: 14 },
    { id: 'wa', x: 14.2, y: -3.2, w: 1.3, d: 1.3, h: .7, name: 'WhatsApp', sub: 'Cloud API', below: true, lift: 26 },
  ],
  flows: [hot([-1, 1.6], 'crawl'), hot('crawl', 'pg'), hot('pg', [9.4, 1.85], [9.4, -2.1], [11.2, -2.1]), hot('main', 'wa'), ['beat', 'redis'], ['redis', 'main'], ['redis', [7.2, -1.2], [3.5, -1.2], 'crawl'], [[9.4, 1.85], 'web']],
});

draw('learnova', {
  title: 'Learnova', u: 40, ox: 320, oy: 158, size: 25,
  lines: ['Java 21 and Spring Boot, in clean layers behind a JWT', 'filter. Courses, quizzes, chat and three roles.'],
  nodes: [
    { id: 'ui', kind: 'client', x: -2.2, y: 1.6, w: 1.2, d: 1.8, h: 1.2, name: 'React', lift: 50 },
    { id: 'jwt', kind: 'gate', accent: true, x: 1.2, y: 1.5, w: .4, d: 2, h: 1.3, name: 'JWT filter', lift: 64, dx: -14 },
    { id: 'oauth', x: 1.6, y: 5.3, w: 1.1, d: 1.1, h: .6, name: 'OAuth2', sub: 'Google, GitHub', below: true, lift: 12 },
    { id: 'api', kind: 'layers', layers: ['Repositories', 'Services', 'Controllers'], x: 3.8, y: 1.1, w: 2.9, d: 2.6, h: 2.5, name: 'Spring Boot', lift: 40, dx: 20 },
    { id: 'db', kind: 'store', x: 9, y: 1.5, w: 1.6, d: 1.6, h: 1.4, name: 'PostgreSQL', lift: 44, dx: 12 },
  ],
  flows: [hot('ui', 'jwt', [4, 2.5]), hot([5, 2.4], [9.8, 2.4]), ['oauth', [5.2, 5.85], 'api']],
});

draw('java', {
  title: 'Java, from the ground up', u: 40, ox: 330, oy: 190, size: 25,
  lines: ['My working reference. Each file starts at the basics', 'and ends in edge cases, memory and performance traps.'],
  nodes: [
    { id: 'notes', kind: 'layers', layers: ['Basics', 'OOP', 'DSA'], x: -1.8, y: 1, w: 2.8, d: 2.8, h: 2.4, name: 'The code', lift: 40 },
    { id: 'jvm', kind: 'steps', steps: ['JDK', 'JRE', 'JVM'], x: 4.4, y: -.6, w: 4.4, d: 4.4, h: 2.4, name: 'The theory', lift: 40 },
  ],
  flows: [hot('notes', [5, 2.4])],
});

draw('academic', {
  title: 'Academic projects', w: 1280, h: 910, u: 50, ox: 306, oy: 232, size: 28,
  lines: ['Eight pieces of university work in one repository,', 'from x86 assembly up to a Kubernetes pipeline.'],
  zones: [{ x: -.6, y: -3.7, w: 15.2, d: 3 }, { x: -.6, y: 1.7, w: 15.2, d: 3 }],
  nodes: [
    { id: 'evoting', kind: 'server', accent: true, x: 0, y: -3.1, w: 1.8, d: 1.8, h: 1.5, name: 'E-voting DevOps', sub: 'Kubernetes, Jenkins', lift: 40 },
    { id: 'guardian', kind: 'layers', layers: ['', '', '', ''], x: 4.1, y: -3.1, w: 1.8, d: 1.8, h: 1.5, name: 'Linux Guardian', sub: 'C, C++, shell', lift: 44 },
    { id: 'ctf', kind: 'gate', x: 8.6, y: -3.1, w: .7, d: 1.8, h: 1.2, name: 'Mini CTF', sub: 'Flask, MERN', lift: 44 },
    { id: 'ml', kind: 'bars', x: 12.3, y: -3.1, w: 1.8, d: 1.8, h: 1.7, name: 'House prices', sub: 'machine learning', lift: 40 },
    { id: 'confess', kind: 'client', x: 0, y: 2.3, w: 1.2, d: 1.8, h: 1.4, name: 'Confessions app', sub: 'Flutter, Firebase', below: true, lift: 34 },
    { id: 'amda', kind: 'steps', plain: true, steps: ['', ''], x: 4.1, y: 2.3, w: 1.8, d: 1.8, h: 1.1, name: 'AMDA', sub: 'fuzzy logic', below: true, lift: 34 },
    { id: 'asm', x: 8.2, y: 2.3, w: 1.8, d: 1.8, h: .35, kind: 'chip', name: 'x86 game', sub: 'assembly', below: true, lift: 34 },
    { id: 'labs', kind: 'queue', x: 12.2, y: 2.5, w: 1.9, d: 1.5, h: .9, name: 'Design labs', sub: 'Python', below: true, lift: 34 },
  ],
});

draw('hostelmate', {
  title: 'HostelMate', w: 1280, h: 600, u: 50, ox: 486, oy: 176, size: 28,
  lines: ['A favour is a state machine. Karma is held when', 'you post it, and paid out once you confirm it.'],
  nodes: [
    { id: 'a', x: -3.4, y: 1, w: 1.9, d: 1.9, h: .5, name: 'Pending', sub: 'karma held', lift: 50 },
    { id: 'b', x: .8, y: 1, w: 1.9, d: 1.9, h: 1, name: 'In progress', sub: 'someone accepted', lift: 44 },
    { id: 'c', x: 5, y: 1, w: 1.9, d: 1.9, h: 1.5, name: 'Verifying', sub: 'waiting on you', lift: 44 },
    { id: 'd', accent: true, x: 9.2, y: 1, w: 1.9, d: 1.9, h: 2, name: 'Completed', sub: 'karma paid', lift: 44 },
  ],
  flows: [hot('a', 'b'), hot('b', 'c'), hot('c', 'd')],
});

// ---- the stack, as an exploded drawing -------------------------------------
for (const [name, T] of Object.entries(themes)) {
  const w = 1280, h = 724, g = new Iso(29, 330, 88, { shadow: T.shadow, line: ` stroke="${T.edge}" stroke-width=".9" stroke-linejoin="round"`, right: T.right });
  const floors = [
    ['Delivery', 'Docker, Kubernetes, Jenkins', (x, y) => [0, 1, 2].map(i => g.box(x + .5 + i * 2.1, y + 4.7, F(3) + .22, 1.7, 1.2, .8, T.a)).join('')],
    ['Data', 'PostgreSQL, MySQL, MongoDB, Redis', () => [0, 1, 2].map(i => [0, 1, 2].map(k => g.cyl(1.4 + i * 2.1, 5.3, F(2) + .22 + k * .32, .68, .26, T.a)).join('')).join('')],
    ['Services', 'Java, Spring Boot, Node, Express, Python, FastAPI', () => [0, 1, 2].map(i => g.box(.5 + i * 2.1, 4.6, F(1) + .22, 1.5, 1.5, 1, i === 0 ? T.accent : T.a) + `<path d="${[1, 2].map(k => 'M' + [[.5 + i * 2.1, 6.1], [2 + i * 2.1, 6.1], [2 + i * 2.1, 4.6]].map(q => g.p(...q, F(1) + .22 + k / 3).map(n).join(' ')).join('L')).join('')}" stroke="${T.edge}" stroke-width=".9" fill="none"/>`).join('')],
    ['Interface', 'React, Next.js, TypeScript, Tailwind', () => g.flat(.6, .6, 5.8, .9, mix(T.a, T.shadow, .12), F(0) + .22) + g.flat(.6, 1.9, 1.5, 4.4, mix(T.a, T.shadow, .12), F(0) + .22) + g.flat(2.5, 1.9, 3.9, 2, mix(T.a, T.shadow, .24), F(0) + .22) + [0, 1].map(i => g.flat(2.5 + i * 2.05, 4.3, 1.85, 2, mix(T.a, T.shadow, .12), F(0) + .22)).join('')],
  ];
  function F(i) { return -i * 4.1; }
  let s = '', words = '';
  floors.forEach(([label, list, things], k) => {
    const i = 3 - k, z = F(i), [rx, ry] = g.p(7, 0, z + .11);
    s += g.box(0, 0, z, 7, 7, .22, T.b, T.b) + things(0, 0);
    if (i) for (const c of [[0, 7], [7, 0]]) s += `<path d="M${g.p(...c, z + .22).map(n).join(' ')}L${g.p(...c, z + 4.1).map(n).join(' ')}" stroke="${T.soft}" stroke-width="1.2" stroke-dasharray="4 5"/>`;
    words += `<path d="M${n(rx)} ${n(ry)}H608" stroke="${T.ink}" stroke-width="1.3"/><circle cx="${n(rx)}" cy="${n(ry)}" r="3.6" fill="${T.ink}"/>` + text(label, 626, ry + 2, 38, { font: 'display', fill: T.ink }) + text(list, 627, ry + 41, 27, { fill: T.soft });
    if (627 + width(list, 27) > w - 20) console.warn('stack line too long: ' + list);
  });
  writeFileSync(`assets/stack-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -5 ${w + 8} ${h + 10}" role="img" aria-label="${floors.map(f => f[0] + ': ' + f[1]).reverse().join('. ')}"><rect width="${w}" height="${h}" rx="6" fill="${T.bg}" stroke="${T.rim}" stroke-width="1.5"/>${s}${words}</svg>`);

  // ---- contact, three plates that each open something ----------------------
  [['portfolio', 'Portfolio', 'See the work in full'], ['linkedin', 'LinkedIn', 'in/soban-iftikhar1'], ['email', 'Email', 'sobaniftikhar1098@gmail.com']].forEach(([file, big, small], i) => {
    const on = i === 2, bg = on ? T.accent : T.bg, ink = on ? '#ffffff' : T.ink, W = 420, H = 230;
    const marks = [
      '<path d="M0 0h54v38H0zM0 11h54M7 5.5h.1M13 5.5h.1"/>',
      '<path d="M0 38V21h15v17M39 38V21h15v17M19.500 38V0h15v38M-5 38h64"/>',
      '<path d="M0 0h54v38H0zM0 0l27 22L54 0"/>'][i];
    writeFileSync(`assets/${file}-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -5 ${W + 8} ${H + 10}" role="img" aria-label="${big}: ${small}"><rect width="${W}" height="${H}" rx="6" fill="${bg}" stroke="${on ? T.accent : T.rim}" stroke-width="1.5"/><g transform="translate(34 36)" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round">${marks}</g><path d="M352 74L386 40M360 40h26v26" stroke="${ink}" stroke-width="3" fill="none"/>${text(big, 32, 160, 46, { font: 'display', fill: ink })}${text(small, 33, 196, 25, { fill: on ? '#ffffff' : T.soft })}</svg>`);
  });
}
