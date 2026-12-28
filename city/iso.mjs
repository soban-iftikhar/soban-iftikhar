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
}
