// Reglas del juego: fechas, turnos, niveles y rachas. Sin pantalla ni red, para poder probarlas.

/* ---------- fechas: siempre 'AAAA-MM-DD' en hora local ---------- */
const dos = n => String(n).padStart(2, '0');
export const aFecha = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const num = f => Date.UTC(+f.slice(0, 4), f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5;
export const masDias = (f, n) => new Date((num(f) + n) * 864e5).toISOString().slice(0, 10);
let salto = 0; /** Solo el modo maestro adelanta el calendario. */ export const brinca = n => { salto = +n || 0; };
export const hoy = () => masDias(aFecha(new Date()), salto);
export const entre = (a, b) => num(b) - num(a);
export const diaSem = f => (num(f) + 3) % 7; // 0 = lunes
export const lunes = f => masDias(f, -diaSem(f));
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/* ---------- niveles ---------- */
export const NIVEL_MAX = 60;
const paso = n => 60 + (n - 1) * 25;                       // monedas ganadas en tareas para pasar del nivel n al n+1
export const xpDe = n => { let s = 0; for (let i = 1; i < n; i++) s += paso(i); return s; };
export function nivelDe(xp = 0) {
  let n = 1, r = xp;
  while (n < NIVEL_MAX && r >= paso(n)) r -= paso(n++);
  return { n, lleva: r, pide: paso(n), pct: Math.min(100, Math.round(r / paso(n) * 100)) };
}
export const ETAPAS = [
  { desde: 1, nombre: 'Mate', dice: 'Recién salida de la caja' },
  { desde: 4, nombre: 'Brillante', dice: 'Acabado de vinil pulido' },
  { desde: 8, nombre: 'Perlado', dice: 'Reflejos de concha y destellos' },
  { desde: 14, nombre: 'Cromado', dice: 'Puro espejo, con halo' },
  { desde: 22, nombre: 'Holográfico', dice: 'Edición de leyenda' },
];
export const etapaDe = nivel => ETAPAS.reduce((e, x, i) => nivel >= x.desde ? i : e, 0);
export const cajasDe = m => Math.max(0, nivelDe(m.xp).n - (m.abiertas || 0)); // una de bienvenida y una por nivel

/* ---------- a quién le toca ---------- */
const ocurrencias = (t, f) => { // cuántas veces tocó desde t.desde y antes de f
  const hasta = x => Math.floor((num(x) + 3) / 7) * t.dias.length + t.dias.filter(d => d < diaSem(x)).length;
  return hasta(f) - hasta(t.desde);
};
export function tocaEn(t, f) {
  if (f < t.desde || (t.archivada && f >= t.archivada)) return false;
  return t.tipo === 'una' ? f === t.desde : t.dias.includes(diaSem(f));
}
export function aQuien(t, f, miembros) {
  const vivos = (t.quien || []).filter(id => miembros[id]);
  let id = null;
  if (t.modo === 'fija') id = vivos[0] ?? null;
  else if (vivos.length && t.modo === 'dia') id = vivos[(ocurrencias(t, f) + (t.desfase || 0)) % vivos.length];
  else if (vivos.length && t.modo === 'semana') id = vivos[(entre(lunes(t.desde), lunes(f)) / 7 + (t.desfase || 0)) % vivos.length];
  return id && miembros[id].pausa ? null : id;              // si está en pausa, la tarea queda libre
}

const ORDEN = { pendiente: 0, corregir: 0, hecha: 1, aprobada: 2 };
/** Todos los turnos de un día: los calculados por el calendario más lo que ya pasó con ellos. */
export function turnosDe(f, e) {
  const salida = [];
  for (const [tid, t] of Object.entries(e.tareas)) {
    const id = `${f}_${tid}`, g = e.turnos[id];
    if (g || !tocaEn(t, f)) continue;
    salida.push({ id, fecha: f, tarea: tid, nombre: t.nombre, icono: t.icono, pts: t.pts, foto: !!t.foto, miembro: aQuien(t, f, e.miembros), estado: 'pendiente' });
  }
  for (const [id, g] of Object.entries(e.turnos)) if (g.fecha === f) {
    const t = e.tareas[g.tarea];
    if (g.estado === 'pendiente' && (!t || (t.archivada && f >= t.archivada))) continue;
    salida.push({ id, ...g, ...(g.miembro && !e.miembros[g.miembro] ? { miembro: null } : {}) });
  }
  return salida.sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || b.pts - a.pts || (a.id < b.id ? -1 : 1));
}
const abierto = t => t.estado === 'pendiente' || t.estado === 'corregir';

