// La casa en 3D: un cuarto visto de frente, como casa de muñecas, con sus muebles, su mugre y el personaje caminando adentro.
import * as T from '../lib/three.module.min.js';
import { arma, respira, suelta, foto, escenario, quieto, malla, cil, aro, silueta, estrella, corazon, punta } from './figura.js';
import { MUEBLES, PAREDES, PISOS } from './catalogo.js';
import { planoDe } from './casa.js';

const LADO = 3.2, ALTO = 3.3, ESC = .46;
/* ---------- materiales y piezas compartidas (no se borran al cambiar de cuarto) ---------- */
const tintas = {}, formas = {};
// bolas y cápsulas con pocas caras: aquí se ven chiquitas y los celulares lo agradecen
const bola = (m, p, s = 1, r) => malla(formas.bola ??= new T.SphereGeometry(1, 20, 14), m, p, s, r), capsula = (r, l) => formas['c' + r + l] ??= new T.CapsuleGeometry(r, l, 5, 14);
const mate = (c, r = .62, m = 0) => tintas[c + r + m] ??= new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const luz = (c, i = .9) => tintas['l' + c + i] ??= new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5 });
const vidrio = (c = '#cfeeff', o = .45) => tintas['v' + c + o] ??= new T.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .08 });
const ORO = mate('#e8b04a', .28, .65), BLANCO = mate('#fff9f2', .4), NEGRO = mate('#2c2730', .4), METAL = mate('#cfd6dd', .28, .6), HOJA = mate('#4f9d57'), HOJA2 = mate('#7cc06a');
const rect = (w, h, r) => s => { w /= 2; h /= 2; r = Math.min(r, w, h); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
/** Caja de orillas redondas; `y` es donde se apoya. */
const caja = (w, h, d, m, x = 0, y = 0, z = 0, r = .07) => {
  const b = Math.min(.045, w / 5, h / 5, d / 5), k = [w, h, d, r].join(); formas[k] ??= silueta(rect(w - b * 2, h - b * 2, r), d - b * 2, b);
  return malla(formas[k], m, [x, y + h / 2, z]);
};
const tubo = (r, h, m, x = 0, y = 0, z = 0, r2 = r) => { const k = 't' + [r, r2, h].join(); formas[k] ??= cil(r2, r, h, 28); return malla(formas[k], m, [x, y + h / 2, z]); };
const pelota = (m, x, y, z, s) => bola(m, [x, y, z], s);
const patas = (g, w, d, h, m, r = .045) => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(tubo(r, h, m, x * w, 0, z * d)); };
const lienzo = (w, h, pinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
// tono de cada gama: [madera, tela, tela 2, detalle]
const GAMA = [['#c8a47a', '#c9b79a', '#a99a86', '#8b8074'], ['#c08a55', '#c4a05f', '#9aa86c', '#8a6a4a'], ['#fff4ea', '#ff9cc2', '#8fd3c6', '#ffd65a'], ['#5d3427', '#9c2145', '#2f6b5b', '#e8b04a']].map(l => l.map(c => mate(c)));

/* ---------- muebles: miran hacia +z y se apoyan en el piso ---------- */
const HACER = {
  cama(g, n, [ma, a, b]) {
    if (!n) { g.add(caja(1.6, .26, 2.3, mate('#d8d2c4'), 0, 0, 0, .1), caja(.9, .14, .45, mate('#efe9dc'), .1, .26, -.8, .1), caja(1.5, .06, 1.1, mate('#93a0b8'), .05, .25, .5)); return; }
    g.add(caja(1.8, .3, 2.4, ma, 0, .12), caja(1.68, .28, 2.24, BLANCO, 0, .38, .02, .12), caja(1.76, .14, 1.45, n === 3 ? a : n === 2 ? a : mate('#7fa0c9'), 0, .58, .42, .1)); patas(g, .8, 1.1, .16, ma, .06);
    for (const x of n > 1 ? [-.42, .42] : [0]) g.add(caja(n > 1 ? .72 : 1, .18, .42, n === 3 ? b : BLANCO, x, .64, -.82, .16));
    if (n === 1) for (let i = -3; i < 4; i++) g.add(tubo(.03, .8, METAL, i * .27, .3, -1.18)); else g.add(caja(1.84, n === 3 ? 1.5 : 1.1, .14, n === 3 ? a : b, 0, .1, -1.16, .3));
    if (n === 3) { for (const x of [-.86, .86]) for (const z of [-1.12, 1.12]) g.add(tubo(.045, 2.3, ORO, x, 0, z), pelota(ORO, x, 2.34, z, .08)); for (const x of [-.86, .86]) g.add(caja(.05, .07, 2.3, ORO, x, 2.22, 0)); for (const z of [-1.12, 1.12]) g.add(caja(1.8, .07, .05, ORO, 0, 2.22, z)); for (const x of [-.86, .86]) g.add(caja(.1, 1.9, .3, mate('#f8dbe4'), x, .3, -.95)); }
  },
  sofa(g, n, [ma, a, b, o]) {
    const t = n === 1 ? mate('#b98d5a') : a; g.add(caja(2.2, .34, .92, t, 0, .14, 0, .12), caja(2.2, .75, .28, t, 0, .3, -.36, .16)); patas(g, .95, .34, .16, n === 3 ? ORO : ma);
    for (const x of [-1, 1]) g.add(caja(.28, .5, .92, t, x * .98, .22, 0, .14), caja(.8, .2, .66, n === 1 ? mate('#c99e6b') : t, x * .41, .44, .1, .1));
    g.add(malla(silueta(rect(.44, .4, .12), .06, .05), n === 1 ? mate('#7f9a6a') : b, [-.55, .82, -.06], 1, [-.3, .1, .12]), malla(silueta(n === 2 ? corazon(.24) : rect(.4, .4, .12), .06, .05), o, [.55, .84, -.06], 1, [-.3, -.1, -.1]));
    if (n === 1) g.add(caja(.7, .04, .95, mate('#e9dcc0'), .1, .66, .04)); if (n === 3) for (let i = -3; i < 4; i++) g.add(pelota(ORO, i * .3, .78, -.21, .028));
  },
  cocina(g, n, [ma, a, b]) {
    const m = n === 1 ? mate('#d9cfbf') : n === 2 ? b : mate('#33413f'), cub = n === 3 ? mate('#f3ede6', .2) : n === 2 ? BLANCO : mate('#a89b8a');
    g.add(caja(2.34, .82, .8, m, 0, .04), caja(2.42, .09, .88, cub, 0, .86, .01, .03));
    g.add(caja(.62, .5, .05, NEGRO, -.62, .2, .4), caja(.5, .03, .05, n === 3 ? ORO : METAL, -.62, .76, .43)); for (const x of [-.82, -.42]) for (const z of [-.16, .18]) g.add(tubo(.12, .025, NEGRO, x, .95, z)); g.add(tubo(.17, .16, n === 1 ? METAL : a, -.82, .97, .18), tubo(.02, .3, NEGRO, -.82, 1.02, .4));
    g.children.at(-1).rotation.x = Math.PI / 2;
    g.add(caja(.7, .03, .5, METAL, .6, .945, .02, .1), caja(.58, .02, .38, mate('#97a2ac', .3), .6, .97, .02, .1)); const l = malla(aro(.13, .025, Math.PI), n === 3 ? ORO : METAL, [.6, 1.14, -.13], 1, [0, Math.PI / 2, 0]); g.add(l, tubo(.025, .2, n === 3 ? ORO : METAL, .6, .95, -.26));
    for (const x of [.25, .95]) g.add(caja(.6, .62, .04, n === 1 ? mate('#cbbfac') : m, x, .14, .41), pelota(n === 3 ? ORO : METAL, x + .2, .6, .46, .03));
    if (n > 1) g.add(caja(.62, .5, .4, n === 3 ? METAL : BLANCO, -.62, 1.95, -.16, .05), caja(.24, .7, .22, n === 3 ? METAL : BLANCO, -.62, 2.4, -.22));
  },
  refri(g, n, [, a, b]) {
    const m = n === 1 ? mate('#e6e2d3') : n === 2 ? a : METAL, w = n === 3 ? 1.02 : .84, h = n === 1 ? 1.75 : 2; g.add(caja(w, h, .76, m, 0, .05, 0, n === 2 ? .2 : .08));
    if (n === 3) g.add(caja(.02, 1.9, .02, NEGRO, 0, .1, .38), caja(.04, .8, .05, NEGRO, -.09, .9, .41), caja(.04, .8, .05, NEGRO, .09, .9, .41), caja(.24, .3, .03, luz('#9fe3ff', .5), -.27, 1.15, .39)); else g.add(caja(w - .04, .02, .02, NEGRO, 0, h * .66, .385), caja(.05, .34, .06, METAL, -w / 2 + .12, h * .72, .41), caja(.05, .5, .06, METAL, -w / 2 + .12, h * .3, .41));
    if (n === 1) g.add(caja(.14, .1, .02, mate('#ff8f4d'), .1, 1.42, .39), caja(.12, .12, .02, mate('#74bdf2'), .24, .9, .39), caja(.16, .1, .02, mate('#9ccb6b'), -.05, 1.05, .39));
  },
  mesa(g, n, [ma, a, b]) {
    if (!n) { const c = mate('#c99a62'); g.add(caja(1, .62, .9, c, 0, 0, 0, .03), caja(.98, .02, .2, mate('#e8d9b5'), 0, .62), tubo(.12, .18, mate('#e4123f'), .2, .64, .1), caja(.3, .04, .22, BLANCO, -.22, .64, -.1)); return; }
    if (n === 1) { g.add(tubo(.68, .06, mate('#f2f2ee'), 0, .72)); patas(g, .4, .4, .74, mate('#e2e2dc'), .05); } else g.add(tubo(.74, .09, n === 3 ? mate('#f3ede6', .15) : ma, 0, .74), tubo(.12, .7, n === 3 ? ORO : ma, 0, .05), tubo(.42, .07, n === 3 ? ORO : ma, 0, 0, 0, .3));
    g.add(tubo(.17, .1, n === 3 ? ORO : b, 0, n === 1 ? .78 : .83, 0, .24)); [[-.07, 0, '#ff5a4d'], [.08, .03, '#ffb42e'], [0, -.07, '#9ccb6b']].forEach(([x, z, c]) => g.add(pelota(mate(c), x, n === 1 ? .92 : .97, z, .085)));
    for (const l of [-1, 1]) { const s = new T.Group(), c = n === 1 ? mate(l > 0 ? '#ff8f4d' : '#74bdf2') : n === 2 ? a : mate('#2f6b5b'); s.add(caja(.46, .09, .44, c, 0, .4), caja(.46, .56, .08, c, 0, .46, -.19, .18)); patas(s, .17, .16, .42, n === 3 ? ORO : n === 1 ? c : ma, .028); s.position.set(l * .46, 0, l * -.62); s.rotation.y = l > 0 ? -.35 : Math.PI - .35; g.add(s); }
  },
  tapete(g, n) {
    const t = lienzo(256, 176, (x, w, h) => { const c = [['#d9b98a', '#b98a55'], ['#fff4d8', '#ff9cc2'], ['#8f1f3f', '#e8b04a']][n - 1]; x.fillStyle = c[0]; x.fillRect(0, 0, w, h); if (n === 1) { x.strokeStyle = c[1]; x.lineWidth = 7; for (let i = 1; i < 8; i++) { x.beginPath(); x.ellipse(w / 2, h / 2, i * 17, i * 11.6, 0, 0, 7); x.stroke(); } } else if (n === 2) { for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const X = 18 + i * 37, Y = 18 + j * 35; x.fillStyle = c[1]; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(X + Math.cos(k * 1.047) * 8, Y + Math.sin(k * 1.047) * 8, 5.4, 0, 7); x.fill(); } x.fillStyle = '#ffd65a'; x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill(); } } else { x.strokeStyle = c[1]; x.lineWidth = 5; x.strokeRect(12, 12, w - 24, h - 24); x.lineWidth = 2; x.strokeRect(22, 22, w - 44, h - 44); x.fillStyle = '#2f3f6b'; x.beginPath(); x.moveTo(w / 2, 34); x.lineTo(w - 46, h / 2); x.lineTo(w / 2, h - 34); x.lineTo(46, h / 2); x.fill(); x.fillStyle = c[1]; for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(w / 2 + Math.cos(i * .785) * 26, h / 2 + Math.sin(i * .785) * 18, 9, 5, i * .785, 0, 7); x.fill(); } } });
    const m = new T.Mesh(new T.ShapeGeometry(forma(rect(2.5, 1.7, n === 1 ? .85 : .16)), 24), new T.MeshStandardMaterial({ map: t, roughness: .95 })), u = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 2.5 + .5, p.getY(i) / 1.7 + .5);
    m.rotation.x = -Math.PI / 2; m.position.y = .018; m.userData.llano = 1; g.add(m);
  },
  planta(g, n, [, a]) {
    const mac = n === 1 ? mate('#c97a4d') : n === 2 ? BLANCO : ORO; g.add(tubo(n === 1 ? .16 : .22, n === 1 ? .24 : .38, mac, 0, 0, 0, n === 1 ? .21 : .3), tubo(.18, .03, mate('#5b3a28'), 0, n === 1 ? .22 : .36));
    if (n === 1) for (let i = 0; i < 9; i++) { const q = i * 2.4, r = .05 + i * .013; g.add(bola(i % 2 ? HOJA2 : HOJA, [Math.cos(q) * r, .38 - i * .006, Math.sin(q) * r], [.05, .13, .05], [Math.sin(q) * .7, 0, -Math.cos(q) * .7])); }
    else if (n === 2) for (let i = 0; i < 9; i++) { const q = i * 2.4, h = .62 + (i % 4) * .18; g.add(malla(cil(.012, .014, h, 6), HOJA, [Math.cos(q) * .09, .36 + h / 2, Math.sin(q) * .09], 1, [Math.sin(q) * .22, 0, -Math.cos(q) * .22]), bola(i % 3 ? HOJA : HOJA2, [Math.cos(q) * .24, .4 + h, Math.sin(q) * .24], [.19, .035, .15], [Math.sin(q) * .6, 0, -Math.cos(q) * .6])); }
    else { g.add(tubo(.06, 1.25, mate('#8a6238'), 0, .36, 0, .045)); for (let i = 0; i < 9; i++) { const q = i * .698; for (let j = 0; j < 4; j++) g.add(bola(j % 2 ? HOJA2 : HOJA, [Math.cos(q) * (.09 + j * .11), 1.72 - j * j * .035, Math.sin(q) * (.09 + j * .11)], [.09, .03, .045], [0, -q, -.18 - j * .22])); } }
  },
  cuadro(g, n) { // cuelga de la pared: su origen es el centro
    const w = n === 1 ? .7 : 1.05, h = n === 1 ? .95 : n === 2 ? .8 : 1.05, t = lienzo(256, 256, (x, W, H) => { if (n === 1) { x.fillStyle = '#2d2a5e'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff4f9a'; x.beginPath(); x.arc(128, 116, 66, 0, 7); x.fill(); x.fillStyle = '#ffd65a'; x.font = '64px Bagel, sans-serif'; x.textAlign = 'center'; x.fillText('POP', 128, 226); } else if (n === 2) { x.fillStyle = '#fff3dc'; x.fillRect(0, 0, W, H); [['#ff7fb0', 70, 96], ['#ffb42e', 150, 74], ['#b99bf0', 190, 134], ['#ff5a4d', 112, 146]].forEach(([c, X, Y]) => { x.strokeStyle = '#5fa844'; x.lineWidth = 6; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X, 200, 128, 250); x.stroke(); x.fillStyle = c; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(X + Math.cos(i) * 20, Y + Math.sin(i) * 20, 16, 0, 7); x.fill(); } x.fillStyle = '#fff3dc'; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); }); } else { const d = x.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#1f3b73'); d.addColorStop(1, '#e8b04a'); x.fillStyle = d; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff2b8'; for (let i = 0; i < 6; i++) { x.lineWidth = 5; const X = 40 + i * 36, Y = 50 + (i * 53) % 90; for (let q = 5; q < 24; q += 8) { x.beginPath(); x.arc(X, Y, q, i, i + 5); x.stroke(); } } x.fillStyle = '#14233f'; x.beginPath(); x.moveTo(0, 256); x.lineTo(40, 170); x.lineTo(90, 210); x.lineTo(150, 150); x.lineTo(210, 214); x.lineTo(256, 180); x.lineTo(256, 256); x.fill(); } });
    g.add(caja(w + .14, h + .14, .07, n === 3 ? ORO : n === 2 ? BLANCO : NEGRO, 0, -(h + .14) / 2, 0, .04), malla(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .7 }), [0, 0, .045]));
  },
  lampara(g, n, [, a]) {
    if (n === 1) g.add(tubo(.2, .05, NEGRO), tubo(.022, 1.5, NEGRO, 0, .04), tubo(.27, .34, luz('#ffe3a1', .75), 0, 1.45, 0, .16));
    if (n === 2) g.add(tubo(.17, .95, BLANCO, 0, 0, 0, .09), bola(luz('#ff9cc2', .55), [0, 1.02, 0], [.36, .28, .36]), bola(luz('#ffd9e6', .7), [0, .93, 0], [.31, .06, .31]));
    if (n === 3) { g.add(tubo(.2, .06, ORO), tubo(.026, 1.6, ORO, 0, .05)); for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j * 2; i++) { const q = i / (9 - j * 2) * 6.283, r = .27 - j * .08; g.add(bola(luz('#fff1c9', .8), [Math.cos(q) * r, 1.62 - j * .13, Math.sin(q) * r], [.05, .09, .05])); } g.add(malla(aro(.27, .02), ORO, [0, 1.71, 0], 1, [Math.PI / 2, 0, 0])); }
  },
  tele(g, n, [ma, a]) {
    g.add(caja(1.6, .4, .46, n === 1 ? mate('#8a6a4a') : ma, 0, .08)); patas(g, .66, .16, .1, n === 3 ? ORO : NEGRO);
    const p = lienzo(128, 80, (x, w, h) => { x.fillStyle = '#74bdf2'; x.fillRect(0, 0, w, h); x.fillStyle = '#9ccb6b'; x.fillRect(0, 54, w, 30); x.fillStyle = '#ff9cc2'; x.beginPath(); x.arc(44, 44, 15, 0, 7); x.fill(); x.fillStyle = '#ffd65a'; x.beginPath(); x.arc(88, 48, 12, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(98, 18, 8, 0, 7); x.arc(108, 20, 6, 0, 7); x.fill(); }), m = new T.MeshStandardMaterial({ map: p, emissive: '#fff', emissiveMap: p, emissiveIntensity: .6, roughness: .3 });
    if (n === 1) g.add(caja(.92, .74, .5, mate('#5b4a41'), 0, .5, -.02, .08), malla(new T.PlaneGeometry(.6, .5), m, [-.1, .88, .24]), pelota(METAL, .33, 1, .24, .045), pelota(METAL, .33, .82, .24, .045), malla(cil(.01, .01, .5, 6), METAL, [-.15, 1.45, 0], 1, [0, 0, .5]), malla(cil(.01, .01, .5, 6), METAL, [.15, 1.45, 0], 1, [0, 0, -.5]));
    else { const w = n === 3 ? 1.62 : 1.3, h = w * .58; g.add(caja(w, h, .07, NEGRO, 0, n === 3 ? .62 : .58, -.06, .03), caja(.4, .14, .1, NEGRO, 0, .47, -.06), malla(new T.PlaneGeometry(w - .08, h - .08), m, [0, (n === 3 ? .62 : .58) + h / 2, -.02])); if (n === 3) for (const x of [-1, 1]) g.add(caja(.16, .9, .3, NEGRO, x * .72, .08, .16)); }
  },
  ropero(g, n, [ma, a]) {
    const m = n === 1 ? mate('#8a5a3a') : ma; g.add(caja(1.62, 2.15, .58, m, 0, .08, 0, .06)); patas(g, .7, .2, .12, n === 3 ? ORO : m);
    for (const l of [-1, 1]) g.add(n === 3 ? caja(.7, 1.9, .03, mate('#dfeaf0', .05, .75), l * .38, .2, .3) : caja(.7, 1.9, .03, n === 2 ? a : mate('#9c6a47'), l * .38, .2, .29), caja(.03, .3, .05, n > 1 ? ORO : METAL, l * .08, 1.05, .32)); if (n === 1) g.add(caja(1.72, .14, .64, m, 0, 2.18), caja(.5, .3, .4, mate('#c99a62'), .3, 2.32)); if (n === 3) g.add(caja(1.7, .08, .62, ORO, 0, 2.2));
  },
  librero(g, n, [ma]) {
    const m = n === 1 ? mate('#c99a62') : ma, h = n === 3 ? 2.3 : 1.9, c = ['#ff5a4d', '#ffd65a', '#74bdf2', '#9ccb6b', '#b99bf0', '#ff9cc2', '#fff4ea'].map(x => mate(n === 3 ? { '#ff5a4d': '#8f1f3f', '#ffd65a': '#c9963a', '#74bdf2': '#2f4f7b' }[x] || '#4a5a45' : x));
    g.add(caja(1.8, h, .05, m, 0, 0, -.2)); for (const x of [-.87, 0, .87]) if (x || n > 1) g.add(caja(.07, h, .46, m, x, 0, 0, .02)); const e = 4; for (let j = 0; j <= e; j++) g.add(caja(1.8, .06, .46, m, 0, j * (h - .06) / e, 0, .02));
    for (let j = 0; j < e; j++) for (let i = 0; i < 9; i++) { if ((i * 7 + j * 5) % 11 < 2 || (n > 1 && i === 4)) continue; const a = (h / e) * (.5 + ((i * 3 + j) % 4) * .08); g.add(caja(.11, a, .28, c[(i + j * 3) % 7], -.7 + i * .175, j * (h - .06) / e + .06, 0, .01)); } if (n === 3) g.add(caja(1.92, .1, .52, ORO, 0, h));
  },
  escritorio(g, n, [ma, a, b]) {
    const m = n === 1 ? mate('#b9865a') : ma; g.add(caja(1.5, .08, .74, m, 0, .72)); if (n === 3) for (const x of [-.55, .55]) g.add(caja(.36, .72, .66, m, x, 0), pelota(ORO, x, .5, .35, .035)); else patas(g, .66, .28, .74, n === 1 ? METAL : m, .035);
    g.add(caja(.62, .4, .04, NEGRO, 0, .92, -.2), caja(.56, .33, .02, luz(n === 1 ? '#bfe0fb' : n === 2 ? '#ff9cc2' : '#8fd3c6', .5), 0, .955, -.175), caja(.12, .14, .08, NEGRO, 0, .79, -.2), caja(.5, .03, .16, BLANCO, 0, .8, .1)); if (n > 1) g.add(tubo(.07, .13, b, .52, .8, .05)); if (n === 1) g.add(caja(.2, .14, .28, mate('#ff5a4d'), -.5, .8, 0));
    const s = new T.Group(), c = n === 1 ? mate('#74bdf2') : n === 2 ? a : mate('#9c2145'); s.add(caja(.5, .1, .46, c, 0, .4), caja(.48, .6, .09, c, 0, .5, .2, .18), tubo(.035, .38, n === 3 ? ORO : METAL, 0, .04), tubo(.24, .05, n === 3 ? ORO : NEGRO)); s.position.set(0, 0, .62); g.add(s);
  },
  chimenea(g, n, [ma]) {
    const m = n === 1 ? mate('#b5563c') : n === 2 ? BLANCO : mate('#f1e9e4', .2); for (const x of [-.72, .72]) g.add(caja(.42, 1.1, .56, m, x, 0)); g.add(caja(1.86, .4, .56, m, 0, .98), caja(2, .12, .68, n === 3 ? ORO : ma, 0, 1.36), caja(1.04, 1, .1, NEGRO, 0, 0, -.18), caja(1, 1.75, .4, m, 0, 1.46, -.06));
    g.add(malla(capsula(.07, .5), mate('#6b4226'), [0, .1, .05], 1, [0, 0, 1.5]), malla(capsula(.07, .5), mate('#8a5a3a'), [0, .2, .02], 1, [0, .4, 1.6])); const f = new T.Group(); [['#ff7a2e', .24, .56], ['#ffc53d', .15, .38], ['#fff2b8', .07, .2]].forEach(([c, r, h], i) => f.add(malla(punta(r, h), luz(c, 1), [0, .24, .06 + i * .05], [1, 1, .6]))); f.name = 'fuego'; g.add(f);
    if (n === 1) for (let i = 0; i < 6; i++) g.add(caja(.3, .1, .02, mate('#d07355'), (i % 2 ? .72 : -.72), .15 + (i >> 1) * .32, .285)); if (n === 3) g.add(tubo(.06, .3, ORO, -.7, 1.48), tubo(.06, .3, ORO, .7, 1.48));
  },
  piano(g, n, [ma, a]) {
    const m = n === 1 ? mate('#7a5236') : n === 2 ? a : mate('#1d1a22', .12); if (n === 3) { const t = silueta(s => { s.moveTo(-.85, -.6); s.lineTo(.85, -.6); s.lineTo(.85, .1); s.bezierCurveTo(.85, .7, .2, .4, .1, .75); s.bezierCurveTo(0, 1.05, -.85, 1.05, -.85, .5); s.closePath(); }, .22, .03); g.add(malla(t, m, [0, .82, -.12], [1, .8, 1], [-Math.PI / 2, 0, 0]), malla(t, m, [-.16, 1.4, -.2], [1, .8, .2], [-Math.PI / 2, -.62, 0])); g.add(tubo(.05, .72, ORO, -.65, 0, .3), tubo(.05, .72, ORO, .65, 0, .3), tubo(.05, .72, ORO, -.4, 0, -.6)); }
    else g.add(caja(1.8, 1.35, .5, m, 0, 0, -.3), caja(1.8, .1, .4, m, 0, .66, .08), caja(.1, .66, .3, m, -.82, 0, .1), caja(.1, .66, .3, m, .82, 0, .1));
    const z = n === 3 ? .5 : .12, y = n === 3 ? .92 : .76; g.add(caja(1.5, .05, .24, BLANCO, 0, y, z, .01)); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) g.add(caja(.05, .05, .14, NEGRO, -.68 + i * .105, y + .04, z - .04, .01)); g.add(caja(.8, .1, .32, n === 3 ? ORO : m, 0, .4, .86), caja(.7, .4, .2, m, 0, 0, .86));
  },
  tina(g, n) {
    if (n === 3) { g.add(tubo(1.02, .62, mate('#4b7aa0'), 0, 0), tubo(.92, .03, luz('#8fe0f0', .25), 0, .6), malla(aro(.98, .07), BLANCO, [0, .62, 0], 1, [Math.PI / 2, 0, 0])); for (let i = 0; i < 12; i++) g.add(pelota(BLANCO, Math.cos(i * 2.4) * .06 * i, .66, Math.sin(i * 2.4) * .06 * i, .05 + (i % 3) * .03)); g.scale.z = .92; return; }
    g.add(malla(capsula(.48, 1), n === 1 ? mate('#e3ddd0') : BLANCO, [0, .42, 0], [.8, 1, 1], [0, 0, Math.PI / 2]), malla(capsula(.4, .95), mate('#9fdcea', .15), [0, .6, 0], [.55, 1, 1], [0, 0, Math.PI / 2])); for (let i = 0; i < 9; i++) g.add(pelota(BLANCO, -.6 + i * .15, .84, Math.sin(i * 2) * .22, .08 + (i % 3) * .025)); if (n === 2) for (const x of [-.6, .6]) for (const z of [-.3, .3]) g.add(pelota(ORO, x, .07, z, .08)); else g.add(caja(1.2, .16, .6, mate('#c9c1b2'))); g.add(tubo(.03, .5, n === 2 ? ORO : METAL, .92, .5, 0), malla(aro(.1, .03, Math.PI), n === 2 ? ORO : METAL, [.83, 1, 0])); if (n === 2) g.add(pelota(mate('#ffd65a'), -.35, .93, .05, .1), pelota(mate('#ffd65a'), -.29, 1.04, .06, .07));
  },
  lavabo(g, n, [ma, a]) {
    if (n === 1) g.add(tubo(.13, .74, BLANCO, 0, 0, 0, .1)); else g.add(caja(n === 3 ? 1.24 : 1.04, .72, .56, n === 3 ? ma : a, 0, .06), caja(.03, .5, .02, ORO, 0, .16, .29)); g.add(caja(n === 3 ? 1.3 : n === 2 ? 1.1 : .8, .14, .6, BLANCO, 0, .76, 0, .1)); for (const x of n === 3 ? [-.32, .32] : [0]) g.add(bola(mate('#cfe6ec', .15), [x, .9, .04], [.22, .02, .16]), tubo(.025, .2, n > 1 ? ORO : METAL, x, .88, -.2), caja(.04, .03, .16, n > 1 ? ORO : METAL, x, 1.06, -.13));
    g.add(malla(new T.CircleGeometry(.36, 40), mate('#dceaf0', .05, .8), [0, 1.75, -.2], [n === 3 ? 1.3 : 1, 1, 1]), malla(aro(.37, .035), n > 1 ? ORO : METAL, [0, 1.75, -.2], [n === 3 ? 1.3 : 1, 1, 1]));
  },
  alberca(g, n) {
    const agua = luz('#5cc8ee', .18), b = n === 1 ? mate('#ff7fb0') : n === 2 ? mate('#e9f3f5') : mate('#f1e9e4', .3); if (n === 1) { for (let i = 0; i < 3; i++) g.add(malla(aro(1.02, .13), i === 1 ? mate('#ffd65a') : b, [0, .13 + i * .2, 0], [1.3, 1, 1], [Math.PI / 2, 0, 0])); g.add(malla(cil(1, 1, .04), agua, [0, .46, 0], [1.3, 1, 1])); } else { g.add(caja(3.1, .22, 2.3, b, 0, 0, 0, .3), caja(2.7, .06, 1.9, agua, 0, .19, 0, .25)); if (n === 3) g.add(caja(3.2, .05, .12, ORO, 0, .2, 1.16), tubo(.5, .24, b, -1.1, .02, -.6), tubo(.4, .03, agua, -1.1, .25, -.6)); g.add(malla(aro(.2, .025, Math.PI), METAL, [1.25, .24, .35], 1, [0, Math.PI / 2, 0]), malla(aro(.2, .025, Math.PI), METAL, [1.25, .24, .05], 1, [0, Math.PI / 2, 0])); }
    const f = new T.Group(); f.add(malla(aro(.22, .08), mate('#ff8f4d'), [0, 0, 0], 1, [Math.PI / 2, 0, 0]), pelota(mate('#ffd65a'), .2, .2, 0, .1)); f.position.set(.4, n === 1 ? .52 : .3, .2); f.name = 'flota'; g.add(f);
  },
  arbol(g, n) { const c = [['#4f9d57', '#7cc06a', '#ffd65a'], ['#a184d8', '#b99bf0', '#d5c2ff'], ['#ff9cc2', '#ffc2d8', '#fff0f6']][n - 1].map(x => mate(x)); g.add(tubo(.13, 1.25, mate('#7a5236'), 0, 0, 0, .08)); [[0, 1.75, 0, .58], [-.38, 1.5, .1, .42], [.4, 1.55, .05, .44], [.05, 1.5, .34, .42], [0, 2.1, -.05, .4]].forEach(([x, y, z, r], i) => g.add(pelota(c[i % 2], x, y, z, r))); for (let i = 0; i < 9; i++) { const q = i * 2.4; g.add(pelota(c[2], Math.cos(q) * .5, 1.45 + (i % 4) * .2, Math.abs(Math.sin(q)) * .42 + .16, .08)); } },
  asador(g, n) { if (n === 1) g.add(tubo(.2, .3, mate('#b5563c'), 0, .05, 0, .3), tubo(.27, .03, luz('#ff7a2e', .7), 0, .34)); else { const m = n === 2 ? mate('#d9133f') : METAL; g.add(caja(n === 3 ? 1.3 : .8, .72, .56, n === 3 ? mate('#5d3427') : NEGRO, 0, .06), malla(cil(.29, .29, n === 3 ? .8 : .78, 28), m, [n === 3 ? -.2 : 0, .84, 0], [.8, 1, 1], [0, 0, Math.PI / 2]), caja(.4, .04, .05, n === 3 ? ORO : METAL, n === 3 ? -.2 : 0, .95, .3)); if (n === 3) g.add(caja(.4, .06, .56, mate('#f3ede6', .2), .45, .78)); } if (n === 1) [-.1, .08].forEach(x => g.add(malla(capsula(.045, .16), mate('#a04a2e'), [x, .42, 0], 1, [Math.PI / 2, 0, .3]))); },
  camastro(g, n) { const t = n === 1 ? mate('#74bdf2') : n === 2 ? BLANCO : mate('#fff4ea'), m = n === 1 ? METAL : mate('#c08a55'); g.add(caja(.8, .1, 1.3, t, 0, .32, .25), malla(silueta(rect(.8, .8, .1), .06, .03), t, [0, .6, -.6], 1, [-.75, 0, 0]), caja(.86, .06, 1.7, m, 0, .24, .05)); patas(g, .36, .7, .26, m, .035); g.add(caja(.5, .1, .2, mate('#ff9cc2'), 0, .72, -.52)); if (n === 3) { g.add(tubo(.03, 2, BLANCO, .55, 0, -.6)); for (let i = 0; i < 8; i++) g.add(malla(new T.ConeGeometry(.95, .4, 4, 1, true, i * .785, .785), Object.assign(new T.MeshStandardMaterial({ color: i % 2 ? '#d9133f' : '#fff', side: T.DoubleSide, roughness: .7 })), [.55, 2, -.6])); } },
  fuente(g, n) { const m = n === 1 ? mate('#b9b1a8') : n === 2 ? mate('#d8d0c5') : mate('#f3ede6', .25), a = luz('#7fd6f0', .25); if (n === 1) { g.add(tubo(.16, .7, m, 0, 0, 0, .1), tubo(.2, .12, m, 0, .68, 0, .42), tubo(.36, .02, a, 0, .79), pelota(mate('#ffb42e'), .22, .88, 0, .07)); return; } g.add(tubo(.74, .3, m, 0, 0, 0, .78), tubo(.66, .03, a, 0, .28), tubo(.12, .7, m, 0, .3), tubo(.16, .12, m, 0, .92, 0, .42), tubo(.36, .02, a, 0, 1.03)); if (n === 3) g.add(tubo(.07, .5, m, 0, 1.04), tubo(.1, .1, m, 0, 1.46, 0, .26), tubo(.22, .02, a, 0, 1.55), pelota(ORO, 0, 1.68, 0, .1)); for (let i = 0; i < 6; i++) g.add(malla(aro(.24, .018, Math.PI * .6), a, [Math.cos(i * 1.047) * .4, .78, Math.sin(i * 1.047) * .4], 1, [0, -i * 1.047, 0])); },
};
const forma = d => { const s = new T.Shape(); d(s); return s; };
export function mueble(id) { const { tipo, n } = MUEBLES[id], g = new T.Group(); HACER[tipo](g, n, GAMA[n]); return g; }
export const retratoMueble = id => foto('mueble:' + id, () => mueble(id), MUEBLES[id].tipo === 'tapete' ? .9 : .32, MUEBLES[id].tipo === 'cuadro' ? -.25 : -.55);

