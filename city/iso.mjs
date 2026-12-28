// A very small isometric drawing kit. No dependencies.
// World axes: x runs down-right, y runs down-left, z runs up. Light comes from the left.
import { readFileSync } from 'node:fs';

const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url)));
export const n = v => String(Math.round(v * 10) / 10);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

// Text is drawn as outlines, so it looks the same everywhere GitHub shows it.
export const width = (s, size, font = 'text') => [...s].reduce((w, c) => w + (glyphs[font][c] || glyphs[font]['?'])[0], 0) * size / 1000;
export function text(s, x, y, size, { font = 'text', fill = '#000', anchor = 'start' } = {}) {
  const k = size / 1000;
  x -= anchor === 'end' ? width(s, size, font) : anchor === 'middle' ? width(s, size, font) / 2 : 0;
  let at = 0, out = '';
  for (const c of s) {
    const [w, d] = glyphs[font][c] || glyphs[font]['?'];
    if (d) out += `<path transform="translate(${Math.round(at)})" d="${d}"/>`;
    at += w;
  }
  return `<g fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${k})">${out}</g>`;
}

export class Iso {
  constructor(u, ox, oy, { shadow = '#20272b', line = '', left = .1, right = .26 } = {}) { Object.assign(this, { u, ox, oy, shadow, line, l: left, r: right }); }
  p(x, y, z = 0) { return [this.ox + (x - y) * this.u, this.oy + (x + y) * this.u / 2 - z * this.u * 1.13]; }
  d(pts) { return 'M' + pts.map(q => this.p(...q).map(n).join(' ')).join('L') + 'Z'; }
  poly(pts, fill, extra = '') { return `<path fill="${fill}" d="${this.d(pts)}"${extra}/>`; }
  flat(x, y, w, d, fill, z = 0, extra = '') { return this.poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], fill, extra); }
  tone(c, side) { return side === 'top' ? c : mix(c, this.shadow, side === 'left' ? this.l : this.r); }
  box(x, y, z, w, d, h, c, top = c) {
    const X = x + w, Y = y + d, Z = z + h, e = this.line;
    return this.poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], this.tone(c, 'left'), e)
      + this.poly([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], this.tone(c, 'right'), e)
      + this.poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], top, e);
  }
  cyl(x, y, z, r, h, c, top = c) {
    const [cx, b] = this.p(x, y, z), t = this.p(x, y, z + h)[1], R = r * this.u * 1.414, q = R / 2;
    const side = (a, e, f) => `<path fill="${f}" d="M${n(cx + a * R)} ${n(t)}V${n(b)}A${n(R)} ${n(q)} 0 0 0 ${n(cx + e * R)} ${n(b + (e === 0 ? q : 0))}V${n(t)}Z"${this.line}/>`;
    return side(-1, 1, this.tone(c, 'left'))
      + `<path fill="${this.tone(c, 'right')}" d="M${n(cx + R * .25)} ${n(t)}V${n(b + q * .968)}A${n(R)} ${n(q)} 0 0 0 ${n(cx + R)} ${n(b)}V${n(t)}Z"/>`
      + `<ellipse cx="${n(cx)}" cy="${n(t)}" rx="${n(R)}" ry="${n(q)}" fill="${top}"${this.line}/>`;
  }
  // Groups whose own axes lie on a wall or on the ground. One unit inside is one world unit.
  left(x, y, z, inner) { const [a, b] = this.p(x, y, z), u = this.u; return `<g transform="matrix(${u} ${u / 2} 0 ${n(u * 1.13)} ${n(a)} ${n(b)})">${inner}</g>`; }
  right(x, y, z, inner) { const [a, b] = this.p(x, y, z), u = this.u; return `<g transform="matrix(${u} ${-u / 2} 0 ${n(u * 1.13)} ${n(a)} ${n(b)})">${inner}</g>`; }

  // Solids made of profiles pushed sideways, turned to any of four headings (0:+x 1:+y 2:-x 3:-y).
  model(parts, x, y, z, heading, s = 1) {
    const turn = ([a, b, c]) => { for (let i = 0; i < heading; i++) [a, b] = [-b, a]; return [x + a * s, y + b * s, z + c * s]; };
    const out = [];
    for (const { prof, b0, b1, c, face, order = 0 } of parts) {
      const N = prof.length, faces = [];
      for (let i = 0; i < N; i++) {
        const [a, h] = prof[i], [a2, h2] = prof[(i + 1) % N];
        faces.push([[a, b0, h], [a, b1, h], [a2, b1, h2], [a2, b0, h2]]);
      }
      faces.push(prof.map(([a, h]) => [a, b1, h]).reverse(), prof.map(([a, h]) => [a, b0, h]));
      let depth = 0, svg = '';
      const mid = [0, 1, 2].map(k => faces.flat().reduce((t, q) => t + turn(q)[k], 0) / faces.flat().length);
      depth = mid[0] + mid[1] + mid[2] * .9 + order;
      faces.forEach((f, i) => {
        const w = f.map(turn), [p, q, r] = w;
        const e = [0, 1, 2].map(k => q[k] - p[k]), g = [0, 1, 2].map(k => r[k] - q[k]);
        let nn = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
        const l = Math.hypot(...nn) || 1; nn = nn.map(v => v / l);
        const c0 = [0, 1, 2].map(k => w.reduce((t, v) => t + v[k], 0) / w.length);
        if (nn.reduce((t, v, k) => t + v * (c0[k] - mid[k]), 0) < 0) nn = nn.map(v => -v);
        if (nn[0] + nn[1] + nn[2] * .88 <= .01) return;
        const dark = Math.max(0, Math.min(.5, nn[0] * .34 + nn[1] * .12 + (nn[2] < 0 ? .3 : 0)));
        svg += this.poly(w, mix((face && face[i]) || c, this.shadow, dark));
      });
      out.push([depth, svg]);
    }
    return out.sort((a, b) => a[0] - b[0]).map(o => o[1]).join('');
  }
}

