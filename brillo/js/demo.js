// Modo demostración: una familia inventada que vive solo en este navegador.
import * as L from './logica.js'; import * as A from './acciones.js'; import { aplica } from './guardar.js';
import * as C from './casa.js'; import { SUGERIDAS, PREMIOS_SUGERIDOS, MUEBLES } from './catalogo.js';
const LLAVE = 'brillo-demo-7';

export function siembra(f = L.hoy()) {
  const ini = L.masDias(L.lunes(f), -7), e = { miembros: {}, tareas: {}, turnos: {}, premios: {}, canjes: {}, jugadas: {}, fotos: {}, pagos: {}, aportes: {} };
  e.familia = { nombre: 'Casa de muestra', codigo: 'DEMO', premio: 'Elegir la cena del viernes', meta: { pts: 900, premio: 'Tarde de cine todos juntos' }, semanaCerrada: ini, ultimo: null };
  const M = [
    ['mama', 'Mamá', true, 1500, { especie: 'gato', color: 'mantequilla', piel: 1, pelo: 'cafe', peinado: 'cortina', ojos: 'pestanas', boca: 'sonrisa' }, { mano: 'matcha', cabeza: 'flor' }],
    ['papa', 'Papá', false, 330, { especie: 'capibara', color: 'cacao', piel: 1, pelo: 'negro', peinado: 'nada', ojos: 'punto', boca: 'plana' }, { cara: 'redondos' }],
    ['vale', 'Vale', false, 2690, { especie: 'conejo', color: 'rosa', piel: 0, pelo: 'cafe', peinado: 'recto', ojos: 'brillo', boca: 'gatito' }, { cara: 'corazones', fondo: 'vichy' }],
    ['sofi', 'Sofi', false, 6700, { especie: 'ajolote', color: 'lila', piel: 1, pelo: 'azul', peinado: 'lado', ojos: 'pestanas', boca: 'sonrisa' }, { cabeza: 'audifonos', fondo: 'estrellas' }],
    ['cami', 'Cami', false, 940, { especie: 'rana', color: 'matcha', piel: 0, pelo: 'rubio', peinado: 'rizos', ojos: 'dormilon', boca: 'dientes' }, { cabeza: 'mono', mano: 'globo', fondo: 'burbujas' }]];
  M.forEach(([id, n, ad, xp, figura, usa], i) => { const v = L.nivelDe(xp).n; e.miembros[id] = { ...A.miembroNuevo(n, i, ad), xp, monedas: 60 + i * 45, hechas: Math.round(xp / 24), figura, usa, tiene: Object.fromEntries(Object.values(usa).map(k => [k, true])), abiertas: v - 1, visto: v, conPin: true, mejorRacha: 3 + i * 2, cats: { 'fork-knife': 4 + i * 5, broom: 3 + i * 3 }, ganadas: id === 'sofi' ? 2 : 0 }; });
  const ids = M.map(m => m[0]); SUGERIDAS.slice(0, 12).forEach((s, i) => e.tareas['t' + i] = A.tareaDe(s, i, ids, ini));
  e.tareas.t8.foto = true; Object.assign(e.tareas.t10, { modo: 'libre', quien: [], dias: [0, 1, 2, 3, 4, 5, 6], nombre: 'Sacudir la sala' });
  e.tareas.mesa = { ...A.tareaDe({ nombre: 'Poner la mesa', icono: 'fork-knife', pts: 10, dias: [0, 1, 2, 3, 4, 5, 6] }, 0, ['vale'], ini), modo: 'fija' };
  e.tareas.closet = { ...A.tareaDe({ nombre: 'Ordenar el clóset', icono: 'dresser', pts: 35, dias: [] }, 0, ['vale'], f), modo: 'fija', tipo: 'una', foto: true };
  e.tareas.gato = { ...A.tareaDe({ nombre: 'Limpiar el arenero', icono: 'cat', pts: 20, dias: [0, 1, 2, 3, 4, 5, 6] }, 0, ['cami', 'sofi'], ini) };
  e.tareas.micro = { ...A.tareaDe({ nombre: 'Limpiar el microondas', icono: 'cooking-pot', pts: 20, dias: [] }, 0, ['papa'], f), modo: 'fija', tipo: 'una' };
  PREMIOS_SUGERIDOS.slice(0, 4).forEach((p, i) => e.premios['p' + i] = p);
  let z = 7; const azar = () => (z = z * 16807 % 2147483647) / 2147483647, falla = { mama: .08, papa: .4, vale: .1, sofi: .16, cami: .28 };
  for (let d = ini; d <= f; d = L.masDias(d, 1)) {
    const ts = L.turnosDe(d, e).filter(t => t.miembro);
    ts.forEach((t, i) => {
      if (d === f ? ['vale', 'mama'].includes(t.miembro) || t.tarea === 'micro' || i % 2 : azar() < falla[t.miembro]) return;
      const h = new Date(`${d}T${String(12 + i % 8).padStart(2, '0')}:20:00`).getTime(), quien = e.miembros[t.miembro], era = quien.admin; quien.admin = false;
      aplica(e, A.hacer(t, e, t.miembro, null, Math.min(h, Date.now() - 6e5), t.fecha).ops); quien.admin = era;
      if (d < f || i % 4 === 1) aplica(e, A.aprobar([{ id: t.id, ...e.turnos[t.id] }], e, h + 9e5).ops);
    });
  }
  for (const m of Object.values(e.miembros)) { const v = L.nivelDe(m.xp).n; m.visto = v; m.abiertas = v - 1; m.monedas = Math.min(m.monedas, 340); }
  for (const [tid, id] of [['gato', null], ['micro', 'papa']]) { const t = L.turnosDe(f, e).find(x => x.tarea === tid); if (t && t.estado === 'pendiente') aplica(e, (id ? A.ofrecer(t, true) : A.hacer(t, e, t.miembro, null, Date.now() - 18e5, f)).ops); }
  Object.entries({ papa: [2, 14, 17], sofi: [9, 31, 9], cami: [5, 38, 13], vale: [3, 22, 12] }).forEach(([id, [combina, ropa, parejas]]) => e.jugadas[id] = { miembro: id, fecha: L.masDias(f, -1), ganado: 10, records: { combina, ropa, parejas } });
  e.miembros.vale.ahorro = 'p:p3';
  // pagos de la casa: tres meses, con partes distintas según lo que gana cada quien
  const mes = L.mesDe(f), P = { luz: ['Luz', 'lightning', 15, 900, { papa: 500, mama: 200, sofi: 200 }], internet: ['Internet', 'share-network', 28, 600, { papa: 200, sofi: 200, vale: 200 }], comida: ['Comida', 'shopping-cart', 30, 6000, { papa: 3000, mama: 1800, sofi: 700, vale: 400, cami: 100 }] };
  for (const [id, [nombre, icono, dia, monto, partes]] of Object.entries(P)) {
    e.pagos[id] = { nombre, icono, cada: 'mes', dia, desde: L.masMeses(mes, -2), hasta: null, versiones: { [L.masMeses(mes, -2)]: { monto, partes, monedas: id === 'comida' ? 400 : 250 } } };
    for (const i of [2, 1, 0]) for (const [m, n] of Object.entries(partes)) { if (i ? m === 'cami' && i === 1 : id === 'comida' ? m !== 'papa' : m === 'vale') continue; const q = L.masMeses(mes, -i), da = L.monedasAporte(id, m, q, n, e); e.aportes[`${id}_${m}_${i}`] = { pago: id, nombre, icono, miembro: m, monto: n, mes: q, fecha: `${q}-0${i ? 5 : 1}`, estado: !i && m === 'sofi' ? 'dicho' : 'confirmado', ...(!i && m === 'sofi' ? {} : { gano: da }) }; }
  }
  for (const [id, m] of Object.entries(e.miembros)) m.aportes = Object.values(e.aportes).filter(a => a.miembro === id && a.estado === 'confirmado').length;
  // cada quien en un punto distinto: papá apenas empieza, Vale arregla su depa, Sofi ya tiene casa y mamá una mansión
  const llena = (nivel, tope, n) => { const c = { ...C.casaNueva(f), nivel, reto: n, pon: {}, mugre: [], fugas: [], gastos: [], tinta: {} }; C.lugares(c).forEach((l, i) => { if (i % 5 === 4 && tope < 3) return; const g = Math.max(1, tope - i % 2), id = l.tipo + g; if (MUEBLES[id]) c.pon[l.k] = { m: id }; }); return c; };
  e.miembros.mama.casa = llena(2, 3, 12); e.miembros.sofi.casa = llena(1, 3, 10); e.miembros.cami.casa = { ...C.casaNueva(f), reto: 6 }; e.miembros.papa.casa = { ...C.casaNueva(f), reto: 3 };
  e.miembros.vale.casa = { ...C.casaNueva(f), reto: 4 }; e.miembros.vale.monedas = 340; e.miembros.mama.tutor = { jefa: true };
  const c = A.cerrarSemana(e, f); if (c) aplica(e, c.ops);
  return e;
}

export class Demo {
  tipo = 'demo'; yo = 'vale'; llave = LLAVE; fijo = false;
  async inicia(alCambiar) {
    this.avisa = alCambiar; let g = null;
    try { g = JSON.parse(localStorage.getItem(this.llave)); } catch {}
    if (g?.e && (this.fijo || L.entre(g.dia, L.hoy()) < 6)) { this.e = g.e; this.yo = g.yo; } else { this.e = siembra(); }
    this.dia = g?.e && this.e === g.e ? g.dia : L.hoy(); alCambiar();
  }
  graba() { try { localStorage.setItem(this.llave, JSON.stringify({ e: this.e, yo: this.yo, dia: this.dia })); } catch {} this.avisa(); }
  async guarda({ ops, espera }) { aplica(this.e, ops, espera); this.graba(); }
  async foto(id) { return this.e.fotos[id]?.img; }
  soy(id) { this.yo = id; this.graba(); }
  reinicia() { this.e = siembra(); this.yo = 'vale'; this.dia = L.hoy(); this.graba(); }
}