// lo que ocupa cada tipo en el piso (ancho, fondo): por ahí no se camina
const OCUPA = { cama: [1.9, 2.5], cocina: [2.44, .9], sofa: [2.3, 1], mesa: [1.6, 1.9], lampara: [.5, .5], planta: [.6, .6], tele: [1.7, .6], refri: [1.05, .85], ropero: [1.75, .7], librero: [1.9, .55], escritorio: [1.55, 1.6], chimenea: [2, .7], piano: [1.9, 1.9], tina: [2.1, 1.1], lavabo: [1.3, .65], alberca: [3.2, 2.4], arbol: [.7, .7], asador: [1.3, .7], camastro: [1, 2], fuente: [1.6, 1.6] };

/* ---------- mugre ---------- */
const MANCHA = {
  polvo(g) { const m = mate('#a39a90', 1), n = mate('#bdb4a9', 1); [[0, 0, .2], [.18, .1, .14], [-.19, .06, .15], [.05, -.17, .13], [-.08, .18, .1]].forEach(([x, z, r], i) => g.add(bola(i % 2 ? n : m, [x, r * .45, z], [r, r * .62, r]))); },
  charco(g) { const m = vidrio('#58b8ea', .72); [[0, 0, .34], [.24, .12, .18], [-.22, .16, .16], [.1, -.22, .14]].forEach(([x, z, r]) => g.add(bola(m, [x, .012, z], [r, .03, r * .85]))); },
  basura(g) { g.add(pelota(mate('#f3efe6', .95), -.14, .12, .08, .13), pelota(mate('#e6dfd0', .95), .17, .09, .14, .1), malla(cil(.075, .075, .22), mate('#e4123f', .35), [.08, .08, -.12], 1, [Math.PI / 2, 0, .8]), malla(aro(.14, .035, 2.4), mate('#ffd65a'), [-.12, .05, -.16], 1, [1.4, 0, .5]), caja(.2, .16, .16, mate('#74bdf2'), .25, 0, -.08)); },
  ropa(g) { g.add(bola(mate('#ff7fb0', .95), [-.1, .09, 0], [.25, .11, .19]), bola(mate('#74bdf2', .95), [.16, .11, .07], [.2, .13, .16]), bola(mate('#ffd65a', .95), [.02, .2, -.04], [.17, .08, .15]), malla(capsula(.05, .14), mate('#fff', .95), [.27, .05, -.16], 1, [Math.PI / 2, 0, .7])); },
  platos(g) { for (let i = 0; i < 4; i++) g.add(malla(cil(.2, .11, .04), i % 2 ? mate('#8fd3c6', .3) : BLANCO, [(i % 2) * .03 - .06, .03 + i * .05, 0], 1, [0, 0, (i % 2 ? 1 : -1) * .05])); g.add(tubo(.08, .15, mate('#ff9cc2', .3), .24, 0, .1), malla(cil(.012, .012, .3, 6), METAL, [.08, .25, .06], 1, [0, 0, 1.1]), bola(mate('#8a5a3a', .9), [-.05, .23, 0], [.09, .02, .07])); },
  hojas(g) { for (let i = 0; i < 9; i++) g.add(bola(mate(['#d98a2e', '#b5563c', '#e8b04a'][i % 3], .9), [Math.cos(i * 2.4) * .045 * i, .03 + (i % 3) * .02, Math.sin(i * 2.4) * .045 * i], [.11, .015, .06], [0, i, .2])); },
  lodo(g) { const m = mate('#6b4526', .35); [[0, 0, .3], [.24, .1, .16], [-.2, .14, .17]].forEach(([x, z, r]) => g.add(bola(m, [x, .02, z], [r, .07, r]))); },
  costra(g) { // la mugre pegada tiene ojos y se quita ganando un nivel de combinar
    const m = new T.MeshStandardMaterial({ color: '#7b9a3a', roughness: .25 }); g.add(bola(m, [0, .2, 0], [.36, .32, .33]), bola(m, [.27, .1, .1], [.17, .14, .16]), bola(m, [-.28, .09, .08], [.17, .12, .16]), bola(m, [.03, .47, -.02], [.17, .14, .16]), bola(m, [0, .02, .06], [.52, .05, .42]));
    for (const l of [-1, 1]) g.add(pelota(BLANCO, l * .12, .3, .27, .1), pelota(NEGRO, l * .11, .29, .355, .048), malla(capsula(.02, .1), NEGRO, [l * .13, .43, .28], 1, [0, 0, Math.PI / 2 - l * .45])); g.add(malla(aro(.07, .018, Math.PI), NEGRO, [0, .11, .325], 1, [0, 0, 0])); g.userData.vivo = 1;
  },
};

