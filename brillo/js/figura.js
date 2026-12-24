// La figura de vinil: un modelo 3D hecho con geometría simple; su acabado mejora con el nivel.
import * as T from '../lib/three.module.min.js';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { COLORES, PIELES, PELOS } from './catalogo.js';

export const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const mezcla = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
const esfera = new T.SphereGeometry(1, 48, 36);

/* ---------- materiales: mate → brillante → perlado → cromado → holográfico ---------- */
const ACABADO = [
  { roughness: .72, clearcoat: 0 },
  { roughness: .32, clearcoat: 1, clearcoatRoughness: .08 },
  { roughness: .22, clearcoat: 1, clearcoatRoughness: .05, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420], metalness: .15 },
  { roughness: .12, metalness: .88, clearcoat: 1, clearcoatRoughness: .03 },
  { roughness: .14, metalness: .45, clearcoat: 1, clearcoatRoughness: .03, iridescence: .7, iridescenceIOR: 2, iridescenceThicknessRange: [120, 600] },
];
const arcoiris = color => { // degradado tornasol teñido con el color de la figura
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 512, 128);
  ['#ff8ed0', '#9ad8ff', '#b7ffd9', '#fff3a0', '#ffb3a0', '#d3a8ff', '#8fe3ff', '#ff8ed0'].forEach((x, i) => d.addColorStop(i / 7, '#' + mezcla(x, color, .22).getHexString()));
  g.fillStyle = d; g.fillRect(0, 0, 512, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1); return t;
};
export const vinil = (color, etapa = 1, mas) => {
  const m = new T.MeshPhysicalMaterial({ color, ...ACABADO[etapa], ...mas });
  if (etapa === 4) { m.map = arcoiris(color); m.color.set('#fff'); m.emissive.set('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = .22; }
  return m;
};
export const plano = (color, mas) => new T.MeshPhysicalMaterial({ color, roughness: .4, clearcoat: .6, ...mas });
export const metal = color => new T.MeshPhysicalMaterial({ color, roughness: .22, metalness: .5, clearcoat: 1, emissive: color, emissiveIntensity: .28 });

export function malla(g, m, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r);
  Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); return o;
}
export const bola = (m, p, s, r) => malla(esfera, m, p, s, r);
export const capsula = (r, l) => new T.CapsuleGeometry(r, l, 10, 24);
export const cil = (a, b, h, n = 40) => new T.CylinderGeometry(a, b, h, n);
export const aro = (r, t, arco = Math.PI * 2) => new T.TorusGeometry(r, t, 16, 64, arco);
export const punta = (r, h) => { // cono con la punta redonda
  const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push(new T.Vector2(r * Math.pow(Math.cos(t * Math.PI / 2), .8), h * Math.sin(t * Math.PI / 2))); }
  return new T.LatheGeometry(p, 32);
};
export const silueta = (dibuja, fondo = .12, bisel = .04) => {
  const s = new T.Shape(); dibuja(s);
  const g = new T.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 4, curveSegments: 20 }); g.center(); return g;
};
export const estrella = (R, r = R * .5, n = 5) => s => { for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); };
export const corazon = k => s => { s.moveTo(0, -.9 * k); s.bezierCurveTo(-1.5 * k, .1 * k, -.95 * k, 1.1 * k, 0, .45 * k); s.bezierCurveTo(.95 * k, 1.1 * k, 1.5 * k, .1 * k, 0, -.9 * k); };

