// Cada acción recibe el estado y devuelve operaciones para guardar: [verbo, ruta, datos].
// Se guardan todas o ninguna. `espera` pide que un campo siga valiendo lo que se vio en pantalla.
import * as L from './logica.js';
import { COSAS, JUEGOS, MUEBLES, PAREDES, PISOS, CASAS } from './catalogo.js';
import * as C from './casa.js';

export const inc = n => ({ __inc: n });
export const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const base = t => ({ fecha: t.fecha, tarea: t.tarea, nombre: t.nombre, icono: t.icono, pts: t.pts, foto: !!t.foto, miembro: t.miembro, estado: t.estado, ...(t.rescate ? { rescate: true } : {}) });
const espEstado = (t, e) => ({ ruta: 'turnos/' + t.id, campo: 'estado', vale: e.turnos[t.id]?.estado });

const suma = (id, t, gana, signo, extra = {}) => ['update', 'miembros/' + id, { xp: inc(signo * gana), monedas: inc(signo * gana), hechas: inc(signo), ['cats.' + t.icono]: inc(signo), ...(t.rescate ? { rescates: inc(signo) } : {}), ...extra }];

export function hacer(t, e, yo, foto, ahora = Date.now(), f = L.hoy()) {
  const gana = L.valor(t, f), admin = e.miembros[yo].admin;
  const doc = { ...base(t), miembro: yo, estado: 'hecha', hecha: ahora, gano: gana, prueba: !!foto, ofrecida: false, nota: '' };
  const ops = [['set', 'turnos/' + t.id, doc]];
  if (foto) ops.push(['set', 'fotos/' + t.id, { img: foto, miembro: yo, fecha: t.fecha }]);
  if (admin) { // quien administra no necesita que le aprueben
    const e2 = { ...e, turnos: { ...e.turnos, [t.id]: doc } }, r = L.rachaTras(yo, t.fecha, e2);
    ops[0][2] = { ...doc, estado: 'aprobada', aprobada: ahora };
    ops.push(suma(yo, t, gana, 1, { ...r, mejorRacha: Math.max(r.racha, e.miembros[yo].mejorRacha || 0) }));
  }
  return { ops, espera: admin ? [espEstado(t, e)] : null };
}
export const deshacer = t => ({ ops: [['update', 'turnos/' + t.id, { estado: 'pendiente', hecha: 0, prueba: false }], ...(t.prueba ? [['del', 'fotos/' + t.id]] : [])] });

export function aprobar(lista, e, ahora = Date.now()) {
  const ops = [], espera = [], vivo = { ...e, miembros: { ...e.miembros }, turnos: { ...e.turnos } };
  for (const t of [...lista].sort((a, b) => a.fecha < b.fecha ? -1 : 1)) {
    const m = vivo.miembros[t.miembro]; if (!m) continue;
    const gana = t.gano ?? t.pts, r = L.rachaTras(t.miembro, t.fecha, vivo), mejorRacha = Math.max(r.racha, m.mejorRacha || 0);
    vivo.miembros[t.miembro] = { ...m, ...r, mejorRacha };
    ops.push(['update', 'turnos/' + t.id, { estado: 'aprobada', aprobada: ahora, nota: '' }], suma(t.miembro, t, gana, 1, { ...r, mejorRacha }));
    if (t.prueba) ops.push(['del', 'fotos/' + t.id]);
    espera.push({ ruta: 'turnos/' + t.id, campo: 'estado', vale: 'hecha' });
  }
  return { ops, espera };
}
export const corregir = (t, nota) => ({ ops: [['update', 'turnos/' + t.id, { estado: 'corregir', nota, prueba: false }], ...(t.prueba ? [['del', 'fotos/' + t.id]] : [])], espera: [{ ruta: 'turnos/' + t.id, campo: 'estado', vale: 'hecha' }] });