/* ---------- letreros que siempre miran a la cámara ---------- */
const ICONO = {}, letrero = (k, fondo, dibuja) => ICONO[k] ??= new T.SpriteMaterial({ map: lienzo(128, 128, g => { g.fillStyle = 'rgba(61,10,30,.25)'; g.beginPath(); g.arc(64, 69, 52, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 62, 54, 0, 7); g.fill(); g.fillStyle = fondo; g.beginPath(); g.arc(64, 62, 45, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; dibuja(g); }), depthTest: false, transparent: true });
const LETRERO = {
  mas: () => letrero('mas', '#d9133f', g => { g.beginPath(); g.moveTo(64, 40); g.lineTo(64, 84); g.moveTo(42, 62); g.lineTo(86, 62); g.stroke(); }),
  roto: () => letrero('roto', '#ff8f1f', g => { g.beginPath(); g.moveTo(64, 36); g.lineTo(64, 66); g.moveTo(64, 86); g.lineTo(64, 87); g.stroke(); }),
  fuga: () => letrero('fuga', '#2f8fd6', g => { g.beginPath(); g.moveTo(64, 30); g.bezierCurveTo(90, 62, 88, 90, 64, 90); g.bezierCurveTo(40, 90, 38, 62, 64, 30); g.fill(); }),
  reto: () => letrero('reto', '#7a4fc0', g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 29; g.lineTo(64 + Math.cos(a) * r, 63 + Math.sin(a) * r); } g.closePath(); g.fill(); }),
};
const cartel = (k, x, y, z, s = .62) => { const o = new T.Sprite(LETRERO[k]()); o.position.set(x, y, z); o.scale.setScalar(s); o.renderOrder = 9; o.userData.cartel = y; return o; };
const zona = (x, y, z, r, dato) => { formas.zona ??= new T.SphereGeometry(1, 8, 6); tintas.zona ??= new T.MeshBasicMaterial({ visible: false }); const o = new T.Mesh(formas.zona, tintas.zona); o.position.set(x, y, z); o.scale.setScalar(r); o.userData.toca = dato; return o; };