/** Lo que alguien ve en "Hoy": lo de hoy y lo atrasado (ayer; o hasta 7 días si era de una sola vez). */
export function misTurnos(yo, e, f = hoy()) {
  const atras = [];
  for (let i = 1; i <= 7; i++) for (const t of turnosDe(masDias(f, -i), e))
    if (t.miembro === yo && abierto(t) && (i === 1 || t.estado === 'corregir' || e.tareas[t.tarea]?.tipo === 'una')) atras.push({ ...t, tarde: true });
  return [...turnosDe(f, e).filter(t => t.miembro === yo), ...atras];
}
/** Tareas que cualquiera puede tomar: las libres y las que alguien pidió cambiar. */
export const libres = (yo, e, f = hoy()) => turnosDe(f, e).filter(t => abierto(t) && (!t.miembro || (t.ofrecida && t.miembro !== yo)));

/** Atrasada vale la mitad. */
export const valor = (t, f = hoy()) => t.estado === 'corregir' ? t.gano ?? t.pts : t.fecha < f ? Math.ceil(t.pts / 2) : t.pts;

/* ---------- rachas ---------- */
const fallo = (id, f, e) => { const ts = turnosDe(f, e).filter(t => t.miembro === id); return ts.length > 0 && ts.every(abierto); };
function limpio(id, a, b, e) { // ¿ningún día fallado entre a y b, sin contar los extremos?
  for (let f = masDias(a, 1); f < b; f = masDias(f, 1)) if (fallo(id, f, e)) return false;
  return true;
}
export function rachaTras(id, f, e) { // racha al aprobarse un turno del día f
  const m = e.miembros[id];
  if (m.rachaDia && f <= m.rachaDia) return { racha: m.racha || 1, rachaDia: m.rachaDia };
  const sigue = m.rachaDia && entre(m.rachaDia, f) < 14 && limpio(id, m.rachaDia, f, e);
  return { racha: sigue ? (m.racha || 0) + 1 : 1, rachaDia: f };
}
export function rachaViva(id, e, f = hoy()) {
  const m = e.miembros[id];
  if (!m?.rachaDia || entre(m.rachaDia, f) >= 14) return 0;
  return limpio(id, m.rachaDia, f, e) ? m.racha || 0 : 0;
}

/* ---------- salud: a quien no hace sus tareas de verdad se le enferma el personaje ---------- */
export const MALES = ['Con buena salud', 'Con flojera', 'Con huevonitis', 'Con huevonitis aguda'];
/** n: 0 bien, 1 flojera (un día sin hacer nada), 2 en cama (dos días), 3 grave (tres o más). Un día completo borra lo anterior. */
export function salud(id, e, f = hoy()) {
  const m = e.miembros[id], bien = { n: 0, dias: 0 }; if (!m || m.pausa) return bien; if (e.males?.[id] !== undefined) return { n: e.males[id], dias: e.males[id] }; // solo en el modo maestro
  const suyos = d => turnosDe(d, e).filter(t => t.miembro === id); let p = 0, dias = 0;
  for (let i = 1; i <= 7; i++) {
    const ts = suyos(masDias(f, -i)), faltan = ts.filter(abierto).length;
    if (!ts.length) continue; if (!faltan) break;
    if (faltan === ts.length) { p += 2; dias++; } else p += .5;
  }
  const hoyT = suyos(f); if (hoyT.length && !hoyT.some(abierto)) return bien;
  p -= 2 * hechasEn(id, e, f);
  return { n: p >= 6 ? 3 : p >= 4 ? 2 : p >= 2 ? 1 : 0, dias };
}

/* ---------- semana ---------- */
export function tabla(e, ini = lunes(hoy())) {
  const fin = masDias(ini, 7), r = Object.entries(e.miembros).map(([id, m]) => ({ id, ...m, pts: 0, n: 0 }));
  for (const t of Object.values(e.turnos)) if (t.estado === 'aprobada' && t.fecha >= ini && t.fecha < fin) {
    const x = r.find(q => q.id === t.miembro); if (x) { x.pts += t.gano ?? t.pts; x.n++; }
  }
  return r.sort((a, b) => b.pts - a.pts || b.n - a.n || (a.orden || 0) - (b.orden || 0));
}
export function carga(e, ini = lunes(hoy())) { // puntos repartidos en la semana, para ver si es parejo
  const r = {}; for (const id in e.miembros) r[id] = 0;
  for (let i = 0; i < 7; i++) for (const t of turnosDe(masDias(ini, i), e)) if (t.miembro) r[t.miembro] += t.pts;
  return r;
}
export function resumen(e, ini) {
  const pos = tabla(e, ini), fin = masDias(ini, 7), cuenta = {};
  let total = 0, pts = 0;
  for (const t of Object.values(e.turnos)) if (t.estado === 'aprobada' && t.fecha >= ini && t.fecha < fin) {
    total++; pts += t.gano ?? t.pts; (cuenta[t.nombre] ??= { n: 0, icono: t.icono }).n++;
  }
  const top = Object.entries(cuenta).sort((a, b) => b[1].n - a[1].n)[0];
  return { pos, total, pts, top: top && { nombre: top[0], ...top[1] } };
}