/* ---------- la cara se pinta en un lienzo ---------- */
function pintaCara(f, gesto = '', mal = +gesto.slice(3) || 0) {
  const malito = gesto.startsWith('mal');
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d'), piel = mal > 1 ? '#' + mezcla(PIELES[f.piel] || PIELES[0], '#8fc46a', mal > 2 ? .5 : .34).getHexString() : PIELES[f.piel] || PIELES[0], pelo = PELOS[f.pelo] || PELOS.cafe;
  g.fillStyle = piel; g.fillRect(0, 0, 2048, 1024); g.translate(512, 512);
  g.lineCap = g.lineJoin = 'round';
  const tinta = '#2a1520', par = fn => { for (const l of [-1, 1]) { g.save(); g.translate(l * 128, 34); g.scale(l, 1); fn(l); g.restore(); } };
  // rubor
  for (const l of [-1, 1]) { const x = l * 205, y = 112, d = g.createRadialGradient(x, y, 4, x, y, 62); d.addColorStop(0, mal > 1 ? 'rgba(70,140,60,.5)' : 'rgba(255,82,112,.62)'); d.addColorStop(1, mal > 1 ? 'rgba(70,140,60,0)' : 'rgba(255,82,112,0)'); g.fillStyle = d; g.fillRect(x - 70, y - 70, 140, 140); }
  const elipse = (x, y, a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const arco = (r, a, b, w = 13) => { g.strokeStyle = tinta; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); };
  const ojos = gesto === 'cierra' ? 'cierra' : malito ? mal > 2 ? 'mareo' : 'dormilon' : gesto === 'feliz' ? 'feliz' : f.ojos;
  par(l => {
    if (ojos === 'mareo') { g.strokeStyle = tinta; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 15; a += .25) { const r = 4 + a * 2.9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    else if (ojos === 'cierra') { g.translate(0, -12); arco(42, .35, Math.PI - .35); }
    else if (ojos === 'feliz') { g.translate(0, 24); arco(44, Math.PI + .3, -.3, 15); }
    else if (ojos === 'punto') { elipse(0, 0, 33, 43, tinta); elipse(-l * 11, -16, 12, 14, '#fff'); }
    else {
      const iris = { cafe: '#8a4b2a', negro: '#5a4038', rubio: '#3e8fc4', rojo: '#4d9a55', rosa: '#d0407f', azul: '#3b63d8', cana: '#6a7f94' }[f.pelo] || '#8a4b2a';
      elipse(0, 0, 50, 60, tinta);
      const d = g.createLinearGradient(0, -40, 0, 56); d.addColorStop(0, tinta); d.addColorStop(.45, iris); d.addColorStop(1, '#ffd9b0');
      elipse(0, 7, 41, 48, d); elipse(0, 2, 19, 24, tinta);
      elipse(-l * 17, -21, 16, 18, '#fff'); elipse(l * 17, 23, 8, 9, 'rgba(255,255,255,.9)');
      if (ojos === 'dormilon') { g.fillStyle = piel; g.fillRect(-70, -80, 140, 73); g.strokeStyle = tinta; g.lineWidth = 12; g.beginPath(); g.moveTo(-54, -4); g.quadraticCurveTo(0, -16, 54, -4); g.stroke(); }
      if (ojos === 'pestanas') { g.strokeStyle = tinta; g.lineWidth = 11; for (const [a, b, x, y] of [[44, -28, 74, -46], [50, -8, 82, -16], [32, -46, 52, -74]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + x) / 2 + 6, (b + y) / 2 + 6, x, y); g.stroke(); } }
    }
  });
  // cejas y boca
  g.strokeStyle = pelo; g.lineWidth = 10;
  for (const l of [-1, 1]) { g.beginPath(); g.moveTo(l * 98, -66); g.quadraticCurveTo(l * 134, -82, l * 164, -62); g.stroke(); }
  g.save(); g.translate(0, 116); g.strokeStyle = tinta; g.lineWidth = 10;
  const boca = gesto === 'feliz' ? 'abierta' : mal ? 'mala' : f.boca;
  if (boca === 'abierta') { g.fillStyle = '#8c1f3b'; g.beginPath(); g.moveTo(-40, -12); g.quadraticCurveTo(0, -4, 40, -12); g.quadraticCurveTo(34, 44, 0, 44); g.quadraticCurveTo(-34, 44, -40, -12); g.fill(); elipse(0, 32, 20, 11, '#ff7d95'); }
  else if (boca === 'mala') { g.beginPath(); g.moveTo(-36, 6); g.bezierCurveTo(-24, -14, -12, 22, 0, 4); g.bezierCurveTo(12, -14, 24, 22, 36, 2); g.stroke(); }
  else if (boca === 'gatito') { g.beginPath(); g.moveTo(-36, -4); g.quadraticCurveTo(-18, 22, 0, -4); g.quadraticCurveTo(18, 22, 36, -4); g.stroke(); }
  else if (boca === 'plana') { g.beginPath(); g.moveTo(-20, 4); g.lineTo(20, 4); g.stroke(); }
  else {
    if (boca === 'dientes') { g.fillStyle = '#fff'; g.lineWidth = 6; for (const x of [-15, 15]) { g.beginPath(); g.moveTo(x - 11, 6); g.lineTo(x, 27); g.lineTo(x + 11, 6); g.fill(); g.stroke(); } g.lineWidth = 10; }
    g.beginPath(); g.moveTo(-36, -6); g.quadraticCurveTo(0, 24, 36, -6); g.stroke();
  }
  g.restore();
  // fleco
  g.fillStyle = pelo; g.beginPath(); const R = 520;
  if (f.peinado === 'recto') { g.moveTo(-R, -R); g.lineTo(-R, -60); g.lineTo(-262, -30); for (let i = 0; i < 6; i++) { const x = -262 + i * 87.4; g.quadraticCurveTo(x + 44, -66, x + 87.4, i === 5 ? -30 : -106); } g.lineTo(R, -60); g.lineTo(R, -R); }
  else if (f.peinado === 'cortina') { g.moveTo(0, -R); g.lineTo(0, -214); g.bezierCurveTo(-60, -120, -170, -110, -232, 60); g.lineTo(-R, 60); g.lineTo(-R, -R); g.moveTo(0, -R); g.lineTo(0, -214); g.bezierCurveTo(60, -120, 170, -110, 232, 60); g.lineTo(R, 60); g.lineTo(R, -R); }
  else if (f.peinado === 'lado') { g.moveTo(-R, -R); g.lineTo(-R, 10); g.lineTo(-244, 10); g.bezierCurveTo(-170, -150, 60, -90, 170, -216); g.bezierCurveTo(190, -140, 236, -90, 262, -20); g.lineTo(R, -20); g.lineTo(R, -R); }
  else if (f.peinado === 'rizos') { g.rect(-R, -R, R * 2, 360); for (let i = -4; i <= 4; i++) { const x = i * 62, y = -160 + Math.abs(i) ** 2 * 9; g.moveTo(x + 48, y); g.arc(x, y, 48, 0, 7); } }
  g.fill();
  if (f.peinado !== 'nada') { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 12; g.beginPath(); g.arc(0, 40, 262, -Math.PI * .78, -Math.PI * .56); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- accesorios ---------- */
const PONER = {
  mono(k) { const m = vinil('#e4123f'), g = new T.Group(); for (const l of [-1, 1]) { g.add(bola(m, [l * .3, 0, 0], [.32, .23, .13], [0, 0, l * .35]), malla(capsula(.07, .22), m, [l * .14, -.24, 0], 1, [0, 0, l * .4])); } g.add(bola(vinil('#b50b30'), [0, 0, .06], .12)); g.position.set(.42, .86, .5); g.rotation.set(-.4, .3, -.38); k.add(g); },
  flor(k) { const g = new T.Group(), p = plano('#fffdf8'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.add(bola(p, [Math.cos(a) * .2, Math.sin(a) * .2, 0], [.13, .08, .05], [0, 0, a])); } g.add(bola(plano('#ffc21f'), [0, 0, .04], [.12, .12, .08])); g.position.set(-.56, .68, .58); g.rotation.set(-.35, -.6, 0); k.add(g); },
  boina(k) { const m = plano('#c22b3f', { roughness: .9, clearcoat: 0 }); k.add(bola(m, [.1, .98, .02], [.74, .24, .7], [.08, 0, -.2]), malla(capsula(.035, .1), m, [.15, 1.25, .02])); },
  cubeta(k) { const m = vinil('#5cb8ff'), g = new T.Group(); g.add(malla(cil(.52, .62, .52), m, [0, .2, 0]), malla(aro(.62, .05), plano('#fff'), [0, -.06, 0], 1, [Math.PI / 2, 0, 0]), malla(aro(.5, .028, Math.PI), metal('#dfe6ee'), [0, .36, 0], [1.05, 1, 1], [-.5, 0, 0])); for (let i = 0; i < 6; i++) g.add(bola(new T.MeshPhysicalMaterial({ color: '#fff', roughness: .05, clearcoat: 1, transparent: true, opacity: .75 }), [Math.cos(i) * .4, .47, Math.sin(i) * .4], .1 + (i % 3) * .03)); g.position.set(0, .94, 0); g.rotation.z = -.1; k.add(g); },
  audifonos(k) { const m = vinil('#fffaf3'), a = vinil('#ff5f9e'); k.add(malla(aro(1.12, .07, Math.PI), m, [0, .02, 0], 1, [.42, 0, 0])); for (const l of [-1, 1]) k.add(malla(cil(.3, .3, .2), a, [l * 1.1, 0, 0], 1, [0, 0, Math.PI / 2]), malla(aro(.24, .08), m, [l * 1.2, 0, 0], 1, [0, Math.PI / 2, 0])); },
  vaquero(k) { const m = plano('#ff8fc0', { roughness: .7 }), g = new T.Group(); const ala = new T.SphereGeometry(1, 48, 12); const p = ala.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * .05 + x * x * .34); } ala.computeVertexNormals(); g.add(malla(ala, m, [0, 0, 0], [1.02, 1, .84]), malla(cil(.4, .52, .5), m, [0, .24, 0]), bola(m, [-.17, .5, 0], [.24, .14, .4]), bola(m, [.17, .5, 0], [.24, .14, .4]), malla(cil(.525, .54, .1), plano('#fff'), [0, .07, 0]), malla(silueta(estrella(.12), .03, .015), metal('#ffd65a'), [0, .1, .55])); g.position.set(0, .93, .05); g.rotation.x = -.12; k.add(g); },
  corona(k) { const m = metal('#ffc53d'), g = new T.Group(); g.add(malla(new T.CylinderGeometry(.46, .42, .2, 40, 1, true), Object.assign(m.clone(), { side: T.DoubleSide }), [0, 0, 0])); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.add(malla(punta(.13, .34), m, [Math.sin(a) * .45, .06, Math.cos(a) * .45]), bola(plano(i % 2 ? '#ff3d6e' : '#59c8ff', { roughness: .1 }), [Math.sin(a) * .46, .42, Math.cos(a) * .46], .055)); } g.position.set(0, 1.04, .1); g.rotation.set(.06, 0, -.1); k.add(g); },
  redondos(k) { const m = metal('#e8b04a'), v = new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .18, roughness: .02, clearcoat: 1 }); for (const l of [-1, 1]) k.add(malla(aro(.215, .024), m, [l * .245, -.04, 1.1], 1, [0, l * .16, 0]), malla(new T.CircleGeometry(.21, 40), v, [l * .245, -.04, 1.105], 1, [0, l * .16, 0])); k.add(malla(aro(.07, .02, Math.PI), m, [0, -.03, 1.13])); },
  corazones(k) { const g = silueta(corazon(.235), .04, .025); for (const l of [-1, 1]) k.add(malla(g, vinil('#e4123f'), [l * .27, -.04, 1.12], 1, [0, l * .18, 0]), malla(silueta(corazon(.18), .01, 0), new T.MeshPhysicalMaterial({ color: '#5a0a24', roughness: .03, clearcoat: 1 }), [l * .275, -.04, 1.17], 1, [0, l * .18, 0])); k.add(malla(capsula(.022, .1), vinil('#e4123f'), [0, .02, 1.14], 1, [0, 0, Math.PI / 2])); },
  futuro(k) { k.add(malla(new T.SphereGeometry(.86, 48, 16, Math.PI / 2 - .82, 1.64, 1.32, .5), new T.MeshPhysicalMaterial({ color: '#ff9ad5', metalness: 1, roughness: .06, iridescence: 1, iridescenceIOR: 2.2, iridescenceThicknessRange: [100, 700], side: T.DoubleSide }), [0, -.02, .32])); },
  matcha(k) { const g = new T.Group(), v = new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .28, roughness: .03, clearcoat: 1 }); g.add(malla(cil(.17, .13, .36), v), malla(cil(.155, .145, .13), plano('#8fbf52'), [0, .06, 0]), malla(cil(.142, .12, .13), plano('#fff6ea'), [0, -.08, 0]), malla(cil(.18, .18, .03), plano('#fff'), [0, .19, 0]), malla(cil(.02, .02, .4), plano('#ff5f9e'), [.05, .3, 0], 1, [0, 0, -.2])); k.add(g); },
  plumero(k) { const g = new T.Group(); g.add(malla(cil(.03, .035, .6), plano('#b57947'))); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .13 * Math.sqrt(i / 16) + .04; g.add(bola(plano(i % 2 ? '#ffd65a' : '#ffb02e', { roughness: 1, clearcoat: 0 }), [Math.cos(a) * r, .38 + (i % 5) * .055, Math.sin(a) * r], [.1, .15, .1])); } g.position.set(.06, .02, .04); g.rotation.z = -.3; k.add(g); },
  trapeador(k) { const g = new T.Group(); g.add(malla(cil(.03, .03, 1.7), plano('#ffd65a'), [0, .18, 0]), malla(cil(.08, .13, .12), vinil('#e4123f'), [0, -.64, 0])); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(malla(capsula(.045, .2), plano('#fff', { roughness: 1, clearcoat: 0 }), [Math.cos(a) * .13, -.78, Math.sin(a) * .13], 1, [Math.sin(a) * -.4, 0, Math.cos(a) * .4])); } g.scale.setScalar(.8); g.position.y = .22; k.add(g); },
  globo(k) { const m = vinil('#ff4f7d', 1, { roughness: .1 }); k.add(malla(cil(.008, .008, 1.12, 8), plano('#fff'), [.15, .5, 0], 1, [0, 0, -.27]), malla(silueta(corazon(.3), .14, .1), m, [.31, 1.3, .04], 1, [0, 0, -.16])); },
  varita(k) { const g = new T.Group(); g.add(malla(cil(.028, .028, .7), plano('#fff'), [0, .1, 0]), malla(silueta(estrella(.27, .14), .08, .05), metal('#ffc53d'), [0, .6, 0])); g.position.set(.06, -.06, .06); g.rotation.z = -.34; k.add(g); },
  mochila(k) { const m = vinil('#ffd65a'); const caja = (w, h, r) => s => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r * 2); s.quadraticCurveTo(w, h, w - r * 2, h); s.lineTo(-w + r * 2, h); s.quadraticCurveTo(-w, h, -w, h - r * 2); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); }, o = vinil('#ff8f1f'); k.add(malla(silueta(caja(.4, .46, .12), .26, .07), m, [0, 0, -.58]), malla(silueta(caja(.26, .16, .06), .08, .05), o, [0, -.2, -.82]), malla(capsula(.03, .4), o, [0, .16, -.79], 1, [0, 0, Math.PI / 2]), malla(aro(.1, .03, Math.PI), o, [0, .52, -.58])); for (const l of [-1, 1]) k.add(malla(aro(.3, .05, Math.PI), m, [l * .3, .12, -.05], [1, 1, 1], [0, Math.PI / 2, 0])); },
  capa(k) { const g = new T.CylinderGeometry(.4, .98, 1.15, 40, 8, true, Math.PI * .62, Math.PI * .76), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), q = 1 + Math.sin(a * 14) * .05 * (.6 - y); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q - (.5 - y) * .12); } g.computeVertexNormals(); k.add(malla(g, vinil('#e4123f', 1, { side: T.DoubleSide }), [0, -.1, -.06])); k.add(bola(metal('#ffc53d'), [0, .4, .4], .09)); },
  alas(k) { const m = new T.MeshPhysicalMaterial({ color: '#c9b4ff', metalness: .35, roughness: .12, iridescence: 1, iridescenceIOR: 2, iridescenceThicknessRange: [150, 600], clearcoat: 1, side: T.DoubleSide }); for (const l of [-1, 1]) { const g = new T.Group(); g.add(malla(silueta(s => { s.moveTo(0, 0); s.bezierCurveTo(.1, .9, 1.1, 1.2, 1.15, .65); s.bezierCurveTo(1.18, .2, .6, .0, 0, 0); }, .03, .025), m, [.62, .42, 0]), malla(silueta(s => { s.moveTo(0, 0); s.bezierCurveTo(.5, .05, .95, -.2, .75, -.6); s.bezierCurveTo(.5, -.9, .1, -.5, 0, 0); }, .03, .025), m, [.45, -.32, 0])); g.scale.x = l; g.rotation.y = l * .42; g.position.set(l * .1, -.02, -.9); g.name = 'ala' + l; k.add(g); } k.add(bola(m, [0, -.08, -.72], [.13, .2, .24])); },
};