/* ---------- el cuarto ---------- */
const TEX_PISO = {
  cemento: (g, w) => { g.fillStyle = '#b9b1a8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#a89f9540' : '#cfc8bf55'; g.beginPath(); g.arc(Math.random() * w, Math.random() * w, Math.random() * 13, 0, 7); g.fill(); } g.strokeStyle = '#857c7280'; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 0); g.lineTo(100, 90); g.lineTo(80, 170); g.lineTo(150, 260); g.moveTo(420, 512); g.lineTo(380, 420); g.lineTo(440, 330); g.stroke(); },
  madera: (g, w) => tablas(g, w, ['#d8a46d', '#cf9860', '#dcab78', '#c98f56']), nogal: (g, w) => tablas(g, w, ['#87563b', '#7a4b32', '#906045', '#70442d']),
  ajedrez: (g, w) => cuadros(g, w, ['#fff6f9', '#ff9cc2']), mosaico: (g, w) => { cuadros(g, w, ['#8fcfd0', '#e9f7f5']); g.fillStyle = '#ffd65a'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(i * 64 + 32, j * 64 + 32, 9, 0, 7); g.fill(); } },
  marmol: (g, w) => { g.fillStyle = '#f4efeb'; g.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) { g.strokeStyle = i % 3 ? '#c9bfb855' : '#d9b36a66'; g.lineWidth = 1 + i % 4; let x = Math.random() * w, y = 0; g.beginPath(); g.moveTo(x, y); while (y < w) { x += (Math.random() - .45) * 70; y += 45; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = '#d8cfc8'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 128, 0, 128, w); g.strokeRect(0, i * 128, w, 128); } },
  pasto: (g, w) => { g.fillStyle = '#8fce72'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.strokeStyle = i % 2 ? '#7dbf61' : '#a4dc88'; g.lineWidth = 2; const x = Math.random() * w, y = Math.random() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 8); g.stroke(); } for (let i = 0; i < 30; i++) { g.fillStyle = ['#fff', '#ffd65a', '#ff9cc2'][i % 3]; g.beginPath(); g.arc(Math.random() * w, Math.random() * w, 4, 0, 7); g.fill(); } },
};
function tablas(g, w, c) { for (let i = 0; i < 8; i++) { const y = i * 64; let x = -((i * 97) % 200), k = i; while (x < w) { g.fillStyle = c[k++ % 4]; g.fillRect(x, y, 200, 64); g.strokeStyle = '#00000018'; g.lineWidth = 2; g.strokeRect(x, y, 200, 64); g.beginPath(); g.moveTo(x + 12, y + 22); g.bezierCurveTo(x + 70, y + 12, x + 120, y + 36, x + 188, y + 24); g.stroke(); x += 200; } } }
function cuadros(g, w, c) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = c[(i + j) % 2]; g.fillRect(i * 64, j * 64, 64, 64); } }
const texPiso = {}, telaPiso = k => texPiso[k] ??= new T.MeshStandardMaterial({ map: lienzo(512, 512, TEX_PISO[k]), roughness: k === 'marmol' ? .25 : .75 });