const rect = (a, z, a2, z2) => [[a, z], [a2, z], [a2, z2], [a, z2]];
const wheel = (a, r) => Array.from({ length: 10 }, (_, i) => [a + r * Math.cos(i * Math.PI / 5), r + r * Math.sin(i * Math.PI / 5)]);

// The auto-rickshaw. Front is +a. Roughly 2.2 long, 1.2 wide, 1.6 high.
export const rickshaw = ({ body = '#e0452b', roof = '#f3f4f3', trim = '#b8341d', glass = '#c9d0d1' } = {}) => [
  { prof: wheel(-.68, .24), b0: -.6, b1: -.42, c: '#23262e', order: -.6 },
  { prof: wheel(-.68, .24), b0: .42, b1: .6, c: '#23262e', order: .1 },
  { prof: wheel(.82, .22), b0: -.09, b1: .09, c: '#23262e', order: -.2 },
  { prof: [[-1.08, .22], [.55, .22], [.55, .34], [-1.08, .34]], b0: -.56, b1: .56, c: '#39404d', order: -.5 },
  { prof: rect(-1.08, .34, -.3, .84), b0: -.58, b1: .58, c: body, order: -.1 },
  { prof: rect(-1.09, .62, -.29, .7), b0: -.6, b1: .6, c: trim },
  { prof: rect(-.3, .34, .5, .5), b0: -.56, b1: .56, c: body, order: -.1 },
  { prof: [[.5, .3], [1.02, .3], [.98, .58], [.72, .88], [.5, .88]], b0: -.42, b1: .42, c: body },
  { prof: rect(.98, .5, 1.05, .64), b0: -.12, b1: .12, c: '#ffffff', order: .2 },
  { prof: rect(-1.0, .84, -.9, 1.42), b0: -.54, b1: .54, c: roof, order: -.1 },
  { prof: [[.52, .88], [.72, .88], [.52, 1.42], [.46, 1.42]], b0: -.46, b1: .46, c: glass, order: .1 },
  { prof: rect(-.32, .84, -.24, 1.42), b0: .5, b1: .56, c: roof, order: .3 },
  { prof: [[-1.12, 1.4], [.62, 1.4], [.5, 1.56], [-.98, 1.6]], b0: -.6, b1: .6, c: roof, order: .8 },
];

// A lorry with the tall crown over the cab.
export const lorry = (c = '#dfe3e3') => [
  ...[-1.1, -.6, .95].flatMap(a => [{ prof: wheel(a, .24), b0: -.62, b1: -.42, c: '#23262e', order: -.6 }, { prof: wheel(a, .24), b0: .42, b1: .62, c: '#23262e', order: .1 }]),
  { prof: rect(-1.5, .3, 1.3, .44), b0: -.55, b1: .55, c: '#39404d', order: -.5 },
  { prof: rect(-1.5, .44, .42, 1.6), b0: -.62, b1: .62, c },
  { prof: rect(-1.51, .84, .43, .98), b0: -.64, b1: .64, c: mix(c, '#20272b', .08), order: .05 },
  { prof: rect(-1.51, 1.2, .43, 1.34), b0: -.64, b1: .64, c: mix(c, '#20272b', .16), order: .06 },
  { prof: rect(.5, .44, 1.32, 1.1), b0: -.58, b1: .58, c: mix(c, '#20272b', .16) },
  { prof: rect(1.2, .74, 1.34, 1.02), b0: -.48, b1: .48, c: '#9aa4a7', order: .1 },
  { prof: [[.4, 1.1], [1.34, 1.1], [1.56, 1.86], [.4, 1.86]], b0: -.6, b1: .6, c: mix(c, '#20272b', .08), order: .4 },
];

export const car = c => [
  ...[-.55, .55].flatMap(a => [{ prof: wheel(a, .19), b0: -.5, b1: -.36, c: '#23262e', order: -.5 }, { prof: wheel(a, .19), b0: .36, b1: .5, c: '#23262e', order: .1 }]),
  { prof: rect(-.95, .2, .95, .52), b0: -.46, b1: .46, c },
  { prof: [[-.7, .52], [.5, .52], [.25, .84], [-.55, .84]], b0: -.42, b1: .42, c: '#9aa4a7', order: .3 },
  { prof: rect(-.52, .82, .22, .88), b0: -.42, b1: .42, c, order: .5 },
];