/* ---------- la figura completa ---------- */
const EJE = new T.Vector3(0, 0, 1), SOMBRA = { boina: 1, cubeta: 1, vaquero: 1, corona: 1 }, HACE_LADO = { conejo: .8, gato: .45, zorro: .5, oso: .4, rana: .42, capibara: .25, dragon: .5 };
export function arma(f, etapa = 0, usa = {}) {
  const base = COLORES[f.color] || COLORES.rosa, claro = mezcla(base, '#ffffff', .62), oscuro = mezcla(base, '#40101f', .38);
  const M = vinil(base, etapa), C = vinil(claro, Math.min(etapa, 2)), O = vinil(oscuro, etapa), piel = plano(PIELES[f.piel] || PIELES[0], { roughness: .5, clearcoat: .35 });
  const raiz = new T.Group(), cabeza = new T.Group(), torso = new T.Group(), par = fn => [-1, 1].forEach(fn);

  // cabeza: capucha con una ventana por donde se asoma la cara
  const caras = { normal: pintaCara(f, usa.mal ? 'mal' + usa.mal : ''), cierra: pintaCara(f, 'cierra', usa.mal), feliz: pintaCara(f, 'feliz') };
  const mCara = new T.MeshPhysicalMaterial({ map: caras.normal, roughness: .48, clearcoat: .45, clearcoatRoughness: .3 });
  cabeza.add(bola(M, [0, 0, 0], 1), malla(new T.SphereGeometry(.8, 64, 48), mCara, [0, -.05, .3]), malla(aro(.665, .062), C, [0, -.05, .745]));
  const oreja = (l, h, r, p, giro, dentro = C) => { const g = new T.Group(); g.add(malla(punta(r, h), M, [0, 0, 0], [1, 1, .62]), malla(punta(r * .62, h * .72), dentro, [0, .02, r * .44], [1, 1, .5])); g.position.set(p[0] * l, p[1], p[2]); g.rotation.set(giro[0], 0, -giro[2] * l); g.name = 'oreja' + l; cabeza.add(g); };
  const E = {
    conejo() { par(l => { const g = new T.Group(); g.add(malla(capsula(.2, .72), M, [0, .48, 0], [1, 1, .62]), malla(capsula(.11, .6), C, [0, .47, .09], [1, 1, .5])); g.position.set(l * .38, .78, -.05); g.rotation.set(-.12, 0, -l * (l > 0 ? .3 : .14)); g.name = 'oreja' + l; cabeza.add(g); }); torso.add(bola(C, [0, -.32, -.52], .19)); },
    gato() { par(l => oreja(l, .62, .36, [.6, .6, 0], [0, 0, .5])); const c = new T.CatmullRomCurve3([[0, -.4, -.4], [.3, -.42, -.75], [.72, -.1, -.75], [.72, .3, -.62]].map(p => new T.Vector3(...p))); torso.add(malla(new T.TubeGeometry(c, 30, .09, 14), M), bola(C, [.72, .3, -.62], .1)); },
    oso() { par(l => { const g = new T.Group(); g.add(bola(M, [l * .7, .68, -.02], [.32, .32, .2]), bola(C, [l * .7, .67, .1], [.2, .2, .13])); g.name = 'oreja' + l; cabeza.add(g); }); torso.add(bola(M, [0, -.32, -.5], .15)); },
    rana() { par(l => { const b = plano('#fffdf5'), g = new T.Group(); g.name = 'oreja' + l; cabeza.add(g); g.add(bola(M, [l * .5, .8, .16], .33), bola(b, [l * .5, .84, .33], .225), bola(plano('#2a1520', { roughness: .05 }), [l * .48, .84, .47], [.13, .15, .1]), bola(b, [l * .43, .91, .56], .035)); }); },
    ajolote() { const b = vinil(mezcla(base, '#ff2f6d', .55), etapa); par(l => [[.42, .62], [.1, .72], [-.22, .6]].forEach(([y, h], i) => { const g = new T.Group(); g.add(malla(capsula(.075, h * .7), b, [0, h * .45, 0])); for (let j = 1; j < 5; j++) par(q => g.add(malla(capsula(.03, .1), b, [q * .1, h * .22 * j, 0], 1, [0, 0, -q * .9]))); g.position.set(l * .86, y, -.1); g.rotation.set(-.15, 0, -l * (.85 + i * .38)); g.name = 'oreja' + l; cabeza.add(g); })); torso.add(malla(punta(.2, .7), M, [0, -.35, -.38], [.6, 1, 1], [-1.9, 0, 0])); },
    zorro() { par(l => { oreja(l, .8, .4, [.56, .56, 0], [0, 0, .42], O); }); const g = new T.Group(); g.add(bola(M, [0, .1, 0], [.24, .42, .24]), bola(C, [0, .4, 0], [.18, .22, .18])); g.position.set(.5, -.2, -.55); g.rotation.set(-.5, 0, -.7); torso.add(g); },
    capibara() { par(l => { const g = new T.Group(); g.add(bola(M, [l * .72, .66, -.1], [.18, .2, .13]), bola(O, [l * .72, .66, -.01], [.1, .12, .07])); g.name = 'oreja' + l; cabeza.add(g); }); if (!usa.cabeza) cabeza.add(bola(plano('#ff9a2e', { roughness: .6 }), [0, 1.16, 0], [.25, .22, .25]), malla(cil(.02, .025, .08), plano('#5c3a20'), [0, 1.4, 0]), bola(plano('#5fa844'), [.1, 1.41, 0], [.12, .025, .06], [0, 0, .3])); },
    pollito() { cabeza.add(malla(punta(.15, .24), plano('#ff9a2e'), [0, .68, .82], [1.2, 1, .7], [1.5, 0, 0])); if (!usa.cabeza) [-.35, 0, .35].forEach((a, i) => cabeza.add(malla(capsula(.075, .2 + (i === 1) * .1), M, [Math.sin(a) * .24, 1.1, 0], 1, [0, 0, -a * 1.5]))); par(l => torso.add(bola(O, [l * .5, -.02, -.12], [.12, .3, .24], [0, 0, l * .35]))); },
    dragon() { par(l => { const q = malla(punta(.13, .42), C, [l * .46, .84, .1], 1, [-.2, 0, -l * .35]); q.name = 'oreja' + l; cabeza.add(q); oreja(l, .46, .2, [.86, .35, -.1], [0, 0, 1.15]); }); for (let i = 0; i < 4; i++) cabeza.add(malla(punta(.12, .26), C, [0, Math.cos(i * .5 + .25) * .95, -Math.sin(i * .5 + .25) * .95], [.6, 1, 1], [-(i * .5 + .25), 0, 0])); torso.add(malla(punta(.24, .85), M, [0, -.38, -.3], 1, [-1.75, 0, 0])); },
  };
  (E[f.especie] || E.conejo)();
  // con sombrero, las orejas se hacen a un lado para no atravesarlo
  const hueco = SOMBRA[usa.cabeza] ? HACE_LADO[f.especie] ?? 0 : 0;
  if (hueco) for (const o of cabeza.children) if (o.name.startsWith('oreja')) { const l = +o.name.slice(5), a = -l * hueco; o.position.applyAxisAngle(EJE, a); o.rotation.z += a; }

  // cuerpo
  const perfil = [[0, -.62], [.34, -.6], [.52, -.46], [.57, -.24], [.52, .02], [.4, .28], [.28, .46], [0, .5]].map(p => new T.Vector2(...p));
  torso.add(malla(new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(40), 48), M), bola(C, [0, -.2, .19], [.38, .36, .4]));
  par(l => torso.add(malla(capsula(.17, .16), M, [l * .27, -.62, .06]), bola(M, [l * .27, -.76, .15], [.21, .14, .28]), bola(C, [l * .27, -.77, .36], [.13, .085, .09])));
  const brazos = {}; par(l => { const g = new T.Group(); g.add(malla(capsula(.125, .34), M, [0, -.2, 0]), bola(piel, [0, -.46, 0], .125)); g.position.set(l * .4, .26, .06); g.rotation.set(-.25, 0, l * .62); torso.add(g); brazos[l] = g; });
  if (etapa >= 1) torso.add(malla(silueta(estrella(.15), .03, .025), metal('#ffc53d'), [0, -.12, .6], 1, [-.05, 0, 0]));

  if (usa.mal >= 2) { // termómetro en la boca
    const g = new T.Group(); g.add(malla(capsula(.045, .42), plano('#fff'), [0, .2, 0]), malla(capsula(.02, .2), plano('#e4123f'), [0, .16, .035]), bola(plano('#e4123f'), [0, -.04, 0], .06)); g.position.set(.16, -.33, 1.06); g.rotation.set(.9, 0, -1.05); cabeza.add(g);
  }
  // accesorios
  const pon = (id, donde) => id && PONER[id]?.(donde);
  pon(usa.cabeza, cabeza); pon(usa.cara, cabeza); pon(usa.espalda, torso);
  if (usa.mano) { const g = new T.Group(); brazos[1].rotation.set(-.9, 0, .75); g.position.set(.8, -.12, .62); g.scale.setScalar(1.3); pon(usa.mano, g); torso.add(g); }

  if (usa.tel) { // su teléfono, en la otra mano: de ahí sale el menú
    const q = (w, h, r) => s => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
    const g = new T.Group(), n = plano('#2c1822', { roughness: .15 }); brazos[-1].rotation.set(-1.02, 0, -.5);
    g.add(malla(silueta(q(.2, .36, .08), .05, .02), vinil(claro, 1)), malla(silueta(q(.1, .07, .05), .02, .01), n, [-.07, .25, .055]), bola(plano('#8fd0ff', { roughness: .05 }), [-.12, .25, .09], [.03, .03, .015]), bola(plano('#8fd0ff', { roughness: .05 }), [-.03, .25, .09], [.03, .03, .015]), malla(silueta(estrella(.08), .01, .008), metal('#ffc53d'), [0, -.04, .06]));
    g.position.set(-.52, -.2, .92); g.rotation.set(-.5, -.25, .16); g.scale.setScalar(1.08); torso.add(g);
  }

  cabeza.scale.set(1.08, .97, 1); cabeza.position.y = 1.5; torso.position.y = .9; torso.scale.set(1.14, 1, 1.1); raiz.add(torso, cabeza);
  // destellos y halo de las etapas altas: los destellos giran por fuera de orejas, alas y globo; el halo va detrás de la cabeza y se mueve con ella
  const orbita = new T.Group(); orbita.position.y = 1.5;
  if (etapa >= 2) {
    const R = Math.max(1.55, ancho(raiz)) + .26, g = silueta(estrella(.1, .035, 4), .01, .012), m = new T.MeshPhysicalMaterial({ color: '#fff', emissive: '#fff2c2', emissiveIntensity: .7 });
    for (let i = 0; i < 4 + etapa * 2; i++) { const a = i * 2.4; orbita.add(malla(g, m, [Math.cos(a) * R, (i % 2 ? 1 : -1) * (.72 + (i % 3) * .28), Math.sin(a) * R], .6 + (i % 3) * .4)); }
  }
  raiz.add(orbita);
  if (etapa >= 3) { const h = malla(aro(1.34, .045, Math.PI * 1.16), metal(etapa > 3 ? '#ffb3e6' : '#ffd76b'), [0, .06, -1.16], 1, [0, 0, -Math.PI * .08]); if (etapa > 3) Object.assign(h.material, { iridescence: 1, iridescenceIOR: 2.2 }); cabeza.add(h); }
  return { raiz, cabeza, torso, orbita, brazos, mCara, caras, mal: usa.mal || 0, tel: !!usa.tel, brazoZ: brazos[-1].rotation.z };
}
/** Qué tan lejos del centro llega lo más salido, para que los destellos pasen por fuera. */
function ancho(raiz) { const p = new T.Vector3(); let r = 0; raiz.updateMatrixWorld(true); raiz.traverse(x => { if (!x.isMesh) return; const a = x.geometry.attributes.position; for (let i = 0; i < a.count; i += 5) { p.fromBufferAttribute(a, i).applyMatrix4(x.matrixWorld); r = Math.max(r, Math.hypot(p.x, p.z)); } }); return r; }
export const suelta = o => o.traverse(x => { if (x.isMesh) { if (x.geometry !== esfera) x.geometry.dispose(); x.material.map?.dispose(); x.material.dispose(); } });