export class Hogar {
  constructor() {
    this.lienzo = document.createElement('canvas'); this.lienzo.className = 'hogar'; this.lienzo.setAttribute('role', 'img'); this.lienzo.setAttribute('aria-label', 'Tu casa. Toca la mugre para limpiarla y los lugares con un más para poner muebles.');
    try { Object.assign(this, escenario(300, 300, this.lienzo)); } catch { this.muerta = true; return; }
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.s.environmentIntensity = .75;
    const [sol, rim] = this.s.children.filter(x => x.isDirectionalLight); sol.position.set(-3.4, 8, 6.5); sol.intensity = 2; sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .02; rim.intensity = .35;
    this.c.fov = 22; this.fijo = new T.Group(); this.suelto = new T.Group(); this.motas = new T.Group(); this.s.add(this.fijo, this.suelto, this.motas);
    this.yaw = 0; this.pos = new T.Vector2(.2, .5); this.mira = 0; this.ruta = []; this.cola = []; this.t0 = performance.now(); this.antes = this.t0; this.feliz = 0; this.manchas = new Map();
    let a = null, movio = 0; const L = this.lienzo;
    L.addEventListener('pointerdown', e => { a = [e.clientX, e.clientY]; movio = 0; L.setPointerCapture(e.pointerId); });
    L.addEventListener('pointermove', e => { if (!a) return; const d = e.clientX - a[0]; movio += Math.hypot(d, e.clientY - a[1]); a = [e.clientX, e.clientY]; if (movio > 8) this.yaw = Math.max(-.5, Math.min(.5, this.yaw - d * .004)); });
    L.addEventListener('pointerup', e => { if (a && movio < 10) this.toque(e); a = null; }); L.addEventListener('pointercancel', () => a = null); this.agarrada = () => !!a;
    new ResizeObserver(() => this.mide()).observe(L);
    const cuadro = t => { requestAnimationFrame(cuadro); if (L.isConnected && !document.hidden && this.casa && t - this.antes > (this.ruta.length || this.cola.length || this.motas.children.length || this.agarrada() ? 14 : 30)) this.pinta(t); }; requestAnimationFrame(cuadro);
  }
  mide() { const { clientWidth: w, clientHeight: h } = this.lienzo; if (w && h && !this.muerta) { this.r.setSize(w, h, false); this.w = w; this.h = h; this.camara(); this.sucia = true; if (this.m) this.r.render(this.s, this.c); } }
  camara() {
    const c = this.c, tan = Math.tan(c.fov * Math.PI / 360), as = this.w / this.h, d = Math.max(3.78 / (tan * as), 3.7 / tan * .97) + 2.4, pit = as < .8 ? .62 : .5;
    c.aspect = as; const x = Math.sin(this.yaw) * d * Math.cos(pit), z = Math.cos(this.yaw) * d * Math.cos(pit), y0 = as < .8 ? .55 : .95; c.position.set(x, d * Math.sin(pit) + y0, z); c.lookAt(0, y0, 0); c.updateProjectionMatrix();
  }
  /** Punto de la casa → pixel dentro del lienzo. */
  pixel(x, y, z) { const v = new T.Vector3(x, y, z).project(this.c); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }

