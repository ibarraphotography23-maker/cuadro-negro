// Las reglas de los retos (combinar y tuberías), sin pantalla, para poder probarlas solas.
export const ANCHO = 7, ALTO = 8, N = ANCHO * ALTO;
/** Qué trae cada nivel: cuántos colores, movimientos, mugre (a veces doble) y cajas. */
export function nivel(n) {
  const c = (n - 1) % 5, seis = n > 11, mugre = Math.min(28, 9 + n * 2), doble = n < 4 ? 0 : Math.min(12, n - 2), cajas = n < 5 ? 0 : [0, 4, 5, 5, 7][c];
  return { colores: seis ? 6 : 5, mugre, doble, cajas, mov: [18, 18, 25, 25, 22][c] + Math.min(8, n) + (seis ? [5, 5, 12, 13, 11][c] : 0), forma: c };
}
const x = i => i % ANCHO, y = i => i / ANCHO | 0, vecinos = i => [x(i) > 0 && i - 1, x(i) < ANCHO - 1 && i + 1, y(i) > 0 && i - ANCHO, y(i) < ALTO - 1 && i + ANCHO].filter(v => v !== false);
export const pegadas = (a, b) => vecinos(a).includes(b);
const revuelve = (l, az) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = az() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const FORMAS = [i => Math.abs(x(i) - 3) + Math.abs(y(i) - 3.5), i => Math.abs(x(i) - 3) * 2 + y(i) * .1, i => -Math.min(x(i), ANCHO - 1 - x(i), y(i), ALTO - 1 - y(i)) * -1, i => -y(i), i => (x(i) + y(i)) % 2 * 5 + Math.abs(x(i) - 3)];

/** Tablero: p = piezas [{id,t,e}] (t −1 es caja), m = capas de mugre por lugar, mov = movimientos que quedan. */
export function creaTablero(n, az = Math.random, extra = 0) {
  const L = nivel(n), T = { n, colores: L.colores, mov: L.mov + extra, p: Array(N).fill(null), m: Array(N).fill(0), id: 0 };
  const orden = [...Array(N).keys()].map(i => [i, FORMAS[L.forma](i) + az() * .6]).sort((a, b) => a[1] - b[1]).map(v => v[0]);
  orden.slice(0, L.mugre).forEach((i, k) => T.m[i] = k < L.doble ? 2 : 1);
  const cajas = new Set(revuelve(orden.filter(i => y(i) > 1), az).slice(0, L.cajas));
  do for (let i = 0; i < N; i++) { if (cajas.has(i)) { T.p[i] = { id: ++T.id, t: -1 }; continue; } let t, v = 0; do t = az() * L.colores | 0; while (v++ < 30 && ((x(i) > 1 && T.p[i - 1].t === t && T.p[i - 2].t === t) || (y(i) > 1 && T.p[i - ANCHO].t === t && T.p[i - 2 * ANCHO].t === t))); T.p[i] = { id: ++T.id, t }; } while (!jugadas(T).length);
  return T;
}
export const falta = T => T.m.reduce((s, v) => s + v, 0) + T.p.filter(q => q?.t === -1).length;