/* ---------- escenario ---------- */
let entorno;
export function escenario(w, h, lienzo) {
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, preserveDrawingBuffer: !lienzo });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
  r.setPixelRatio(lienzo ? Math.min(devicePixelRatio || 1, 2) : 1); r.setSize(w, h, false);
  const s = new T.Scene(), p = new T.PMREMGenerator(r); s.environment = p.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .62;
  const sol = new T.DirectionalLight('#fff4e6', 1.9); sol.position.set(-3, 5, 5); const rim = new T.DirectionalLight('#ffd3e6', 1.3); rim.position.set(4, 3, -4); s.add(sol, rim);
  const c = new T.PerspectiveCamera(24, w / h, .1, 60);
  return { r, s, c };
}
const encuadra = (c, w, h) => { c.aspect = w / h; const alto = 4.05, d = alto / 2 / Math.tan(c.fov * Math.PI / 360); c.position.set(0, 1.95, Math.max(d, d * .86 / c.aspect)); c.lookAt(0, 1.68, 0); c.updateProjectionMatrix(); };

/** Retrato fijo (se guarda en memoria) para listas, ranking y tienda. */
const retratos = new Map(); let estudio;
export function retrato(f, etapa = 0, usa = {}, cerca = true) {
  const { fondo, ...u } = usa; if (cerca) delete u.mano; // de cerca, lo que trae en la mano queda cortado
  const k = JSON.stringify([f, etapa, u, cerca]);
  if (retratos.has(k)) return retratos.get(k);
  let url = '';
  try {
    estudio ??= escenario(320, 320);
    const { r, s, c } = estudio, m = arma(f, etapa, u); s.add(m.raiz); m.raiz.rotation.y = usa.mano ? -.3 : -.2;
    if (cerca) { const alta = f.especie === 'conejo' || etapa > 2 || usa.cabeza; c.position.set(0, 1.95, alta ? 8.2 : 7.4); c.lookAt(0, alta ? 1.9 : 1.68, 0); c.aspect = 1; c.updateProjectionMatrix(); } else encuadra(c, 320, 320);
    r.render(s, c); url = r.domElement.toDataURL('image/webp', .9); s.remove(m.raiz); suelta(m.raiz);
  } catch (e) { console.warn('Sin WebGL', e); }
  retratos.set(k, url); return url;
}
/** Retrato de una pieza suelta (accesorio o mueble), centrada y a buen tamaño. */
export function foto(k, haz, rx = .12, ry = -.4) {
  if (retratos.has(k)) return retratos.get(k);
  let url = '';
  try {
    estudio ??= escenario(320, 320); const { r, s, c } = estudio, g = haz(); s.add(g);
    const b = new T.Box3().setFromObject(g), q = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()); g.position.sub(q);
    const giro = new T.Group(); s.remove(g); giro.add(g); giro.rotation.set(rx, ry, 0); s.add(giro);
    const d = Math.max(z.x, z.y, z.z) * .64 / Math.tan(c.fov * Math.PI / 360) + z.z / 2; c.aspect = 1; c.position.set(0, 0, d); c.lookAt(0, 0, 0); c.updateProjectionMatrix();
    r.render(s, c); url = r.domElement.toDataURL('image/webp', .9); s.remove(giro); suelta(giro);
  } catch (e) { console.warn('Sin WebGL', e); }
  retratos.set(k, url); return url;
}
/** Un accesorio solo, para la tienda. */
export const retratoCosa = id => foto('cosa:' + id, () => { const g = new T.Group(); PONER[id](g); return g; }, .12, id === 'mochila' ? Math.PI + .5 : id === 'capa' ? Math.PI + .3 : -.4);