/* ---------- juegos y banco ---------- */
export const TOPE_JUEGO = 25; // también lo vigila firestore.rules
const activo = t => t.estado === 'hecha' || t.estado === 'aprobada';
/** Tareas de verdad que alguien terminó ese día, aunque fueran de otro. */
const hechasEn = (yo, e, f) => Object.values(e.turnos).filter(t => t.miembro === yo && activo(t) && (t.fecha === f || (t.hecha && aFecha(new Date(t.hecha)) === f))).length;
/** Cuánto se puede ganar hoy dentro del juego: 10 de base y 5 más por cada tarea terminada hoy. En cama no se gana nada. */
export const topeJuego = (yo, e, f = hoy()) => salud(yo, e, f).n >= 2 ? 0 : Math.min(TOPE_JUEGO, 10 + 5 * hechasEn(yo, e, f));
export const ganadoJuego = (yo, e, f = hoy()) => e.jugadas?.[yo]?.fecha === f ? e.jugadas[yo].ganado : 0;
/** Entradas y salidas del banco, de lo más nuevo a lo más viejo. */
export function movimientos(yo, e) {
  const m = e.miembros[yo], r = [];
  for (const t of Object.values(e.turnos)) if (t.miembro === yo && t.estado === 'aprobada') r.push({ fecha: aFecha(new Date(t.aprobada || t.hecha || t.fecha + 'T12:00')), que: t.nombre, icono: t.icono, n: t.gano ?? t.pts });
  for (const c of Object.values(e.canjes)) if (c.miembro === yo && c.estado !== 'devuelto') r.push({ fecha: c.fecha, que: c.nombre, icono: c.icono, n: -c.precio });
  for (const [id, [fecha, precio]] of Object.entries(m.compras || {})) r.push({ fecha, cosa: id, icono: 'coat-hanger', n: -precio });
  for (const g of m.casa?.gastos || []) r.push({ fecha: g.f, que: g.q, icono: g.i, n: -g.n });
  for (const a of Object.values(e.aportes || {})) if (a.miembro === yo && a.estado === 'confirmado' && a.gano) r.push({ fecha: a.fecha, que: `Aporte: ${a.nombre}`, icono: a.icono, n: a.gano });
  const j = e.jugadas?.[yo]; if (j?.ganado) r.push({ fecha: j.fecha, que: 'Dentro del juego', icono: 'game-controller', n: j.ganado });
  return r.sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
}