/** Las líneas de tres o más. */
function lineas(T) {
  const r = [], t = i => { const q = T.p[i]; return q && q.t >= 0 && q.e !== 'arco' ? q.t : -9 - i; };
  for (let j = 0; j < ALTO; j++) for (let i = 0, a = 0; i <= ANCHO; i++) if (i === ANCHO || t(j * ANCHO + i) !== t(j * ANCHO + a)) { if (i - a > 2) r.push({ h: 1, c: Array.from({ length: i - a }, (_, k) => j * ANCHO + a + k) }); a = i; }
  for (let i = 0; i < ANCHO; i++) for (let j = 0, a = 0; j <= ALTO; j++) if (j === ALTO || t(j * ANCHO + i) !== t(a * ANCHO + i)) { if (j - a > 2) r.push({ h: 0, c: Array.from({ length: j - a }, (_, k) => (a + k) * ANCHO + i) }); a = j; }
  return r;
}
const troca = (T, a, b) => { [T.p[a], T.p[b]] = [T.p[b], T.p[a]]; };
/** Todos los cambios que sirven de algo. Siempre hay al menos uno (si no, se baraja). */
export function jugadas(T) {
  const r = []; for (let i = 0; i < N; i++) for (const b of [x(i) < ANCHO - 1 && i + 1, y(i) < ALTO - 1 && i + ANCHO]) if (b !== false && T.p[i].t >= 0 && T.p[b].t >= 0) { if (T.p[i].e === 'arco' || T.p[b].e === 'arco' || (T.p[i].e && T.p[b].e)) { r.push([i, b]); continue; } troca(T, i, b); if (lineas(T).length) r.push([i, b]); troca(T, i, b); }
  return r;
}
/** Un paso: quita lo que toca (y lo que revientan las piezas especiales), limpia la mugre de abajo y deja caer. */
function paso(T, quitar, nacen, az, color) {
  const fuera = new Set(), fila = [...quitar], rayos = [], limpia = [];
  while (fila.length) {
    const i = fila.pop(); if (fuera.has(i) || !T.p[i]) continue; fuera.add(i); const e = T.p[i].e;
    if (e === 'h') for (let k = 0; k < ANCHO; k++) fila.push(y(i) * ANCHO + k); if (e === 'v') for (let k = 0; k < ALTO; k++) fila.push(k * ANCHO + x(i));
    if (e === 'bomba') for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (x(i) + a >= 0 && x(i) + a < ANCHO && y(i) + b >= 0 && y(i) + b < ALTO) fila.push(i + b * ANCHO + a);
    if (e === 'arco') { const c = color ?? az() * T.colores | 0; T.p.forEach((q, k) => { if (q?.t === c) fila.push(k); }); } if (e) rayos.push({ i, e });
  }
  for (const i of [...fuera]) { if (T.m[i]) { T.m[i]--; limpia.push(i); } if (T.p[i].t >= 0) for (const v of vecinos(i)) if (T.p[v]?.t === -1) fuera.add(v); }
  const quita = [...fuera].map(i => ({ i, ...T.p[i] })); fuera.forEach(i => T.p[i] = null);
  const nace = nacen.map(({ i, t, e }) => ({ i, ...(T.p[i] = { id: ++T.id, t, e }) })), caen = [], nuevas = [];
  for (let c = 0; c < ANCHO; c++) { let hueco = ALTO - 1; for (let j = ALTO - 1; j >= 0; j--) { const q = T.p[j * ANCHO + c]; if (!q) continue; if (hueco !== j) { T.p[hueco * ANCHO + c] = q; T.p[j * ANCHO + c] = null; caen.push({ id: q.id, i: hueco * ANCHO + c }); } hueco--; } const arriba = hueco + 1; for (let j = hueco; j >= 0; j--) { const q = T.p[j * ANCHO + c] = { id: ++T.id, t: az() * T.colores | 0 }; nuevas.push({ ...q, i: j * ANCHO + c, de: j - arriba }); } }
  return { quita, limpia, rayos, nace, caen, nuevas };
}
/** Cambia dos piezas vecinas. Devuelve null si no sirve, o los pasos para animarlo. */
export function mueve(T, a, b, az = Math.random) {
  if (!pegadas(a, b) || T.p[a].t < 0 || T.p[b].t < 0) return null; const A = T.p[a], B = T.p[b], pasos = []; troca(T, a, b);
  const arco = [A, B].filter(q => q.e === 'arco');
  if (arco.length) pasos.push(paso(T, arco.length === 2 ? [...T.p.keys()] : [a, b], [], az, arco.length === 1 ? (A === arco[0] ? B : A).t : undefined)); // dos arcoíris limpian todo
  else if (A.e && B.e) pasos.push(paso(T, [a, b], [], az)); else if (!lineas(T).length) { troca(T, a, b); return null; }
  for (let v = 0; v < 40; v++) {
    const l = lineas(T); if (!l.length) break; const quitar = new Set(l.flatMap(q => q.c)), nacen = [], usado = new Set();
    for (const q of l) { // cinco en línea: arcoíris. Cruz: bomba. Cuatro: cohete
      const cruz = l.find(o => o !== q && o.h !== q.h && o.c.some(i => q.c.includes(i))), donde = cruz ? q.c.find(i => cruz.c.includes(i)) : q.c.find(i => !v && (i === a || i === b)) ?? q.c[q.c.length >> 1], e = q.c.length > 4 ? 'arco' : cruz ? 'bomba' : q.c.length === 4 ? (q.h ? 'v' : 'h') : null;
      if (!e || usado.has(q) || nacen.some(o => o.i === donde)) continue; nacen.push({ i: donde, t: T.p[donde].t, e }); if (cruz) usado.add(cruz);
    }
    pasos.push(paso(T, quitar, nacen, az));
  }
  T.mov--; let baraja = false; while (!jugadas(T).length) { baraja = true; const suelta = [...T.p.keys()].filter(i => T.p[i].t >= 0), l = revuelve(suelta.map(i => T.p[i]), az); suelta.forEach((i, k) => T.p[i] = l[k]); let r = 0; while (lineas(T).length && r++ < 20) for (const q of lineas(T)) T.p[q.c[1]].t = az() * T.colores | 0; }
  return { pasos, baraja };
}

/* ---------- tuberías: se giran hasta que el agua llegue a la salida ---------- */
export const TW = 4, TH = 5; const DIR = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]]; // arriba 1, derecha 2, abajo 4, izquierda 8
export const gira = b => ((b << 1) | (b >> 3)) & 15;
/** Entra por arriba en la primera columna y sale por abajo en la última. Siempre tiene solución. */
export function creaTubos(az = Math.random) {
  const vis = new Set(), va = []; const busca = (a, b) => { const k = b * TW + a; if (a < 0 || b < 0 || a >= TW || b >= TH || vis.has(k)) return false; vis.add(k); va.push(k); if (k === TW * TH - 1) return va.length >= 9 || az() < .02; for (const d of revuelve(DIR, az)) if (busca(a + d[0], b + d[1])) return true; vis.delete(k); va.pop(); return false; }; busca(0, 0);
  const T = Array(TW * TH).fill(0); T[0] |= 1; T[TW * TH - 1] |= 4; for (let i = 1; i < va.length; i++) for (const d of DIR) if (va[i] === va[i - 1] + d[1] * TW + d[0]) { T[va[i - 1]] |= d[2]; T[va[i]] |= d[3]; }
  for (let i = 0; i < T.length; i++) if (!T[i]) T[i] = [5, 3, 3, 7][az() * 4 | 0]; do for (let i = 0; i < T.length; i++) for (let g = az() * 4 | 0; g > 0; g--) T[i] = gira(T[i]); while (agua(T).llega); return T;
}
/** Hasta dónde llega el agua: { moja: Set, llega }. */
export function agua(T) {
  const moja = new Set(), fila = T[0] & 1 ? [0] : []; while (fila.length) { const k = fila.pop(); if (moja.has(k)) continue; moja.add(k); for (const [a, b, d, o] of DIR) { const X = k % TW + a, Y = (k / TW | 0) + b; if (X < 0 || Y < 0 || X >= TW || Y >= TH) continue; const n = Y * TW + X; if (T[k] & d && T[n] & o) fila.push(n); } }
  return { moja, llega: moja.has(TW * TH - 1) && !!(T[TW * TH - 1] & 4) };
}