/** Movimiento en reposo. El brazo libre se levanta sin llegar a la cabeza, y el que sostiene el teléfono no se separa de él. */
export function respira(m, s, v, bote = 0) {
  const lento = m.mal ? .55 : 1;
  m.cabeza.rotation.set(Math.sin(s * 1.05 * lento) * .03 * v + (m.mal ? .07 : 0), 0, Math.sin(s * .8 * lento) * (m.mal ? .06 : .035) * v);
  m.orbita.rotation.y = s * .35 * v; if (!m.tel) m.brazos[-1].rotation.z = m.brazoZ - Math.min(.5, bote * 1.6 + (1 + Math.sin(s * 2.1)) * .03) * v;
  for (const o of m.torso.children) if (o.name.startsWith('ala')) o.rotation.y = +o.name.slice(3) * (.42 + Math.sin(s * 3) * .14 * v);
}
/** Figura viva: se arrastra para girarla, se toca para que salte. */
export class Vitrina {
  constructor() {
    this.lienzo = document.createElement('canvas'); this.lienzo.className = 'vitrina'; this.lienzo.setAttribute('role', 'img'); this.lienzo.setAttribute('aria-label', 'Tu figura. Arrastra para girarla.');
    this.giro = 0; this.vel = 0; this.salto = 0; this.feliz = 0; this.t0 = performance.now();
    try { Object.assign(this, escenario(300, 300, this.lienzo)); } catch (e) { this.muerta = true; return; }
    const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d'), d = x.createRadialGradient(64, 64, 6, 64, 64, 62); d.addColorStop(0, 'rgba(60,0,20,.42)'); d.addColorStop(1, 'rgba(60,0,20,0)'); x.fillStyle = d; x.fillRect(0, 0, 128, 128);
    this.sombra = malla(new T.PlaneGeometry(2.6, 1.9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(g), transparent: true, depthWrite: false }), [0, .002, .05], 1, [-Math.PI / 2, 0, 0]); this.s.add(this.sombra);
    let ax = null, movio = 0;
    this.lienzo.addEventListener('pointerdown', e => { ax = e.clientX; movio = 0; this.lienzo.setPointerCapture(e.pointerId); });
    this.lienzo.addEventListener('pointermove', e => { if (ax === null) return; const dx = e.clientX - ax; ax = e.clientX; movio += Math.abs(dx); this.giro += dx * .011; this.vel = dx * .011; });
    const fin = () => { if (ax !== null && movio < 6) { this.festeja(.9); this.alTocar?.(); } ax = null; };
    this.lienzo.addEventListener('pointerup', fin); this.lienzo.addEventListener('pointercancel', () => ax = null);
    this.agarrada = () => ax !== null;
    new ResizeObserver(() => this.mide()).observe(this.lienzo);
    const cuadro = () => { requestAnimationFrame(cuadro); if (this.lienzo.isConnected && !document.hidden && this.m) this.pinta(); };
    requestAnimationFrame(cuadro);
  }
  mide() { const { clientWidth: w, clientHeight: h } = this.lienzo; if (w && h && !this.muerta) { this.r.setSize(w, h, false); encuadra(this.c, w, h); this.sucia = true; } }
  pon(f, etapa, usa = {}) {
    if (this.muerta) return; const { fondo, ...u } = usa, k = JSON.stringify([f, etapa, u]); if (k === this.k) return; this.k = k;
    if (this.m) { this.s.remove(this.m.raiz); suelta(this.m.raiz); Object.values(this.m.caras).forEach(t => t.dispose()); }
    this.m = arma(f, etapa, u); this.s.add(this.m.raiz); this.sucia = true;
  }
  festeja(seg = 1.6) { this.salto = this.feliz = performance.now() + seg * 1000; this.dura = seg * 1000; }
  pinta() {
    const t = performance.now(), s = (t - this.t0) / 1000, m = this.m, calma = quieto();
    if (calma && !this.sucia && !this.agarrada() && Math.abs(this.vel) < 1e-4 && t > this.feliz + 100) return; // nada que mover
    this.sucia = false;
    if (!this.agarrada()) { this.giro += this.vel; this.vel *= .93; this.giro += (Math.round(this.giro / 6.2832) * 6.2832 - this.giro) * .03; }
    const v = calma ? 0 : 1, queda = Math.max(0, this.salto - t) / (this.dura || 1), bote = queda > 0 ? Math.abs(Math.sin((1 - queda) * Math.PI * 3)) * .42 * queda : 0;
    m.raiz.rotation.y = this.giro + Math.sin(s * .5) * .16 * v + (queda > 0 && this.dura > 1500 ? (1 - queda) * 6.2832 : 0);
    m.raiz.position.y = bote * v; const e = 1 + Math.sin(s * 2.1) * .008 * v; m.raiz.scale.set(2 - e, e, 2 - e);
    respira(m, s, v, bote);
    this.sombra.material.opacity = 1 - bote * 1.2;
    const g = t < this.feliz && !m.mal ? 'feliz' : !calma && s % 4.3 < .13 ? 'cierra' : 'normal'; if (m.mCara.map !== m.caras[g]) m.mCara.map = m.caras[g];
    this.r.render(this.s, this.c);
  }
}