/** Pedir que alguien más la haga, o arrepentirse. */
export const ofrecer = (t, si) => ({ ops: [['set', 'turnos/' + t.id, { ...base(t), ofrecida: si }]] });
/** Tomar una tarea libre o la de alguien que pidió cambio. */
export const tomar = (t, e, yo) => ({
  ops: [['set', 'turnos/' + t.id, { ...base(t), miembro: yo, estado: 'pendiente', ofrecida: false, rescate: !!t.miembro }]],
  espera: [{ ruta: 'turnos/' + t.id, campo: 'miembro', vale: e.turnos[t.id]?.miembro }, espEstado(t, e)],
});
export const pasarA = (t, id) => ({ ops: [['set', 'turnos/' + t.id, { ...base(t), miembro: id, estado: 'pendiente', ofrecida: false }]] });
export const porra = (t, yo, cual) => ({ ops: [['update', 'turnos/' + t.id, { ['porras.' + yo]: cual }]] });

export function abrirCaja(e, yo, azar = Math.random) {
  const m = e.miembros[yo], quedan = Object.keys(COSAS).filter(k => !m.tiene?.[k]);
  if (!quedan.length) return { ops: [['update', 'miembros/' + yo, { abiertas: inc(1) }]], cosa: null };
  const peso = k => [0, 60, 28, 9][COSAS[k].rareza]; let r = azar() * quedan.reduce((s, k) => s + peso(k), 0), cosa = quedan.at(-1);
  for (const k of quedan) if ((r -= peso(k)) <= 0) { cosa = k; break; }
  return { cosa, ops: [['update', 'miembros/' + yo, { abiertas: inc(1), ['tiene.' + cosa]: true, ['usa.' + COSAS[cosa].lugar]: cosa }]] };
}
export const comprar = (id, e, yo) => ({
  ops: [['update', 'miembros/' + yo, { monedas: inc(-COSAS[id].precio), ['tiene.' + id]: true, ['usa.' + COSAS[id].lugar]: id, ['compras.' + id]: [L.hoy(), COSAS[id].precio] }]],
  espera: [{ ruta: 'miembros/' + yo, campo: 'monedas', vale: e.miembros[yo].monedas }],
});
export const canjear = (pid, e, yo, f = L.hoy()) => {
  const p = e.premios[pid];
  return { ops: [['set', 'canjes/' + nuevoId(), { premio: pid, nombre: p.nombre, icono: p.icono, precio: p.precio, miembro: yo, fecha: f, estado: 'pedido' }], ['update', 'miembros/' + yo, { monedas: inc(-p.precio) }]], espera: [{ ruta: 'miembros/' + yo, campo: 'monedas', vale: e.miembros[yo].monedas }] };
};
export const entregar = (id, c, si) => ({ ops: [['update', 'canjes/' + id, { estado: si ? 'entregado' : 'devuelto' }], ...(si ? [] : [['update', 'miembros/' + c.miembro, { monedas: inc(c.precio) }]])], espera: [{ ruta: 'canjes/' + id, campo: 'estado', vale: 'pedido' }] });

/** Fin de una partida: guarda el récord y paga hasta donde alcance el límite del día. */
export function jugar(juego, puntos, premio, e, yo, f = L.hoy()) {
  const j = e.jugadas?.[yo] || {}, antes = j.records?.[juego], menos = JUEGOS[juego].menos;
  if (j.fecha > f) f = j.fecha;                              // reloj atrasado: no se empieza un día de nuevo
  const ya = L.ganadoJuego(yo, e, f), da = Math.max(0, Math.min(premio, L.topeJuego(yo, e, f) - ya));
  const record = puntos > 0 && (antes === undefined || (menos ? puntos < antes : puntos > antes));
  return { da, record, ops: [['set', 'jugadas/' + yo, { miembro: yo, fecha: f, ganado: ya + da, records: { ...j.records, ...(record ? { [juego]: puntos } : {}) } }], ...(da ? [['update', 'miembros/' + yo, { monedas: inc(da) }]] : [])] };
}