  /** D: { casa, cuarto, figura, etapa, usa, mal, visita }. Solo rehace lo que cambió. */
  pon(D) {
    if (this.muerta) return; const c = D.casa, p = planoDe(c)[D.cuarto], kC = JSON.stringify([c.nivel, D.cuarto, D.visita, Object.entries(c.pon || {}).filter(([k]) => k.startsWith(D.cuarto + '_')).sort(), c.tinta?.[D.cuarto + '_pared'], c.tinta?.[D.cuarto + '_piso']]), kF = JSON.stringify([D.figura, D.etapa, D.usa, D.mal]), otro = this.lugar !== D.cuarto + c.nivel + (D.visita || '');
    Object.assign(this, { casa: c, cuarto: D.cuarto, plano: p, mal: D.mal || 0, visita: D.visita });
    if (kC !== this.kC) { const recien = this.kC && !otro ? JSON.parse(this.kC)[3].map(x => x[0] + x[1].m) : null; this.kC = kC; this.arma(recien); }
    if (kF !== this.kF) { this.kF = kF; if (this.m) { this.s.remove(this.m.raiz); suelta(this.m.raiz); Object.values(this.m.caras).forEach(t => t.dispose()); } const { fondo, tel, ...u } = D.usa || {}; this.m = arma(D.figura, D.etapa, { ...u, mal: D.mal }); this.m.raiz.scale.setScalar(ESC); this.m.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.escoba ??= escobita(); this.s.add(this.m.raiz); }
    if (otro) { this.lugar = D.cuarto + c.nivel + (D.visita || ''); this.manchas.forEach(g => this.suelto.remove(g)); this.manchas.clear(); this.cola = []; this.ruta = []; this.pos.set(...this.libre(...(p.fuera ? [1.2, 1.2] : [.1, .6]))); this.yaw = 0; if (this.w) this.camara(); }
    this.ensucia(); this.sucia = true;
  }
  arma(recien) {
    const { casa: c, cuarto: q, plano: p } = this, g = this.fijo; g.traverse(o => { if (o.userData.propio) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.clear(); this.crece = []; this.vivos = [];
    const tin = c.tinta || {}, piso = telaPiso(p.fuera ? 'pasto' : tin[q + '_piso'] || 'cemento'), color = PAREDES[tin[q + '_pared'] || 'crema'][1], A = LADO;
    const suelo = malla(new T.BoxGeometry(A * 2, .22, A * 2), [mate('#e8d9cc'), mate('#e8d9cc'), piso, mate('#e8d9cc'), mate('#e8d9cc'), mate('#e8d9cc')], [0, -.112, 0]); suelo.userData.toca = { q: 'piso' }; suelo.receiveShadow = true; g.add(suelo);
    if (p.fuera) { for (let i = 0; i < 13; i++) g.add(caja(.36, 1 + (i % 2) * .08, .08, BLANCO, -A + .3 + i * .483, 0, -A + .02, .16)); g.add(caja(A * 2, .1, .05, BLANCO, 0, .35, -A + .08), caja(A * 2, .1, .05, BLANCO, 0, .75, -A + .08)); for (const l of [-1, 1]) for (let i = 0; i < 7; i++) g.add(pelota(i % 2 ? HOJA : HOJA2, l * (A + .02), .22, -A + .5 + i * .93, .34)); }
    else {
      const muro = mate(color, .9), zoc = BLANCO; g.add(malla(new T.BoxGeometry(A * 2 + .3, ALTO, .15), muro, [0, ALTO / 2, -A - .075])); for (const l of [-1, 1]) g.add(malla(new T.BoxGeometry(.15, ALTO, A * 2), muro, [l * (A + .075), ALTO / 2, 0]), caja(.05, .16, A * 2, zoc, l * (A - .02), 0, 0, .02)); g.add(caja(A * 2, .16, .05, zoc, 0, 0, -A + .02, .02), caja(A * 2 + .36, .08, .2, zoc, 0, ALTO, -A - .075, .02)); for (const l of [-1, 1]) g.add(caja(.2, .08, A * 2, zoc, l * (A + .075), ALTO, 0, .02));
      if (p.ventana !== undefined) { const v = new T.Group(); v.add(caja(1.24, 1.1, .1, BLANCO, 0, 0, 0, .1), malla(new T.PlaneGeometry(1.02, .88), luz('#bfe6ff', .75), [0, .55, .062]), caja(.05, .9, .04, BLANCO, 0, .1, .07), caja(1.02, .05, .04, BLANCO, 0, .52, .07), caja(1.36, .07, .22, BLANCO, 0, -.05, .08)); v.position.set(p.ventana, 1.78, -A + .03); g.add(v); }
      if (!tin[q + '_pared'] && !c.nivel) { const m = Object.assign(new T.MeshBasicMaterial({ map: lienzo(256, 256, x => { for (let i = 0; i < 26; i++) { x.fillStyle = ['#8a6a3a26', '#6f7a4a22', '#5b3a2820'][i % 3]; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 34, 8 + Math.random() * 24, i, 0, 7); x.fill(); } x.strokeStyle = '#6b513a66'; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 0); x.lineTo(52, 40); x.lineTo(40, 76); x.lineTo(70, 118); x.stroke(); }), transparent: true, depthWrite: false })), h = malla(new T.PlaneGeometry(A * 2, ALTO), m, [0, ALTO / 2, -A + .006]); h.userData.propio = 1; g.add(h); }
    }
    for (const [tipo, [x, y, giro = 0]] of Object.entries(p.pon)) {
      const k = `${q}_${tipo}`, v = c.pon?.[k], alto = tipo === 'cuadro';
      if (!v) { if (!this.visita) { const s = cartel('mas', x, alto ? y : .42, alto ? -A + .2 : y, .54); s.material = s.material.clone(); s.material.opacity = .92; g.add(s, zona(x, alto ? y : .35, alto ? -A + .2 : y, .5, { q: 'hueco', k, tipo })); } continue; }
      const m = mueble(v.m); m.position.set(x, alto ? y : 0, alto ? -A + .05 : y); m.rotation.y = giro * Math.PI / 2; m.userData.toca = { q: v.roto ? 'roto' : 'mueble', k, tipo }; if (v.roto) { m.rotation.z = alto ? .2 : .07; if (!alto) m.position.y = .04; }
      g.add(m); if (v.roto && !this.visita) g.add(cartel('roto', x, 1.5, y), zona(x, 1.5, y, .36, { q: 'roto', k, tipo })); if (recien && !recien.includes(k + v.m)) this.crece.push([m, performance.now()]);
      m.traverse(o => { if (['fuego', 'flota'].includes(o.name)) this.vivos.push(o); });
    }
    g.traverse(o => { if (o.isMesh && !o.userData.toca) { o.castShadow = !o.userData.llano; o.receiveShadow = true; } }); this.malla();
  }
  /** Rejilla de por dónde se puede caminar, con aire para la cabezota. */
  malla() {
    const N = this.N = 31, paso = this.paso = .19, aire = .5; this.ok = new Uint8Array(N * N).fill(1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i - 15) * paso, z = (j - 15) * paso; if (Math.abs(x) > LADO - aire || z < -LADO + aire || z > LADO - .3) this.ok[j * N + i] = 0; for (const [tipo, [px, pz, g = 0]] of Object.entries(this.plano.pon)) { if (!OCUPA[tipo] || !this.casa.pon?.[`${this.cuarto}_${tipo}`]) continue; const [w, d] = g ? [OCUPA[tipo][1], OCUPA[tipo][0]] : OCUPA[tipo]; if (Math.abs(x - px) < w / 2 + aire * .92 && Math.abs(z - pz) < d / 2 + aire * .8) this.ok[j * N + i] = 0; } }
  }
  celda(x, z) { const f = v => Math.max(0, Math.min(this.N - 1, Math.round(v / this.paso) + 15)); return f(z) * this.N + f(x); }
  punto(k) { return [(k % this.N - 15) * this.paso, ((k / this.N | 0) - 15) * this.paso]; }
  libre(x, z, desde = this.ok, lejos = 0) { let m = null, d = 1e9; for (let k = 0; k < desde.length; k++) if (desde[k]) { const [a, b] = this.punto(k), q = Math.hypot(a - x, b - z); if (q < d && q >= lejos) { d = q; m = [a, b]; } } return m || [0, 1]; }
  /** Camino más corto sin atravesar muebles; llega lo más cerca que se pueda. */
  camino(x, z, lejos = 0) {
    const N = this.N, ini = this.celda(...this.libre(this.pos.x, this.pos.y)), de = new Int32Array(N * N).fill(-1), fila = [ini]; de[ini] = ini;
    for (let q = 0; q < fila.length; q++) { const k = fila[q], i = k % N, j = k / N | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = i + a, Y = j + b, n = Y * N + X; if (X < 0 || Y < 0 || X >= N || Y >= N || de[n] >= 0 || !this.ok[n] || (a && b && !(this.ok[j * N + X] && this.ok[Y * N + i]))) continue; de[n] = k; fila.push(n); } }
    let k = this.celda(...this.libre(x, z, de.map(v => v >= 0 ? 1 : 0), lejos)); const r = []; while (k !== ini && de[k] >= 0) { r.unshift(this.punto(k)); k = de[k]; } return r;
  }
  ensucia() {
    const c = this.casa, q = this.cuarto, hay = new Map(); for (const x of c.mugre || []) if (x.c === q) hay.set('m' + x.i, x); if ((c.fugas || []).includes(q)) hay.set('fuga', null);
    for (const [k, g] of this.manchas) if (!hay.has(k)) { this.manchas.delete(k); g.userData.adios = performance.now(); this.chispas(g.position.x, .3, g.position.z); }
    for (const [k, x] of hay) if (!this.manchas.has(k)) {
      const g = new T.Group(); g.userData.nace = performance.now();
      if (x) { const [a, b] = this.plano.sucio[x.p]; MANCHA[x.q](g); g.position.set(a, 0, b); g.rotation.y = x.q === 'costra' ? 0 : x.i * 1.7; if (!this.visita) { if (x.q === 'costra') g.add(cartel('reto', 0, .98, 0, .52), zona(0, .98, 0, .34, { q: 'costra', i: x.i, x: a, z: b })); g.add(zona(0, .2, 0, .42, { q: x.q === 'costra' ? 'costra' : 'mugre', i: x.i, x: a, z: b })); } }
      else { const [a, b] = this.plano.fuga; g.position.set(a, 0, b); const cobre = mate('#c9773f', .3, .5), y = this.plano.fuera ? .5 : .95; g.add(tubo(.055, y, cobre, 0, 0, -.32), malla(aro(.12, .055, Math.PI / 2), cobre, [0, y, -.2], 1, [0, Math.PI / 2, 0]), pelota(ORO, 0, y + .12, -.2, .09)); const ch = new T.Group(); for (let i = 0; i < 9; i++) { const o = pelota(vidrio('#58b8ea', .8), 0, 0, 0, .045); o.userData.gota = i / 9; ch.add(o); } ch.position.y = y; g.add(ch, bola(vidrio('#58b8ea', .72), [0, .014, .22], [.46, .03, .34])); if (!this.visita) g.add(cartel('fuga', 0, y + .62, 0), zona(0, .7, 0, .55, { q: 'fuga', x: a, z: b }), zona(0, y + .62, 0, .36, { q: 'fuga', x: a, z: b })); g.userData.gotea = ch; }
      g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); this.suelto.add(g); this.manchas.set(k, g);
    }
  }
  chispas(x, y, z, n = 10) { for (let i = 0; i < n; i++) { formas.chispa ??= silueta(estrella(.09, .032, 4), .01, .01); const o = new T.Mesh(formas.chispa, luz(['#fff2b8', '#ffffff', '#ff9cc2'][i % 3], .9)); o.position.set(x, y, z); o.userData = { v: [(Math.random() - .5) * 2.4, 1.4 + Math.random() * 1.8, (Math.random() - .5) * 2.4], t: 1 }; this.motas.add(o); } }

  toque(e) {
    const b = this.lienzo.getBoundingClientRect(), v = new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), r = this.ray ??= new T.Raycaster(); r.setFromCamera(v, this.c);
    const d = x => { while (x && !x.userData.toca && x !== this.m?.raiz) x = x.parent; return x; }, todos = r.intersectObjects([this.fijo, this.suelto, this.m.raiz], true).filter(h => h.object.isMesh).map(h => ({ o: d(h.object), p: h.point })).filter(h => h.o);
    const orden = ['mugre', 'costra', 'fuga', 'roto', 'hueco'], h = todos.filter(t => orden.includes(t.o.userData.toca?.q))[0] || todos[0]; if (!h) return;
    if (h.o === this.m.raiz) return this.alTocar?.({ q: 'yo' }); const t = h.o.userData.toca; if (t.q === 'piso') { if (this.mal < 2 && !this.cola.length) this.ruta = this.camino(h.p.x, h.p.z); return; }
    this.alTocar?.(t);
  }
  /** Va hasta la mugre, la limpia y avisa. Se pueden pedir varias seguidas. */
  limpia(t, alFin) { if (!this.cola.some(c => c.t.i === t.i)) this.cola.push({ t, alFin }); }
  festeja(seg = 1.4) { this.feliz = performance.now() + seg * 1000; }
  acostada() { const k = `${this.cuarto}_cama`; return this.mal >= 2 && this.plano.pon.cama && this.casa.pon?.[k] ? this.plano.pon.cama : null; }

  pinta(t) {
    if (this.lienzo.clientWidth !== this.w || this.lienzo.clientHeight !== this.h) this.mide(); if (!this.w || !this.m) return;
    const dt = Math.min(.05, (t - this.antes) / 1000), s = (t - this.t0) / 1000, m = this.m, calma = quieto(), v = calma ? 0 : 1; this.antes = t;
    if (!this.agarrada() && Math.abs(this.yaw) > .001) this.yaw *= .97; this.camara();
    // caminar y limpiar
    const cama = this.acostada(), tarea = this.cola[0]; let anda = false, barre = 0;
    if (tarea && !tarea.va) { tarea.va = 1; this.ruta = this.camino(tarea.t.x, tarea.t.z, .5); }
    if (this.ruta.length) { let q = (calma ? 99 : tarea ? 3.4 : 2.3) * (this.mal ? .6 : 1) * dt; anda = true; while (q > 0 && this.ruta.length) { const [x, z] = this.ruta[0], dx = x - this.pos.x, dz = z - this.pos.y, d = Math.hypot(dx, dz); if (d > .01) this.mira = Math.atan2(dx, dz); if (d <= q) { this.pos.set(x, z); this.ruta.shift(); q -= d; } else { this.pos.x += dx / d * q; this.pos.y += dz / d * q; q = 0; } } }
    else if (tarea) { this.mira = Math.atan2(tarea.t.x - this.pos.x, tarea.t.z - this.pos.y); tarea.dur = (tarea.dur || 0) + dt; barre = 1; const g = this.manchas.get('m' + tarea.t.i); if (g) g.scale.setScalar(Math.max(.25, 1 - tarea.dur * .85)); if (tarea.dur > .8) { this.cola.shift(); this.feliz = t + 500; tarea.alFin(); } }
    else this.mira += Math.atan2(Math.sin(-this.mira), Math.cos(-this.mira)) * Math.min(1, dt * 3);
    const r = m.raiz, contento = t < this.feliz, salta = contento && !barre ? Math.abs(Math.sin(s * 9)) * .16 * v : 0; respira(m, s, v, 0); this.vira ??= this.mira; this.vira += Math.atan2(Math.sin(this.mira - this.vira), Math.cos(this.mira - this.vira)) * Math.min(1, dt * 12);
    if (cama) { r.position.set(cama[0], (this.casa.pon[this.cuarto + '_cama'].m === 'cama0' ? .32 : .56) + Math.sin(s * 1.4) * .012 * v, cama[1] + .5); r.rotation.set(-.92, 0, 0); } else { r.position.set(this.pos.x, anda ? Math.abs(Math.sin(s * 11)) * .07 * v : salta, this.pos.y); r.rotation.set(barre ? .14 : 0, this.vira + (barre ? Math.sin(s * 14) * .12 * v : 0), anda ? Math.sin(s * 11) * .07 * v : 0); }
    m.brazos[-1].rotation.x = anda ? -.25 + Math.sin(s * 11) * .5 * v : -.25;
    if (barre && !this.escoba.parent) { this.s.add(this.escoba); this.alBarrer?.(true); } if (!barre && this.escoba.parent) { this.s.remove(this.escoba); this.alBarrer?.(false); }
    if (barre) { const a = this.vira - .5, x = Math.sin(this.vira), z = Math.cos(this.vira); this.escoba.position.set(this.pos.x + Math.sin(a) * .52 + x * .1 + Math.cos(this.vira) * Math.sin(s * 14) * .12 * v, 0, this.pos.y + Math.cos(a) * .52 + z * .1 - Math.sin(this.vira) * Math.sin(s * 14) * .12 * v); this.escoba.rotation.set(0, this.vira, Math.sin(s * 14) * .16 * v); }
    const g = contento && !m.mal ? 'feliz' : (cama && s % 5 < 3) || s % 4.3 < .13 ? 'cierra' : 'normal'; if (m.mCara.map !== m.caras[g]) m.mCara.map = m.caras[g];
    // lo que se mueve en el cuarto
    for (const o of this.vivos || []) if (o.name === 'fuego') o.scale.set(1, 1 + Math.sin(s * 9) * .12 * v, 1); else o.position.y += Math.cos(s * 1.8) * .0008 * v;
    this.crece = (this.crece || []).filter(([o, d]) => { const q = Math.min(1, (t - d) / 420); o.scale.setScalar(calma ? 1 : 1 + Math.sin(q * Math.PI * 2.2) * (1 - q) * .28 - (1 - q) * (1 - q)); if (q >= 1) o.scale.setScalar(1); return q < 1; });
    this.fijo.children.forEach(o => { if (o.userData.cartel) o.position.y = o.userData.cartel + Math.sin(s * 2.6 + o.position.x) * .05 * v; });
    for (const g of [...this.suelto.children]) { const u = g.userData; if (u.adios) { const q = (t - u.adios) / 260; g.scale.setScalar(Math.max(.001, (1 - q) * .4)); if (q >= 1) this.suelto.remove(g); continue; } if (u.nace) { const q = Math.min(1, (t - u.nace) / 350); g.scale.setScalar(q); if (q >= 1) u.nace = 0; } if (u.vivo) g.scale.set(1 + Math.sin(s * 3) * .05 * v, 1 - Math.sin(s * 3) * .05 * v, 1); if (u.gotea) for (const o of u.gotea.children) { const q = (s * 1.3 + o.userData.gota) % 1; o.position.set(Math.sin(o.userData.gota * 40) * .12 * q, .02 - q * q * u.gotea.position.y, .02 + q * .42); } }
    for (const o of [...this.motas.children]) { const u = o.userData; u.t -= dt * 1.5; u.v[1] -= dt * 4.5; o.position.x += u.v[0] * dt; o.position.y += u.v[1] * dt; o.position.z += u.v[2] * dt; o.scale.setScalar(Math.max(.01, u.t * 1.3)); o.rotation.z += dt * 4; if (u.t <= 0) this.motas.remove(o); }
    this.r.render(this.s, this.c);
  }
}
const escobita = () => { const g = new T.Group(); g.add(tubo(.022, 1.05, mate('#c08a55'), 0, .18), caja(.3, .08, .1, mate('#d9133f'), 0, .14), caja(.32, .15, .12, mate('#ffd65a', .9), 0, 0, 0, .02)); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; };
