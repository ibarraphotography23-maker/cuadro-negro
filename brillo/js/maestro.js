// Modo maestro: todo el poder, pero sobre una familia inventada que vive solo en este teléfono.
// Nunca se conecta con la casa de verdad, así que no sirve para hacer trampa.
import * as L from './logica.js'; import * as A from './acciones.js'; import * as C from './casa.js'; import * as K from './catalogo.js';
import { Demo } from './demo.js';

const RESTO = { basura: 0, polvo: 0, platos: 0, charco: 0, ropa: 0 };
export class Maestro extends Demo {
  maestro = true; llave = 'brillo-m-datos'; fijo = true;
  /** Empieza una casa de cero, como la verá quien administra. */
  async crea(nombre, quien) {
    const f = L.hoy(); this.e = { miembros: { jefa: { ...A.miembroNuevo(quien, 0, true), conPin: true, figura: { ...K.FIGURA_BASE, especie: 'oso', color: 'mantequilla' } } }, tareas: {}, turnos: {}, premios: {}, canjes: {}, jugadas: {}, fotos: {}, pagos: {}, aportes: {}, familia: { nombre, codigo: 'MAESTRA1', premio: '', meta: { pts: 500, premio: '' }, semanaCerrada: L.lunes(f), ultimo: null } };
    this.yo = 'jefa'; this.dia = f; this.graba();
  }
  async busca() { return null; }
  portada() { this.e = null; this.avisa(); }
}

const llena = (nivel, gama, reto) => {
  const c = { ...C.casaNueva(L.hoy()), nivel, reto, pon: {}, mugre: [], fugas: [], n: 50 };
  if (gama) for (const l of C.lugares(c)) c.pon[l.k] = { m: l.tipo + gama };
  if (gama > 1) for (const q of Object.keys(C.planoDe(c))) Object.assign(c.tinta, { [q + '_pared']: gama > 2 ? 'rosa' : 'crema', [q + '_piso']: 'madera' });
  return c;
};
/** Cada poder recibe el almacén y un valor; devuelve lo que hay que decir. */
export const PODERES = {
  oro(S, m, v) { m.monedas = +v ? m.monedas + +v : 0; return `Tienes ${m.monedas} monedas`; },
  nivel(S, m, v) { const n = Math.min(L.NIVEL_MAX, v === '+' ? L.nivelDe(m.xp).n + 1 : +v); m.xp = L.xpDe(n); m.visto = n - 1; m.abiertas = n - 1; return `Nivel ${n}`; },
  caja(S, m) { m.abiertas = Math.min(m.abiertas || 0, L.nivelDe(m.xp).n) - 1; return 'Una caja más'; },
  ropa(S, m) { m.tiene = Object.fromEntries(Object.keys(K.COSAS).map(k => [k, true])); return 'Todo el clóset es tuyo'; },
  casa(S, m, v) { m.casa = llena(+v, Math.max(1, S.gama ?? 2), m.casa?.reto || 1); return K.CASAS[v].nombre; },
  gama(S, m, v) { S.gama = +v; m.casa = llena(m.casa?.nivel || 0, +v, m.casa?.reto || 1); return ['Sin muebles', 'Muebles sencillos', 'Muebles buenos', 'Muebles de lujo'][v]; },
  nueva(S, m) { m.casa = C.casaNueva(L.hoy()); return 'Depa recién estrenado'; },
  ensucia(S, m) {
    const c = m.casa, p = C.planoDe(c); c.mugre = []; c.n = c.n || 1;
    for (const [q, x] of Object.entries(p)) x.sucio.forEach((_, i) => c.mugre.push({ i: ++c.n, q: x.fuera ? ['hojas', 'lodo'][i % 2] : i === 3 ? 'costra' : Object.keys(RESTO)[i % 5], c: q, p: i })); return 'Todo mugroso';
  },
  limpia(S, m) { m.casa.mugre = []; m.casa.fugas = []; for (const x of Object.values(m.casa.pon)) delete x.roto; return 'Todo limpio y reparado'; },
  fuga(S, m) { m.casa.fugas = Object.keys(C.planoDe(m.casa)); return 'Una fuga en cada cuarto'; },
  rompe(S, m) { for (const x of Object.values(m.casa.pon)) if (!['tapete', 'planta', 'cuadro', 'arbol'].includes(K.MUEBLES[x.m].tipo)) x.roto = true; return 'Se descompuso todo'; },
  salud(S, m, v) { const f = S.e.males ??= {}; if (v === 'auto') delete f[S.yo]; else f[S.yo] = +v; return v === 'auto' ? 'La salud depende de sus tareas' : L.MALES[v]; },
  tope(S) { delete S.e.jugadas[S.yo]?.ganado; if (S.e.jugadas[S.yo]) S.e.jugadas[S.yo].ganado = 0; return 'Ya puedes volver a ganar monedas jugando'; },
  reto(S, m, v) { m.casa.reto = +v; return `Reto ${v}`; },
};
/** Lo que muestra el panel: [título, [[poder, valor, texto]]] */
export const PANEL = [
  ['La casa', [['casa', 0, 'Depa'], ['casa', 1, 'Casa'], ['casa', 2, 'Mansión'], ['nueva', '', 'Depa del inicio']]],
  ['Los muebles', [['gama', 0, 'Vacía'], ['gama', 1, 'Sencillos'], ['gama', 2, 'Buenos'], ['gama', 3, 'De lujo']]],
  ['Lo que pasa en ella', [['ensucia', '', 'Ensuciar todo'], ['fuga', '', 'Fugas'], ['rompe', '', 'Romper muebles'], ['limpia', '', 'Dejarla perfecta']]],
  ['Monedas', [['oro', 500, '+500'], ['oro', 5000, '+5,000'], ['oro', 0, 'Quedarse en cero']]],
  ['Nivel y brillo de la figura', [['nivel', '+', 'Subir uno'], ...L.ETAPAS.map(x => ['nivel', x.desde, x.nombre])]],
  ['Regalos', [['caja', '', 'Caja sorpresa'], ['ropa', '', 'Todo el clóset']]],
  ['Salud', [['salud', 0, 'Con salud'], ['salud', 1, 'Con flojera'], ['salud', 2, 'En cama'], ['salud', 3, 'Grave'], ['salud', 'auto', 'Según sus tareas']]],
  ['Juegos', [['juega', 'combina', 'Combina y limpia'], ['juega', 'fuga', 'Tapa la fuga'], ['juega', 'arregla', 'Aprieta los tornillos'], ['juega', 'ropa', 'Ropa al vuelo'], ['juega', 'parejas', 'Parejas'], ['tope', '', 'Quitar el tope de hoy']]],
  ['Nivel de Combina y limpia', [1, 5, 10, 20, 35, 50].map(n => ['reto', n, String(n)])],
  ['Viajar en el tiempo', [['dia', 1, 'Un día después'], ['dia', 7, 'Una semana después'], ['dia', 0, 'Volver a hoy']]],
  ['Volver a ver', [['ver', 'portada', 'Crear la casa'], ['ver', 'jefa', 'Presentación de mamá'], ['ver', 'guia', 'Explicación del juego'], ['ver', 'semana', 'Resumen de la semana']]],
];