/* ---------- pagos de la casa: dinero de verdad que cada quien aporta. La app solo lleva la cuenta ---------- */
export const mesDe = f => f.slice(0, 7);
export const masMeses = (m, n) => { const x = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(x / 12)}-${dos(x % 12 + 1)}`; };
/** Un pago guarda versiones por mes: cambiar el recibo de hoy no cambia los meses que ya pasaron. */
const version = (p, mes) => p.versiones[Object.keys(p.versiones).sort().filter(k => k <= mes).at(-1)];
export const tocaPago = (p, mes) => mes >= p.desde && (p.cada === 'una' ? mes === p.desde : !p.hasta || mes <= p.hasta);
const centavos = n => Math.round(n * 100) / 100;
/** Los pagos de un mes, con lo que ya se juntó y lo que puso cada quien. `dicho` es lo que falta que confirmen. */
export function pagosDe(mes, e) {
  const as = Object.values(e.aportes || {}).filter(a => a.mes === mes);
  return Object.entries(e.pagos || {}).filter(([id, p]) => tocaPago(p, mes) || as.some(a => a.pago === id)).map(([id, p]) => {
    const mios = as.filter(a => a.pago === id), de = (m, est) => centavos(mios.filter(a => a.miembro === m && a.estado === est).reduce((s, a) => s + a.monto, 0));
    const puesto = centavos(mios.filter(a => a.estado === 'confirmado').reduce((s, a) => s + a.monto, 0));
    const v = tocaPago(p, mes) ? version(p, mes) : { monto: puesto, partes: {}, monedas: 0 }; // quitado, pero con aportes: solo queda el registro
    const ids = [...new Set([...Object.keys(v.partes || {}), ...mios.map(a => a.miembro)])].filter(m => e.miembros[m]);
    const quien = ids.map(m => ({ id: m, parte: v.partes?.[m] || 0, puesto: de(m, 'confirmado'), dicho: de(m, 'dicho') })).sort((a, b) => (e.miembros[a.id].orden || 0) - (e.miembros[b.id].orden || 0));
    return { id, nombre: p.nombre, icono: p.icono, cada: p.cada, monto: v.monto, monedas: v.monedas, partes: v.partes || {}, vence: `${mes}-${dos(Math.min(p.dia, new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()))}`, puesto, quien, listo: puesto >= v.monto };
  }).sort((a, b) => a.listo - b.listo || (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.nombre < b.nombre ? -1 : 1));
}
/** Lo que a alguien le falta de su parte este mes, descontando lo que ya avisó. */
export const deboDe = (yo, mes, e) => pagosDe(mes, e).map(p => ({ ...p, falta: centavos(Math.max(0, (p.partes[yo] || 0) - (p.quien.find(q => q.id === yo)?.puesto || 0) - (p.quien.find(q => q.id === yo)?.dicho || 0))) })).filter(p => p.falta > 0);
/** Cuánto ha puesto cada quien y en qué. Sin mes, desde siempre. */
export function aportado(e, mes) {
  const r = Object.entries(e.miembros).map(([id, m]) => ({ id, orden: m.orden, nombre: m.nombre, total: 0, por: {} }));
  for (const a of Object.values(e.aportes || {})) if (a.estado === 'confirmado' && (!mes || a.mes === mes)) {
    const x = r.find(q => q.id === a.miembro); if (!x) continue; x.total = centavos(x.total + a.monto); const y = x.por[a.pago] ??= { nombre: a.nombre, icono: a.icono, total: 0 }; y.total = centavos(y.total + a.monto);
  }
  return r.sort((a, b) => b.total - a.total || (a.orden || 0) - (b.orden || 0));
}
/** Paga por cumplir la parte que a cada quien le toca, no por poner más pesos: quien gana menos recibe lo mismo. Cubrir la parte de alguien más también cuenta, hasta tres veces. */
export function monedasAporte(pid, miembro, mes, monto, e) {
  const p = pagosDe(mes, e).find(x => x.id === pid); if (!p) return 0; const n = Object.values(p.partes).filter(x => x > 0).length || Object.keys(e.miembros).length, parte = p.partes[miembro] || p.monto / n;
  const antes = Object.values(e.aportes || {}).filter(a => a.pago === pid && a.miembro === miembro && a.mes === mes && a.estado === 'confirmado'), da = x => Math.round(p.monedas * Math.min(3, x / parte));
  return Math.max(0, da(antes.reduce((s, a) => s + a.monto, 0) + monto) - antes.reduce((s, a) => s + (a.gano || 0), 0));
}

/* ---------- logros ---------- */
export const LOGROS = [
  { id: 'primera', nombre: 'Primera de muchas', dice: 'Completa tu primera tarea', icono: 'sparkle', v: m => m.hechas, meta: 1 },
  { id: 'r3', nombre: 'Tres al hilo', dice: 'Racha de 3 días', icono: 'fire', v: m => m.mejorRacha, meta: 3 },
  { id: 'r7', nombre: 'Semana perfecta', dice: 'Racha de 7 días', icono: 'fire', v: m => m.mejorRacha, meta: 7 },
  { id: 'r30', nombre: 'Imparable', dice: 'Racha de 30 días', icono: 'lightning', v: m => m.mejorRacha, meta: 30 },
  { id: 'h25', nombre: 'Manos a la obra', dice: '25 tareas aprobadas', icono: 'hands-clapping', v: m => m.hechas, meta: 25 },
  { id: 'h100', nombre: 'Club de los 100', dice: '100 tareas aprobadas', icono: 'medal', v: m => m.hechas, meta: 100 },
  { id: 'platos', nombre: 'Leyenda de los platos', dice: '20 veces lavando platos', icono: 'fork-knife', v: m => m.cats?.['fork-knife'], meta: 20 },
  { id: 'piso', nombre: 'Piso de espejo', dice: '15 veces con la escoba', icono: 'broom', v: m => m.cats?.broom, meta: 15 },
  { id: 'bano', nombre: 'Valentía pura', dice: '8 veces limpiando el baño', icono: 'toilet', v: m => m.cats?.toilet, meta: 8 },
  { id: 'ayuda', nombre: 'Al rescate', dice: 'Toma 5 tareas de alguien más', icono: 'hand-heart', v: m => m.rescates, meta: 5 },
  { id: 'gana', nombre: 'Cima de la semana', dice: 'Gana una semana', icono: 'crown', v: m => m.ganadas, meta: 1 },
  { id: 'gana4', nombre: 'Dinastía', dice: 'Gana 4 semanas', icono: 'trophy', v: m => m.ganadas, meta: 4 },
  { id: 'aporte', nombre: 'Pongo de mi parte', dice: 'Haz tu primer aporte a los pagos de la casa', icono: 'hand-heart', v: m => m.aportes, meta: 1 },
  { id: 'aporte12', nombre: 'Pilar de la casa', dice: '12 aportes confirmados', icono: 'house', v: m => m.aportes, meta: 12 },
];