/* ---------- la casa ---------- */
const suya = (e, yo) => e.miembros[yo].casa, conGasto = (c, f, q, i, n) => n > 0 ? [{ f, q, i, n }, ...(c.gastos || [])].slice(0, 12) : c.gastos || [];
const cuida = (e, yo) => [{ ruta: 'miembros/' + yo, campo: 'monedas', vale: e.miembros[yo].monedas }];
/** Lo que se gana dentro de la casa sale del mismo tope diario que los juegos. */
function cobra(n, casa, e, yo, f) {
  const r = jugar('fuga', 0, n, e, yo, f), i = r.ops.findIndex(o => o[1] === 'miembros/' + yo);
  if (i < 0) r.ops.push(['update', 'miembros/' + yo, casa]); else Object.assign(r.ops[i][2], casa);
  return r;
}
export const estrenar = (yo, f = L.hoy()) => ({ ops: [['update', 'miembros/' + yo, { casa: C.casaNueva(f) }]] });
export function amanecer(e, yo, f = L.hoy()) { const c = suya(e, yo) && C.amanece(suya(e, yo), f, L.salud(yo, e, f).n >= 2); return c && { ops: [['update', 'miembros/' + yo, { casa: c }]] }; }
export const limpiar = (i, e, yo, f = L.hoy(), paga = 1) => cobra(paga, { 'casa.mugre': suya(e, yo).mugre.filter(x => x.i !== i) }, e, yo, f);
export const taparFuga = (cuarto, e, yo, f = L.hoy()) => cobra(JUEGOS.fuga.premio(1), { 'casa.fugas': suya(e, yo).fugas.filter(x => x !== cuarto) }, e, yo, f);
export const arreglar = (k, e, yo, f = L.hoy()) => cobra(JUEGOS.arregla.premio(1), { ['casa.pon.' + k]: { m: suya(e, yo).pon[k].m } }, e, yo, f);
export function amueblar(m, k, precio, roto, e, yo, f = L.hoy()) {
  const c = suya(e, yo), n = C.costo(c, k, precio);
  return { costo: n, ops: [['update', 'miembros/' + yo, { monedas: inc(-n), ['casa.pon.' + k]: { m, ...(roto ? { roto: true } : {}) }, 'casa.gastos': conGasto(c, f, MUEBLES[m].nombre, 'couch', n) }]], espera: cuida(e, yo) };
}
export function pintar(cuarto, que, id, e, yo, f = L.hoy()) {
  const c = suya(e, yo), [nombre, , n] = (que === 'pared' ? PAREDES : PISOS)[id];
  return { costo: n, ops: [['update', 'miembros/' + yo, { monedas: inc(-n), [`casa.tinta.${cuarto}_${que}`]: id, 'casa.gastos': conGasto(c, f, `${que === 'pared' ? 'Pintura' : 'Piso'} ${nombre.toLowerCase()}`, 'paint-brush', n) }]], espera: cuida(e, yo) };
}
export function mudar(e, yo, f = L.hoy()) {
  const c = suya(e, yo), a = CASAS[c.nivel + 1], n = C.empaca(c, f); n.gastos = conGasto(c, f, a.nombre, 'house', a.precio);
  return { ops: [['update', 'miembros/' + yo, { monedas: inc(-a.precio), casa: n }]], espera: cuida(e, yo) };
}
/** Ganar un nivel de combinar: sube el reto y, si venía de una mugre pegada, la quita. */
export function pasarReto(nivel, mugre, e, yo, f = L.hoy()) {
  const r = jugar('combina', nivel, JUEGOS.combina.premio(nivel), e, yo, f), c = suya(e, yo), casa = { 'casa.reto': Math.max(c.reto || 1, nivel + 1), ...(mugre ? { 'casa.mugre': c.mugre.filter(x => x.i !== mugre) } : {}) };
  const o = r.ops.find(x => x[1] === 'miembros/' + yo); if (o) Object.assign(o[2], casa); else r.ops.push(['update', 'miembros/' + yo, casa]); return r;
}

/* ---------- pagos de la casa ---------- */
/** Alta o cambio de un pago. Lo nuevo vale desde `mes`; lo anterior se queda como estaba. */
export function anotarPago(id, d, e, mes = L.mesDe(L.hoy())) {
  const viejo = e.pagos?.[id], desde = d.cada === 'una' ? viejo?.cada === 'una' ? viejo.desde : mes : viejo?.desde || mes, k = mes < desde ? desde : mes;
  return { ops: [['set', 'pagos/' + (id || nuevoId()), { nombre: d.nombre, icono: d.icono, cada: d.cada, dia: d.dia, desde, hasta: null, versiones: { ...(viejo?.versiones || {}), [k]: { monto: d.monto, partes: d.partes, monedas: d.monedas } } }]] };
}
/** Quitarlo conserva los meses que ya tienen aportes. */
export function quitarPago(id, e, mes = L.mesDe(L.hoy())) {
  const p = e.pagos[id], usado = Object.values(e.aportes).some(a => a.pago === id);
  return { ops: [usado || p.desde < mes ? ['update', 'pagos/' + id, { hasta: L.masMeses(mes, -1), cada: 'mes' }] : ['del', 'pagos/' + id]] };
}
/** Avisar que ya se aportó. No da monedas hasta que quien administra confirme; si lo registra quien administra, queda confirmado. */
export function aportar(pid, miembro, monto, mes, e, yo, f = L.hoy()) {
  const p = e.pagos[pid], id = nuevoId(), a = { pago: pid, nombre: p.nombre, icono: p.icono, miembro, monto, mes, fecha: f, estado: 'dicho' };
  if (!e.miembros[yo].admin) return { da: 0, ops: [['set', 'aportes/' + id, a]] };
  const da = L.monedasAporte(pid, miembro, mes, monto, e); return { da, ops: [['set', 'aportes/' + id, { ...a, estado: 'confirmado', gano: da }], premia(miembro, da, 1)] };
}
const premia = (m, da, s) => ['update', 'miembros/' + m, { monedas: inc(s * da), xp: inc(s * da), aportes: inc(s) }];
export function confirmarAporte(id, e) {
  const a = e.aportes[id], da = L.monedasAporte(a.pago, a.miembro, a.mes, a.monto, e);
  return { da, ops: [['update', 'aportes/' + id, { estado: 'confirmado', gano: da }], ...(e.miembros[a.miembro] ? [premia(a.miembro, da, 1)] : [])], espera: [{ ruta: 'aportes/' + id, campo: 'estado', vale: 'dicho' }] };
}
/** Borra un aporte. Si ya había pagado monedas, se regresan sin dejar a nadie en números rojos. */
export function borrarAporte(id, e) {
  const a = e.aportes[id], m = e.miembros[a.miembro], ops = [['del', 'aportes/' + id]];
  if (a.estado === 'confirmado' && m) ops.push(['update', 'miembros/' + a.miembro, { monedas: inc(-Math.min(m.monedas, a.gano || 0)), xp: inc(-Math.min(m.xp, a.gano || 0)), aportes: inc(-1) }]);
  return { ops, espera: [{ ruta: 'aportes/' + id, campo: 'estado', vale: a.estado }, ...(ops[1] ? [{ ruta: 'miembros/' + a.miembro, campo: 'monedas', vale: m.monedas }] : [])] };
}

/** El lunes, el primer aparato de quien administra cierra la semana y corona a quien ganó. */
export const BONO = 50;
export function cerrarSemana(e, f = L.hoy()) {
  const esta = L.lunes(f), pasada = L.masDias(esta, -7), antes = e.familia.semanaCerrada;
  if (antes >= esta) return null;
  const falta = Object.values(e.turnos).some(t => t.estado === 'hecha' && t.fecha >= pasada && t.fecha < esta);
  if (falta && f === esta) return null;                      // el lunes se espera a que se revise todo
  const g = L.tabla(e, pasada)[0], gano = g?.pts > 0;
  return { ops: [['update', '', { semanaCerrada: esta, ultimo: gano ? { id: g.id, pts: g.pts, semana: pasada } : null }], ...(gano ? [['update', 'miembros/' + g.id, { ganadas: inc(1), monedas: inc(BONO) }]] : [])], espera: [{ ruta: '', campo: 'semanaCerrada', vale: antes }] };
}
export const miembroNuevo = (nombre, orden, admin = false) => ({ nombre, orden, admin, xp: 0, monedas: 0, hechas: 0, racha: 0, mejorRacha: 0, abiertas: 0, visto: 1, conPin: false, pausa: false, tiene: {}, usa: {}, cats: {} });

/** Reparte parejo: mismas tareas, pero cada una empieza con una persona distinta. */
export const tareaDe = (s, i, quien, desde = L.hoy()) => ({ nombre: s.nombre, icono: s.icono, pts: s.pts, dias: s.dias, tipo: 'semana', modo: 'dia', quien, desfase: i, desde, foto: false });
